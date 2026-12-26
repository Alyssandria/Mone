import { parsePesos, type Money } from "@mone/core";

/** Reads an amount the owner typed, or undefined when it isn't one. */
export function readAmount(typed: string): Money | undefined {
  try {
    return parsePesos(typed);
  } catch {
    return undefined;
  }
}
