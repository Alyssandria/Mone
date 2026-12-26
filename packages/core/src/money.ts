/**
 * Money is an integer number of centavos (ADR 0006).
 * The brand stops a plain `number` from being passed where Money is expected.
 */
declare const moneyBrand: unique symbol;
export type Money = number & { readonly [moneyBrand]: "Money" };

/** Turns a number of centavos into Money, refusing anything that is not a whole number. */
export function money(centavos: number): Money {
  if (!Number.isSafeInteger(centavos)) {
    throw new Error(`Money must be a whole number of centavos, got ${centavos}`);
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the check above is what Money means
  return centavos as Money;
}

const PESOS_PATTERN = /^\d+(\.\d{1,2})?$/;

export function addMoney(...amounts: Money[]): Money {
  return money(amounts.reduce((sum, amount) => sum + amount, 0));
}

export function subtractMoney(from: Money, amount: Money): Money {
  return money(from - amount);
}

/** Splits an amount into equal shares; leftover centavos go one each to the first shares. */
export function splitMoney(total: Money, parts: number): Money[] {
  if (!Number.isInteger(parts) || parts < 1) {
    throw new Error(`Can only split into a whole number of parts (1 or more), got ${parts}`);
  }
  const base = Math.floor(total / parts);
  const leftover = total - base * parts;
  return Array.from({ length: parts }, (_, i) => money(base + (i < leftover ? 1 : 0)));
}

/** Shows centavos as pesos, e.g. 123450 → "₱1,234.50" and -73900 → "−₱739.00". */
export function formatPesos(amount: Money): string {
  const abs = Math.abs(amount);
  const whole = Math.trunc(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fraction = (abs % 100).toString().padStart(2, "0");
  return `${amount < 0 ? "−" : ""}₱${whole}.${fraction}`;
}

/** Reads an amount the user typed (e.g. "₱1,234.50") as centavos. Amounts entered are never negative. */
export function parsePesos(input: string): Money {
  const cleaned = input.trim().replace(/^₱/, "").replaceAll(",", "");
  if (!PESOS_PATTERN.test(cleaned)) {
    throw new Error(`Not a valid peso amount: ${JSON.stringify(input)}`);
  }
  const [whole = "0", fraction = ""] = cleaned.split(".");
  return money(Number(whole) * 100 + Number(fraction.padEnd(2, "0")));
}
