// Limits the API enforces and the apps show in their forms.

export const MIN_PASSWORD_LENGTH = 12;

/** Long enough for any passphrase, short enough that hashing it can't be used to tie up the server. */
export const MAX_PASSWORD_LENGTH = 200;

export const MAX_WALLET_NAME_LENGTH = 50;

export const MAX_CATEGORY_NAME_LENGTH = 30;
