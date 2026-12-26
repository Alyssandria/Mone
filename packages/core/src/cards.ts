export const CARD_PRESET_KEYS = ["gcash", "maya", "bpi", "bdo", "metrobank", "cash", "slate", "graphite", "sand"] as const;
export type CardPreset = (typeof CARD_PRESET_KEYS)[number];

/** A hex code such as #1a2b3c. */
export type CardColor = `#${string}`;

/** How a Wallet's card looks. */
export type CardStyle =
  | { type: "preset"; preset: CardPreset }
  | { type: "color"; color: CardColor }
  | { type: "gradient"; from: CardColor; to: CardColor };

/** Codes rather than theme colors: a card looks like the real one in any theme. */
export const CARD_PRESETS: Record<CardPreset, { label: string; colors: [CardColor, CardColor] }> = {
  gcash: { label: "GCash", colors: ["#0a6cff", "#0046c7"] },
  maya: { label: "Maya", colors: ["#0c1f19", "#0b6e47"] },
  bpi: { label: "BPI", colors: ["#b3262d", "#7d151b"] },
  bdo: { label: "BDO", colors: ["#0b2f7d", "#1c57b5"] },
  metrobank: { label: "Metrobank", colors: ["#0a1f5c", "#4a3fa8"] },
  cash: { label: "Cash", colors: ["#1f5a2c", "#35783f"] },
  slate: { label: "Slate", colors: ["#3d4856", "#5a6676"] },
  graphite: { label: "Graphite", colors: ["#1f2226", "#3a3f45"] },
  sand: { label: "Sand", colors: ["#efe4cc", "#d9c7a3"] },
};

export const DEFAULT_CARD_STYLE: CardStyle = { type: "preset", preset: "slate" };

/** The two ends of a card's background. A single color is the same at both. */
export function cardColors(style: CardStyle): [CardColor, CardColor] {
  switch (style.type) {
    case "preset":
      return CARD_PRESETS[style.preset].colors;
    case "color":
      return [style.color, style.color];
    case "gradient":
      return [style.from, style.to];
  }
}

export type CardInk = "light" | "dark";
export const CARD_INKS: Record<CardInk, CardColor> = { light: "#ffffff", dark: "#191919" };

/** Which text color stays more readable, judged at the end of the card where it reads worst. */
export function cardInk(style: CardStyle): CardInk {
  const worstContrast = (ink: CardInk) => Math.min(...cardColors(style).map((color) => contrast(CARD_INKS[ink], color)));
  return worstContrast("light") >= worstContrast("dark") ? "light" : "dark";
}

/** WCAG 2 contrast ratio, from 1 (the same) to 21 (black on white). */
function contrast(a: CardColor, b: CardColor): number {
  const [luminanceA, luminanceB] = [luminance(a), luminance(b)];
  return (Math.max(luminanceA, luminanceB) + 0.05) / (Math.min(luminanceA, luminanceB) + 0.05);
}

/** WCAG 2 relative luminance, from 0 (black) to 1 (white). */
function luminance(color: CardColor): number {
  const channel = (start: number) => {
    const value = parseInt(color.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}
