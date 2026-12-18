import { DEFAULT_TIME_ZONE, addMoney, calendarDate, type Money } from "@mone/core";
import { asc, eq, schema, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc/init";

const walletInput = z.object({
  name: z.string().trim().min(1).max(50),
  openingBalance: z.int().nonnegative().transform((centavos) => centavos as Money),
  savings: z.boolean(),
});

const walletId = z.object({ id: z.uuid() });

function foundWallet([wallet]: { id: string }[]) {
  if (!wallet) throw new TRPCError({ code: "NOT_FOUND", message: "That wallet doesn't exist." });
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

export const walletsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const { id, name, savings, openingBalance, openedOn, createdAt, archivedAt } = schema.wallets;
    const rows = await ctx.db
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
  }),

  create: protectedProcedure.input(walletInput).mutation(async ({ ctx, input }) => {
    const now = ctx.now();
    const created = await ctx.db
      .insert(schema.wallets)
      .values({ ...input, openedOn: calendarDate(now, DEFAULT_TIME_ZONE), createdAt: now })
      .returning({ id: schema.wallets.id });
    return foundWallet(created);
  }),

  update: protectedProcedure
    .input(walletInput.extend(walletId.shape))
    .mutation(({ ctx, input: { id, ...changes } }) => changeWallet(ctx.db, id, changes)),

  /** Hides a Wallet and leaves it out of the totals. Nothing is deleted, so its history still adds up. */
  archive: protectedProcedure
    .input(walletId)
    .mutation(({ ctx, input }) => changeWallet(ctx.db, input.id, { archivedAt: ctx.now() })),

  restore: protectedProcedure
    .input(walletId)
    .mutation(({ ctx, input }) => changeWallet(ctx.db, input.id, { archivedAt: null })),
});
