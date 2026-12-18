import type { Money } from "@mone/core";
import { z } from "zod";

export const walletId = z.object({ id: z.uuid() });

export const createWalletInput = z.object({
  name: z.string().trim().min(1).max(50),
  openingBalance: z.int().nonnegative().transform((centavos) => centavos as Money),
  savings: z.boolean(),
});

export const updateWalletInput = createWalletInput.extend(walletId.shape);
