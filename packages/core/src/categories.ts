export const CATEGORY_KINDS = ["expense", "income"] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

/** Names rather than color codes, so each theme can choose its own shades. */
export const CATEGORY_COLORS = ["red", "orange", "amber", "green", "teal", "blue", "purple", "pink", "gray"] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

// Built from a string because TypeScript only allows a /…/v literal when targeting ES2024.
const ONE_EMOJI = new RegExp("^\\p{RGI_Emoji}$", "v");

/** Whether the text is exactly one emoji. Many are several characters long, such as 👩‍💻. */
export function isEmoji(text: string): boolean {
  return ONE_EMOJI.test(text);
}
