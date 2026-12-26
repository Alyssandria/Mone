import { MAX_WALLET_NAME_LENGTH, money } from "@mone/core";
import { z } from "zod";

export const walletId = z.object({ id: z.uuid() });

export const createWalletInput = z.object({
  name: z.string().trim().min(1).max(MAX_WALLET_NAME_LENGTH),
  openingBalance: z.int().nonnegative().transform((centavos) => money(centavos)),
  savings: z.boolean(),
});

export const updateWalletInput = createWalletInput.extend(walletId.shape);
