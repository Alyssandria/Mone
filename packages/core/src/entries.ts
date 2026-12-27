import { CATEGORY_KINDS, type CategoryKind } from "./categories";

/**
 * The ways a balance changes. Expenses and Income have a Category; a Transfer has a second Wallet instead.
 * A Balance Adjustment has only the direction in which the real balance was off.
 */
export const ENTRY_KINDS = [...CATEGORY_KINDS, "transfer", "balance_adjustment"] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

/** Whether the Wallet really held less than what was tracked, or more. */
export type AdjustmentDirection = "missing" | "extra";

/** What a Balance Adjustment turns into once it's explained. The balance stays put, since the money went the same way. */
export const EXPLAINED_KIND: Record<AdjustmentDirection, CategoryKind> = { missing: "expense", extra: "income" };

/** Where a Transfer's fee goes unless the owner picks: the Other preset. None if it was renamed or archived. */
export function defaultFeeCategory<C extends { kind: CategoryKind; name: string }>(activeCategories: C[]): C | undefined {
  return activeCategories.find((category) => category.kind === "expense" && category.name === "Other");
}
