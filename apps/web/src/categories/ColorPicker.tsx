import { CATEGORY_COLORS, type CategoryColor } from "@mone/core";

/** Radio buttons drawn as swatches, so arrow keys and screen readers work as usual. */
export function ColorPicker({ value, onChange }: { value: CategoryColor; onChange: (color: CategoryColor) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Color</legend>
      <div className="flex flex-wrap gap-1">
        {CATEGORY_COLORS.map((color) => (
          <label key={color} className="grid size-11 cursor-pointer place-items-center" title={color}>
            <input
              type="radio"
              name="color"
              value={color}
              aria-label={color}
              checked={color === value}
              onChange={() => onChange(color)}
              className="peer sr-only"
            />
            <span
              className="size-8 rounded-full ring-offset-2 ring-offset-popover peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-6 peer-focus-visible:outline-ring"
              style={{ backgroundColor: `var(--category-${color})` }}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
