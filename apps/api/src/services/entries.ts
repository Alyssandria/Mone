import { DEFAULT_TIME_ZONE, calendarDate, defaultFeeCategory, type CalendarDate, type CategoryKind } from "@mone/core";
import { and, desc, eq, isNull, schema, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { createEntryInput, createTransferInput } from "../schemas/entries";

type WithDatabase = { db: Database };
type WithClock = WithDatabase & { now: () => Date };

async function requireActiveWallet(db: Database, id: string) {
  const { wallets } = schema;
  const [wallet] = await db.select({ id: wallets.id }).from(wallets).where(and(eq(wallets.id, id), isNull(wallets.archivedAt)));
  if (!wallet) {
    throw new TRPCError({ code: "NOT_FOUND", message: "That wallet doesn't exist or is archived." });
  }
}

async function requireActiveCategory(db: Database, id: string, kind: CategoryKind) {
  const { categories } = schema;
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.kind, kind), isNull(categories.archivedAt)));
  if (!category) {
    throw new TRPCError({ code: "NOT_FOUND", message: `That ${kind} category doesn't exist or is archived.` });
  }
}

/** The fee's Category: the one picked, or Other. */
async function feeCategoryId(db: Database, picked: string | undefined) {
  if (picked) {
    await requireActiveCategory(db, picked, "expense");
    return picked;
  }
  const { id, kind, name, archivedAt } = schema.categories;
  const fallback = defaultFeeCategory(await db.select({ id, kind, name }).from(schema.categories).where(isNull(archivedAt)));
  if (!fallback) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Pick a category for the fee." });
  }
  return fallback.id;
}

function refuseFutureDate(date: CalendarDate, now: Date) {
  if (date > calendarDate(now, DEFAULT_TIME_ZONE)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "That date is in the future. Pick today or earlier." });
  }
}

async function insertEntry(db: Database, entry: typeof schema.entries.$inferInsert) {
  const [created] = await db.insert(schema.entries).values(entry).returning({ id: schema.entries.id });
  if (!created) {
    throw new Error("The database didn't return the new entry.");
  }
  return created;
}

/** Logs an Expense or Income. The Wallet's balance follows, since it's calculated from its entries (ADR 0004). */
export async function createEntry({ db, now }: WithClock, details: z.output<typeof createEntryInput>) {
  const createdAt = now();
  refuseFutureDate(details.date, createdAt);
  await requireActiveWallet(db, details.walletId);
  await requireActiveCategory(db, details.categoryId, details.kind);
  return insertEntry(db, { ...details, createdAt });
}

/** Moves money between two Wallets. Any fee is a separate Expense from the Wallet the money left, linked to the Transfer. */
export async function createTransfer({ db, now }: WithClock, { fee, ...details }: z.output<typeof createTransferInput>) {
  const { walletId, toWalletId, date } = details;
  const createdAt = now();
  refuseFutureDate(date, createdAt);
  if (walletId === toWalletId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Pick two different wallets to transfer between." });
  }
  await requireActiveWallet(db, walletId);
  await requireActiveWallet(db, toWalletId);
  return db.transaction(async (tx) => {
    const transfer = await insertEntry(tx, { ...details, kind: "transfer", createdAt });
    if (fee) {
      const categoryId = await feeCategoryId(tx, fee.categoryId);
      await insertEntry(tx, { kind: "expense", walletId, categoryId, transferId: transfer.id, amount: fee.amount, date, createdAt });
    }
    return transfer;
  });
}

/**
 * The Wallet most recently picked for this kind of entry, to preselect for the next one.
 * Archived Wallets don't count, nor do Transfer fees, whose Wallet nobody picked.
 */
export async function lastWallet({ db }: WithDatabase, kind: CategoryKind) {
  const { entries, wallets } = schema;
  const [last] = await db
    .select({ walletId: entries.walletId })
    .from(entries)
    .innerJoin(wallets, eq(wallets.id, entries.walletId))
    .where(and(eq(entries.kind, kind), isNull(entries.transferId), isNull(wallets.archivedAt)))
    .orderBy(desc(entries.createdAt))
    .limit(1);
  return { walletId: last?.walletId ?? null };
}
