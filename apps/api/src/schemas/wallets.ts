import { CARD_PRESET_KEYS, MAX_CARD_IMAGE_LENGTH, MAX_CARD_NAME_LENGTH, MAX_ENTRY_AMOUNT, MAX_WALLET_NAME_LENGTH, money } from "@mone/core";
import { z } from "zod";

export const walletId = z.object({ id: z.uuid() });

const cardColor = z.templateLiteral(["#", z.string().regex(/^[0-9a-f]{6}$/i)]);

const cardStyle = z.discriminatedUnion("type", [
  z.object({ type: z.literal("preset"), preset: z.enum(CARD_PRESET_KEYS) }),
  z.object({ type: z.literal("color"), color: cardColor }),
  z.object({ type: z.literal("gradient"), from: cardColor, to: cardColor }),
]);

const card = z.object({
  style: cardStyle,
  name: z.string().trim().min(1).max(MAX_CARD_NAME_LENGTH).nullable(),
  // Only ever four digits, so a full card number can't be stored by mistake.
  lastFour: z.string().regex(/^\d{4}$/).nullable(),
  // No SVG: it can carry scripts.
  image: z
    .string()
    .max(MAX_CARD_IMAGE_LENGTH)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
    .nullable(),
});

export const createWalletInput = z.object({
  name: z.string().trim().min(1).max(MAX_WALLET_NAME_LENGTH),
  openingBalance: z.int().nonnegative().transform((centavos) => money(centavos)),
  savings: z.boolean(),
  /** Left out, a new Wallet gets a plain card and an existing one keeps its own. */
  card: card.optional(),
});

export const updateWalletInput = createWalletInput.extend(walletId.shape);

/** What the Wallet really holds. */
export const updateBalanceInput = walletId.extend({
  balance: z.int().nonnegative().max(MAX_ENTRY_AMOUNT).transform((centavos) => money(centavos)),
});

/** Every Wallet that isn't archived, in the new order. */
export const reorderWalletsInput = z.object({ ids: z.array(z.uuid()) });
