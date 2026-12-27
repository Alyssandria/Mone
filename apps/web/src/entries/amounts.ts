import { MAX_ENTRY_AMOUNT } from "@mone/core";
import { readAmount } from "../amount";

/** Reads a typed amount that can be logged, or undefined. */
export function readEntryAmount(typed: string) {
  const amount = readAmount(typed);
  return amount !== undefined && amount > 0 && amount <= MAX_ENTRY_AMOUNT ? amount : undefined;
}

/** Reads a typed fee: null when there is none, left blank or zero, or undefined when it can't be logged. */
export function readFee(typed: string) {
  return typed.trim() === "" || readAmount(typed) === 0 ? null : readEntryAmount(typed);
}
