import type { Category } from "./category";

/** A Category's emoji on a tint of its color. Decorative: always show the name beside it. */
export function CategoryIcon({ category }: { category: Pick<Category, "emoji" | "color"> }) {
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-xl text-xl"
      style={{ backgroundColor: `color-mix(in srgb, var(--category-${category.color}) 20%, var(--card))` }}
    >
      {category.emoji}
    </span>
  );
}
