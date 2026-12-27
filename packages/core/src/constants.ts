import { money } from "./money";

// Limits the API enforces and the apps show in their forms.

export const MIN_PASSWORD_LENGTH = 12;

/** Long enough for any passphrase, short enough that hashing it can't be used to tie up the server. */
export const MAX_PASSWORD_LENGTH = 200;

export const MAX_WALLET_NAME_LENGTH = 50;

export const MAX_CARD_NAME_LENGTH = 30;

/** In characters of a base64 data URL, so about 75 KB. Images are stored with their Wallet and sent with every list. */
export const MAX_CARD_IMAGE_LENGTH = 100_000;

export const MAX_CATEGORY_NAME_LENGTH = 30;

export const MAX_NOTE_LENGTH = 200;

/** ₱1 billion: far above any real entry, and low enough that balances can't outgrow exact numbers. */
export const MAX_ENTRY_AMOUNT = money(100_000_000_000);
