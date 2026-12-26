import { CARD_PRESETS, CARD_PRESET_KEYS, cardColors, type CardColor, type CardStyle } from "@mone/core";
import { CardSwatch } from "./WalletCard";

type Props = { value: CardStyle; onChange: (style: CardStyle) => void };

/** Radio buttons drawn as tiny cards, so arrow keys and screen readers work as usual. */
export function CardStylePicker({ value, onChange }: Props) {
  // Custom choices start from the colors already showing.
  const [from, to] = cardColors(value);
  const custom: { label: string; style: CardStyle }[] = [
    { label: "One color", style: { type: "color", color: from } },
    { label: "Gradient", style: { type: "gradient", from, to } },
  ];
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-semibold">Card style</legend>
      <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">
        {CARD_PRESET_KEYS.map((preset) => (
          <StyleOption
            key={preset}
            label={CARD_PRESETS[preset].label}
            style={{ type: "preset", preset }}
            checked={value.type === "preset" && value.preset === preset}
            onChange={onChange}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {custom.map(({ label, style }) => (
          <StyleOption key={style.type} label={label} style={style} checked={value.type === style.type} onChange={onChange} />
        ))}
      </div>
      {value.type === "color" ? (
        <ColorField label="Color" value={value.color} onChange={(color) => onChange({ type: "color", color })} />
      ) : null}
      {value.type === "gradient" ? (
        <div className="grid grid-cols-2 gap-2">
          <ColorField label="From" value={value.from} onChange={(color) => onChange({ ...value, from: color })} />
          <ColorField label="To" value={value.to} onChange={(color) => onChange({ ...value, to: color })} />
        </div>
      ) : null}
    </fieldset>
  );
}

type OptionProps = { label: string; style: CardStyle; checked: boolean; onChange: Props["onChange"] };

function StyleOption({ label, style, checked, onChange }: OptionProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border px-2.5 text-sm has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
      <input type="radio" name="cardStyle" checked={checked} onChange={() => onChange(style)} className="sr-only" />
      <CardSwatch style={style} className="h-5 w-8" />
      <span className="truncate">{label}</span>
    </label>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: CardColor; onChange: (color: CardColor) => void }) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-2 text-sm font-semibold">
      {label}
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(`#${event.target.value.slice(1)}`)}
        className="h-10 w-16 cursor-pointer rounded-lg border border-border bg-transparent p-1"
      />
    </label>
  );
}
