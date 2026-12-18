import { createWalletInput, updateWalletInput, walletId } from "../schemas/wallets";
import { archiveWallet, createWallet, listWallets, restoreWallet, updateWallet } from "../services/wallets";
import { protectedProcedure, router } from "../trpc/init";

export const walletsRouter = router({
  list: protectedProcedure.query(({ ctx }) => listWallets(ctx)),

  create: protectedProcedure.input(createWalletInput).mutation(({ ctx, input }) => createWallet(ctx, input)),

  update: protectedProcedure.input(updateWalletInput).mutation(({ ctx, input }) => updateWallet(ctx, input)),

  archive: protectedProcedure.input(walletId).mutation(({ ctx, input }) => archiveWallet(ctx, input.id)),

  restore: protectedProcedure.input(walletId).mutation(({ ctx, input }) => restoreWallet(ctx, input.id)),
});
