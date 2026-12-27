import { DEFAULT_TIME_ZONE, addMoney, calendarDate, money, subtractMoney, type Money } from "@mone/core";
import { and, asc, eq, isNull, max, schema, sql, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { createWalletInput, updateBalanceInput, updateWalletInput } from "../schemas/wallets";

type WithDatabase = { db: Database };
type WithClock = WithDatabase & { now: () => Date };

function foundWallet([wallet]: { id: string }[]) {
  if (!wallet) {
    throw new TRPCError({ code: "NOT_FOUND", message: "That wallet doesn't exist." });
  }
  return wallet;
}

async function changeWallet(db: Database, id: string, changes: Partial<typeof schema.wallets.$inferInsert>) {
  const { wallets } = schema;
  return foundWallet(await db.update(wallets).set(changes).where(eq(wallets.id, id)).returning({ id: wallets.id }));
}

type WalletDetails = z.output<typeof createWalletInput>;

function walletColumns({ card, ...details }: WalletDetails) {
  if (!card) {
    return details;
  }
  return { ...details, cardStyle: card.style, cardName: card.name, cardLastFour: card.lastFour, cardImage: card.image };
}

async function nextPlace(db: Database) {
  const [last] = await db.select({ place: max(schema.wallets.sortOrder) }).from(schema.wallets);
  return (last?.place ?? 0) + 1;
}

function totalsOf(wallets: { savings: boolean; balance: Money }[]) {
  const sum = (savings: boolean) => addMoney(...wallets.filter((w) => w.savings === savings).map((w) => w.balance));
  const [spendable, savings] = [sum(false), sum(true)];
  return { all: addMoney(spendable, savings), spendable, savings };
}

/**
 * What each Wallet's entries add up to: Income, Transfers in and extra money found,
 * minus Expenses, Transfers out and money found missing.
 * Wallets without entries have no row.
 */
function movedByWallet(db: Database) {
  const { kind, direction, amount, walletId, toWalletId } = schema.entries;
  const signed = sql<number>`case when ${kind} in ('expense', 'transfer') or ${direction} = 'missing' then -${amount} else ${amount} end`;
  const changes = db
    .select({ walletId: sql<string>`${walletId}`.as("changed_wallet_id"), change: signed.as("change") })
    .from(schema.entries)
    .unionAll(
      db
        .select({ walletId: sql<string>`${toWalletId}`.as("changed_wallet_id"), change: sql<number>`${amount}`.as("change") })
        .from(schema.entries)
        .where(eq(kind, "transfer")),
    )
    .as("changes");
  return db
    .select({ walletId: changes.walletId, total: sql`sum(${changes.change})`.mapWith(Number).as("total") })
    .from(changes)
    .groupBy(changes.walletId)
    .as("moved");
}

export async function listWallets({ db }: WithDatabase) {
  const { id, name, savings, openingBalance, openedOn, sortOrder, createdAt, archivedAt } = schema.wallets;
  const { cardStyle, cardName, cardLastFour, cardImage } = schema.wallets;
  const card = { style: cardStyle, name: cardName, lastFour: cardLastFour, image: cardImage };
  const moved = movedByWallet(db);
  const rows = await db
    .select({ id, name, savings, openingBalance, openedOn, card, archivedAt, moved: moved.total })
    .from(schema.wallets)
    .leftJoin(moved, eq(moved.walletId, id))
    .orderBy(asc(sortOrder), asc(createdAt));
  const all = rows.map(({ archivedAt, moved, ...wallet }) => ({
    isArchived: archivedAt !== null,
    wallet: { ...wallet, balance: addMoney(wallet.openingBalance, money(moved ?? 0)) },
  }));
  const wallets = all.filter((row) => !row.isArchived).map((row) => row.wallet);
  const archived = all.filter((row) => row.isArchived).map((row) => row.wallet);
  return { wallets, archived, totals: totalsOf(wallets) };
}

export async function createWallet({ db, now }: WithClock, details: WalletDetails) {
  const createdAt = now();
  const created = await db
    .insert(schema.wallets)
    .values({
      ...walletColumns(details),
      openedOn: calendarDate(createdAt, DEFAULT_TIME_ZONE),
      sortOrder: await nextPlace(db),
      createdAt,
    })
    .returning({ id: schema.wallets.id });
  return foundWallet(created);
}

export function updateWallet({ db }: WithDatabase, { id, ...details }: z.output<typeof updateWalletInput>) {
  return changeWallet(db, id, walletColumns(details));
}

/** Records how far the real balance is from the tracked one, rather than overwriting it (ADR 0004). */
export function updateBalance({ db, now }: WithClock, { id, balance }: z.output<typeof updateBalanceInput>) {
  const { wallets, entries } = schema;
  return db.transaction(async (tx) => {
    // Locks the Wallet, so a double tap can't record the same difference twice.
    const [wallet] = await tx
      .select({ openingBalance: wallets.openingBalance })
      .from(wallets)
      .where(and(eq(wallets.id, id), isNull(wallets.archivedAt)))
      .for("update");
    if (!wallet) {
      throw new TRPCError({ code: "NOT_FOUND", message: "That wallet doesn't exist or is archived." });
    }
    const moved = movedByWallet(tx);
    const [change] = await tx.select({ total: moved.total }).from(moved).where(eq(moved.walletId, id));
    const difference = subtractMoney(balance, addMoney(wallet.openingBalance, money(change?.total ?? 0)));
    if (difference === 0) {
      return;
    }
    const createdAt = now();
    await tx.insert(entries).values({
      kind: "balance_adjustment",
      walletId: id,
      direction: difference < 0 ? "missing" : "extra",
      amount: money(Math.abs(difference)),
      date: calendarDate(createdAt, DEFAULT_TIME_ZONE),
      createdAt,
    });
  });
}

/** Puts the Wallets in the given order, which must name each one that isn't archived exactly once. */
export function reorderWallets({ db }: WithDatabase, ids: string[]) {
  const { wallets } = schema;
  return db.transaction(async (tx) => {
    const current = await tx.select({ id: wallets.id }).from(wallets).where(isNull(wallets.archivedAt));
    const named = new Set(ids);
    if (ids.length !== current.length || !current.every((wallet) => named.has(wallet.id))) {
      throw new TRPCError({ code: "CONFLICT", message: "Your wallets have changed since. Refresh and try again." });
    }
    for (const [index, id] of ids.entries()) {
      await tx.update(wallets).set({ sortOrder: index + 1 }).where(eq(wallets.id, id));
    }
  });
}

/** Hides a Wallet and leaves it out of the totals. Nothing is deleted, so its history still adds up. */
export function archiveWallet({ db, now }: WithClock, id: string) {
  return changeWallet(db, id, { archivedAt: now() });
}

/** Brings an archived Wallet back at the end, since the others may have been reordered meanwhile. */
export async function restoreWallet({ db }: WithDatabase, id: string) {
  return changeWallet(db, id, { archivedAt: null, sortOrder: await nextPlace(db) });
}
