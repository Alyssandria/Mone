import { DEFAULT_TIME_ZONE, addMoney, calendarDate, type Money } from "@mone/core";
import { asc, eq, schema, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { createWalletInput, updateWalletInput } from "../schemas/wallets";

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

function totalsOf(wallets: { savings: boolean; balance: Money }[]) {
  const sum = (savings: boolean) => addMoney(...wallets.filter((w) => w.savings === savings).map((w) => w.balance));
  const [spendable, savings] = [sum(false), sum(true)];
  return { all: addMoney(spendable, savings), spendable, savings };
}

export async function listWallets({ db }: WithDatabase) {
  const { id, name, savings, openingBalance, openedOn, createdAt, archivedAt } = schema.wallets;
  const rows = await db
    .select({ id, name, savings, openingBalance, openedOn, archivedAt })
    .from(schema.wallets)
    .orderBy(asc(createdAt));
  const all = rows.map(({ archivedAt, ...wallet }) => ({
    isArchived: archivedAt !== null,
    wallet: { ...wallet, balance: wallet.openingBalance },
  }));
  const wallets = all.filter((row) => !row.isArchived).map((row) => row.wallet);
  const archived = all.filter((row) => row.isArchived).map((row) => row.wallet);
  return { wallets, archived, totals: totalsOf(wallets) };
}

export async function createWallet({ db, now }: WithClock, details: z.output<typeof createWalletInput>) {
  const createdAt = now();
  const created = await db
    .insert(schema.wallets)
    .values({ ...details, openedOn: calendarDate(createdAt, DEFAULT_TIME_ZONE), createdAt })
    .returning({ id: schema.wallets.id });
  return foundWallet(created);
}

export function updateWallet({ db }: WithDatabase, { id, ...changes }: z.output<typeof updateWalletInput>) {
  return changeWallet(db, id, changes);
}

/** Hides a Wallet and leaves it out of the totals. Nothing is deleted, so its history still adds up. */
export function archiveWallet({ db, now }: WithClock, id: string) {
  return changeWallet(db, id, { archivedAt: now() });
}

export function restoreWallet({ db }: WithDatabase, id: string) {
  return changeWallet(db, id, { archivedAt: null });
}
