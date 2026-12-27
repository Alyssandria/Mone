import { DEFAULT_TIME_ZONE, calendarDate, type CategoryKind } from "@mone/core";
import { and, desc, eq, isNull, schema, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { createEntryInput } from "../schemas/entries";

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

/** Logs an Expense or Income. The Wallet's balance follows, since it's calculated from its entries (ADR 0004). */
export async function createEntry({ db, now }: WithClock, details: z.output<typeof createEntryInput>) {
  const createdAt = now();
  if (details.date > calendarDate(createdAt, DEFAULT_TIME_ZONE)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "That date is in the future. Pick today or earlier." });
  }
  await requireActiveWallet(db, details.walletId);
  await requireActiveCategory(db, details.categoryId, details.kind);
  const [created] = await db.insert(schema.entries).values({ ...details, createdAt }).returning({ id: schema.entries.id });
  if (!created) {
    throw new Error("The database didn't return the new entry.");
  }
  return created;
}

/** The Wallet most recently used for this kind of entry, to preselect for the next one. Archived Wallets don't count. */
export async function lastWallet({ db }: WithDatabase, kind: CategoryKind) {
  const { entries, wallets } = schema;
  const [last] = await db
    .select({ walletId: entries.walletId })
    .from(entries)
    .innerJoin(wallets, eq(wallets.id, entries.walletId))
    .where(and(eq(entries.kind, kind), isNull(wallets.archivedAt)))
    .orderBy(desc(entries.createdAt))
    .limit(1);
  return { walletId: last?.walletId ?? null };
}
