import { DEFAULT_TIME_ZONE, calendarDate, cutoffContaining, money, type CalendarDate } from "@mone/core";
import { alias, and, desc, eq, gte, ilike, lte, or, schema, sql, type Column, type Database } from "@mone/db";
import type { z } from "zod";
import type { activityInput } from "../schemas/activity";
import { cutoffSettings } from "./settings";

type WithClock = { db: Database; now: () => Date };

const { entries, wallets, categories } = schema;
const toWallets = alias(wallets, "to_wallets");

const sumOf = (amounts: ReturnType<typeof sql>) => sql`coalesce(sum(${amounts}), 0)`.mapWith((total) => money(Number(total)));

/** Matches text anywhere in a column, whatever its case. Escapes what LIKE would read as wildcards. */
const contains = (column: Column, text: string) => ilike(column, `%${text.replace(/[\\%_]/g, "\\$&")}%`);

/** Adds each entry to its day. The entries must be in order of date. */
function groupByDay<E extends { date: CalendarDate }>(ordered: E[]) {
  const days: { date: CalendarDate; entries: E[] }[] = [];
  for (const entry of ordered) {
    const day = days.at(-1);
    if (day?.date === entry.date) {
      day.entries.push(entry);
    } else {
      days.push({ date: entry.date, entries: [entry] });
    }
  }
  return days;
}

/**
 * A page of a Cutoff's entries by day, newest first. The totals cover the whole Cutoff whatever the filter.
 * A day's net covers all its entries that match, even those on another page.
 */
export async function listActivity({ db, now }: WithClock, filter: z.output<typeof activityInput>) {
  const cutoff = cutoffContaining(await cutoffSettings({ db }), filter.on ?? calendarDate(now(), DEFAULT_TIME_ZONE));
  const { id, kind, direction, amount, date, note, createdAt } = entries;
  const isMoneyOut = sql`(${kind} = 'expense' or ${direction} = 'missing')`;
  const inCutoff = and(gte(date, cutoff.start), lte(date, cutoff.end));
  const matches = and(
    inCutoff,
    filter.kind ? eq(kind, filter.kind) : undefined,
    filter.walletId ? or(eq(entries.walletId, filter.walletId), eq(entries.toWalletId, filter.walletId)) : undefined,
    filter.search ? or(contains(note, filter.search), contains(categories.name, filter.search)) : undefined,
  );

  const [totals] = await db
    .select({
      in: sumOf(sql`case when ${kind} = 'income' then ${amount} end`),
      out: sumOf(sql`case when ${isMoneyOut} then ${amount} end`),
    })
    .from(entries)
    .where(inCutoff);
  if (!totals) {
    throw new Error("The database didn't return the cutoff's totals.");
  }
  const nets = await db
    .select({ date, net: sumOf(sql`case when ${kind} = 'income' then ${amount} when ${isMoneyOut} then -${amount} end`) })
    .from(entries)
    .leftJoin(categories, eq(categories.id, entries.categoryId))
    .where(matches)
    .groupBy(date);
  const netOn = new Map(nets.map((day) => [day.date, day.net]));

  const { cursor, limit } = filter;
  const afterCursor = cursor
    ? sql`(${date}, ${createdAt}, ${id}) < (${cursor.date}::date, ${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`
    : undefined;
  const rows = await db
    .select({
      id,
      kind,
      amount,
      date,
      note,
      createdAt,
      /** For a Balance Adjustment, which way the balance was off. */
      direction,
      /** For a fee, the Transfer it belongs to. */
      transferId: entries.transferId,
      wallet: { id: wallets.id, name: wallets.name, cardStyle: wallets.cardStyle },
      toWallet: { id: toWallets.id, name: toWallets.name, cardStyle: toWallets.cardStyle },
      category: { id: categories.id, name: categories.name, emoji: categories.emoji, color: categories.color },
    })
    .from(entries)
    .innerJoin(wallets, eq(wallets.id, entries.walletId))
    .leftJoin(toWallets, eq(toWallets.id, entries.toWalletId))
    .leftJoin(categories, eq(categories.id, entries.categoryId))
    .where(and(matches, afterCursor))
    .orderBy(desc(date), desc(createdAt), desc(id))
    // One more than asked for, to know whether there's another page.
    .limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = rows.length > limit ? page.at(-1) : undefined;

  return {
    cutoff,
    totals,
    days: groupByDay(page).map((day) => ({ ...day, net: netOn.get(day.date) ?? money(0) })),
    nextCursor: last ? { date: last.date, createdAt: last.createdAt.toISOString(), id: last.id } : null,
  };
}
