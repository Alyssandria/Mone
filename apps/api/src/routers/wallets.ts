import { createWalletInput, reorderWalletsInput, updateBalanceInput, updateWalletInput, walletId } from "../schemas/wallets";
import { archiveWallet, createWallet, listWallets, reorderWallets, restoreWallet, updateBalance, updateWallet } from "../services/wallets";
import { protectedProcedure, router } from "../trpc/init";

export const walletsRouter = router({
  list: protectedProcedure.query(({ ctx }) => listWallets(ctx)),

  create: protectedProcedure.input(createWalletInput).mutation(({ ctx, input }) => createWallet(ctx, input)),

  update: protectedProcedure.input(updateWalletInput).mutation(({ ctx, input }) => updateWallet(ctx, input)),

  updateBalance: protectedProcedure.input(updateBalanceInput).mutation(({ ctx, input }) => updateBalance(ctx, input)),

  reorder: protectedProcedure.input(reorderWalletsInput).mutation(({ ctx, input }) => reorderWallets(ctx, input.ids)),

  archive: protectedProcedure.input(walletId).mutation(({ ctx, input }) => archiveWallet(ctx, input.id)),

  restore: protectedProcedure.input(walletId).mutation(({ ctx, input }) => restoreWallet(ctx, input.id)),
});
