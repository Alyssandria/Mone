import { CATEGORY_KINDS, type CategoryKind } from "./categories";

/** The ways money moves. Expenses and Income have a Category; a Transfer has a second Wallet instead. */
export const ENTRY_KINDS = [...CATEGORY_KINDS, "transfer"] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

/** Where a Transfer's fee goes unless the owner picks: the Other preset. None if it was renamed or archived. */
export function defaultFeeCategory<C extends { kind: CategoryKind; name: string }>(activeCategories: C[]): C | undefined {
  return activeCategories.find((category) => category.kind === "expense" && category.name === "Other");
}
