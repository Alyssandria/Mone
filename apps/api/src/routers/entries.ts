import { createEntryInput, createTransferInput, lastWalletInput } from "../schemas/entries";
import { createEntry, createTransfer, lastWallet } from "../services/entries";
import { protectedProcedure, router } from "../trpc/init";

export const entriesRouter = router({
  create: protectedProcedure.input(createEntryInput).mutation(({ ctx, input }) => createEntry(ctx, input)),

  createTransfer: protectedProcedure.input(createTransferInput).mutation(({ ctx, input }) => createTransfer(ctx, input)),

  lastWallet: protectedProcedure.input(lastWalletInput).query(({ ctx, input }) => lastWallet(ctx, input.kind)),
});
