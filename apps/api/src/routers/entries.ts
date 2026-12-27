import {
  convertAdjustmentInput,
  createEntryInput,
  createTransferInput,
  entryId,
  lastWalletInput,
  updateEntryInput,
  updateTransferInput,
} from "../schemas/entries";
import { convertAdjustment, createEntry, createTransfer, deleteEntry, getEntry, lastWallet, updateEntry, updateTransfer } from "../services/entries";
import { protectedProcedure, router } from "../trpc/init";

export const entriesRouter = router({
  create: protectedProcedure.input(createEntryInput).mutation(({ ctx, input }) => createEntry(ctx, input)),

  createTransfer: protectedProcedure.input(createTransferInput).mutation(({ ctx, input }) => createTransfer(ctx, input)),

  get: protectedProcedure.input(entryId).query(({ ctx, input }) => getEntry(ctx, input.id)),

  update: protectedProcedure.input(updateEntryInput).mutation(({ ctx, input }) => updateEntry(ctx, input)),

  updateTransfer: protectedProcedure.input(updateTransferInput).mutation(({ ctx, input }) => updateTransfer(ctx, input)),

  convertAdjustment: protectedProcedure.input(convertAdjustmentInput).mutation(({ ctx, input }) => convertAdjustment(ctx, input)),

  delete: protectedProcedure.input(entryId).mutation(({ ctx, input }) => deleteEntry(ctx, input.id)),

  lastWallet: protectedProcedure.input(lastWalletInput).query(({ ctx, input }) => lastWallet(ctx, input.kind)),
});
