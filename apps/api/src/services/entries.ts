import { DEFAULT_TIME_ZONE, EXPLAINED_KIND, calendarDate, defaultFeeCategory, type CalendarDate, type CategoryKind } from "@mone/core";
import { and, desc, eq, isNull, schema, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { convertAdjustmentInput, createEntryInput, createTransferInput, updateEntryInput, updateTransferInput } from "../schemas/entries";

type WithDatabase = { db: Database };
type WithClock = WithDatabase & { now: () => Date };

/** Refuses an archived Wallet, unless it's the one the entry being changed already has. */
async function requireUsableWallet(db: Database, id: string, current?: string | null) {
  const { wallets } = schema;
  const notArchived = id === current ? undefined : isNull(wallets.archivedAt);
  const [wallet] = await db.select({ id: wallets.id }).from(wallets).where(and(eq(wallets.id, id), notArchived));
  if (!wallet) {
    throw new TRPCError({ code: "NOT_FOUND", message: "That wallet doesn't exist or is archived." });
  }
}

/** Refuses an archived Category in the same way, and one of the other kind always. */
async function requireUsableCategory(db: Database, id: string, kind: CategoryKind, current?: string | null) {
  const { categories } = schema;
  const notArchived = id === current ? undefined : isNull(categories.archivedAt);
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.kind, kind), notArchived));
  if (!category) {
    throw new TRPCError({ code: "NOT_FOUND", message: `That ${kind} category doesn't exist or is archived.` });
  }
}

/** The fee's Category: the one picked, else the one it has, else Other. */
async function feeCategoryId(db: Database, picked: string | undefined, current?: string | null) {
  const chosen = picked ?? current;
  if (chosen) {
    await requireUsableCategory(db, chosen, "expense", current);
    return chosen;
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

function refuseSameWallet({ walletId, toWalletId }: { walletId: string; toWalletId: string }) {
  if (walletId === toWalletId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Pick two different wallets to transfer between." });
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
  await requireUsableWallet(db, details.walletId);
  await requireUsableCategory(db, details.categoryId, details.kind);
  return insertEntry(db, { ...details, createdAt });
}

/** Moves money between two Wallets. Any fee is a separate Expense from the Wallet the money left, linked to the Transfer. */
export async function createTransfer({ db, now }: WithClock, { fee, ...details }: z.output<typeof createTransferInput>) {
  const { walletId, toWalletId, date } = details;
  const createdAt = now();
  refuseFutureDate(date, createdAt);
  refuseSameWallet(details);
  await requireUsableWallet(db, walletId);
  await requireUsableWallet(db, toWalletId);
  return db.transaction(async (tx) => {
    const transfer = await insertEntry(tx, { ...details, kind: "transfer", createdAt });
    if (fee) {
      const categoryId = await feeCategoryId(tx, fee.categoryId);
      await insertEntry(tx, { kind: "expense", walletId, categoryId, transferId: transfer.id, amount: fee.amount, date, createdAt });
    }
    return transfer;
  });
}

async function requireEntry(db: Database, id: string) {
  const [entry] = await db.select().from(schema.entries).where(eq(schema.entries.id, id));
  if (!entry) {
    throw new TRPCError({ code: "NOT_FOUND", message: "That entry doesn't exist. It may have been deleted." });
  }
  return entry;
}

/** An entry to change or delete. A fee has to follow its Transfer, so it can't be changed by itself. */
async function requireChangeable(db: Database, id: string) {
  const entry = await requireEntry(db, id);
  if (entry.transferId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "That's a transfer's fee. Change it from its transfer." });
  }
  return entry;
}

/** Everything about an entry that can be corrected. A fee is corrected in its Transfer, so it gives that instead. */
export async function getEntry({ db }: WithDatabase, id: string) {
  const { entries } = schema;
  const found = await requireEntry(db, id);
  const entry = found.transferId ? await requireEntry(db, found.transferId) : found;
  const { kind, direction, walletId, toWalletId, categoryId, amount, date, note } = entry;
  const details = { id: entry.id, walletId, amount, date, note };
  if (kind === "balance_adjustment" && direction) {
    return { ...details, kind, direction };
  }
  if ((kind === "expense" || kind === "income") && categoryId) {
    return { ...details, kind, categoryId };
  }
  if (kind === "transfer" && toWalletId) {
    const [fee] = await db
      .select({ amount: entries.amount, categoryId: entries.categoryId })
      .from(entries)
      .where(eq(entries.transferId, entry.id));
    return { ...details, kind, toWalletId, fee: fee ?? null };
  }
  throw new Error(`Entry ${entry.id} is missing what its kind needs.`);
}

export function updateEntry({ db, now }: WithClock, { id, ...details }: z.output<typeof updateEntryInput>) {
  refuseFutureDate(details.date, now());
  return db.transaction(async (tx) => {
    const current = await requireChangeable(tx, id);
    if (current.kind === "transfer") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "That entry is a transfer, which can't become an expense or income." });
    }
    if (current.kind === "balance_adjustment") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "That entry is a balance adjustment. Pick a category for it instead." });
    }
    await requireUsableWallet(tx, details.walletId, current.walletId);
    await requireUsableCategory(tx, details.categoryId, details.kind, current.categoryId);
    await tx.update(schema.entries).set(details).where(eq(schema.entries.id, id));
  });
}

/** Replaces a Transfer's details. Its fee follows its Wallet and date, and is added or removed as needed. */
export function updateTransfer({ db, now }: WithClock, { id, fee, ...details }: z.output<typeof updateTransferInput>) {
  const { entries } = schema;
  const { walletId, toWalletId, date } = details;
  refuseFutureDate(date, now());
  refuseSameWallet(details);
  return db.transaction(async (tx) => {
    const current = await requireChangeable(tx, id);
    if (current.kind !== "transfer") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "That entry isn't a transfer, and can't become one." });
    }
    await requireUsableWallet(tx, walletId, current.walletId);
    await requireUsableWallet(tx, toWalletId, current.toWalletId);
    await tx.update(entries).set(details).where(eq(entries.id, id));

    const [currentFee] = await tx.delete(entries).where(eq(entries.transferId, id)).returning();
    if (fee) {
      const categoryId = await feeCategoryId(tx, fee.categoryId, currentFee?.categoryId);
      const { createdAt } = current;
      await insertEntry(tx, { kind: "expense", walletId, categoryId, transferId: id, amount: fee.amount, date, createdAt });
    }
  });
}

/** Explains a Balance Adjustment: it becomes an Expense if money was missing, or Income if there was extra. */
export function convertAdjustment({ db }: WithDatabase, { id, categoryId }: z.output<typeof convertAdjustmentInput>) {
  return db.transaction(async (tx) => {
    const { direction } = await requireEntry(tx, id);
    if (!direction) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Only a balance adjustment can be given a category this way." });
    }
    const kind = EXPLAINED_KIND[direction];
    await requireUsableCategory(tx, categoryId, kind);
    await tx.update(schema.entries).set({ kind, categoryId, direction: null }).where(eq(schema.entries.id, id));
  });
}

/** Deletes an entry, and a Transfer's fee along with it. */
export function deleteEntry({ db }: WithDatabase, id: string) {
  const { entries } = schema;
  return db.transaction(async (tx) => {
    await requireChangeable(tx, id);
    await tx.delete(entries).where(eq(entries.transferId, id));
    await tx.delete(entries).where(eq(entries.id, id));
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
