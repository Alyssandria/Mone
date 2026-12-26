import type { Category } from "../categories/category";
import { CategoryIcon } from "../categories/CategoryIcon";

type Props = { categories: Category[]; value: string | undefined; onChange: (id: string) => void };

/** Radio buttons drawn as icons, so arrow keys and screen readers work as usual. */
export function CategoryGrid({ categories, value, onChange }: Props) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Category</legend>
      <div className="grid grid-cols-4 gap-1">
        {categories.map((category) => (
          <label
            key={category.id}
            className="relative flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl border border-transparent py-2 text-center text-xs has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="category"
              required
              checked={category.id === value}
              onChange={() => onChange(category.id)}
              className="sr-only"
            />
            <CategoryIcon category={category} />
            <span className="line-clamp-2 w-full break-words">{category.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
