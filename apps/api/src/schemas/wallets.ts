import { MAX_WALLET_NAME_LENGTH, type Money } from "@mone/core";
import { z } from "zod";

export const walletId = z.object({ id: z.uuid() });

export const createWalletInput = z.object({
  name: z.string().trim().min(1).max(MAX_WALLET_NAME_LENGTH),
  // Cast because the checks before it, a whole number of centavos, are what Money means (ADR 0006).
  openingBalance: z.int().nonnegative().transform((centavos) => centavos as Money),
  savings: z.boolean(),
});

export const updateWalletInput = createWalletInput.extend(walletId.shape);
