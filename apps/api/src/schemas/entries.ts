import { CATEGORY_KINDS, MAX_ENTRY_AMOUNT, MAX_NOTE_LENGTH, isCalendarDate, money } from "@mone/core";
import { z } from "zod";

const calendarDay = z.string().transform((text, ctx) => {
  if (isCalendarDate(text)) {
    return text;
  }
  ctx.addIssue("Use a real date, written YYYY-MM-DD.");
  return z.NEVER;
});

const entryAmount = z.int().positive().max(MAX_ENTRY_AMOUNT).transform((centavos) => money(centavos));

const note = z.string().trim().min(1).max(MAX_NOTE_LENGTH).nullable();

const entryKind = z.object({ kind: z.enum(CATEGORY_KINDS) });

export const createEntryInput = entryKind.extend({
  walletId: z.uuid(),
  categoryId: z.uuid(),
  amount: entryAmount,
  date: calendarDay,
  note,
});

export const createTransferInput = z.object({
  walletId: z.uuid(),
  toWalletId: z.uuid(),
  amount: entryAmount,
  date: calendarDay,
  note,
  /** Without a Category, the fee goes in Other. */
  fee: z.object({ amount: entryAmount, categoryId: z.uuid().optional() }).nullable(),
});

export const lastWalletInput = entryKind;
