import { ENTRY_KINDS, MAX_NOTE_LENGTH } from "@mone/core";
import { z } from "zod";
import { calendarDay } from "./dates";

export const activityInput = z.object({
  /** Any date in the Cutoff to show. Today's Cutoff without it. */
  on: calendarDay.optional(),
  kind: z.enum(ENTRY_KINDS).optional(),
  walletId: z.uuid().optional(),
  /** Part of a note or a Category's name. */
  search: z.string().trim().max(MAX_NOTE_LENGTH).optional(),
  limit: z.int().min(1).max(100).default(50),
  /** The last entry of the page before, as that page returned it. */
  cursor: z.object({ date: calendarDay, createdAt: z.iso.datetime(), id: z.uuid() }).nullish(),
});
