import { LONGEST_MONTH, MAX_PAYDAY_OFFSET_DAYS, SUNDAY_RULES } from "@mone/core";
import { z } from "zod";

const dayOfMonth = z.int().min(1).max(LONGEST_MONTH);

export const cutoffSettingsInput = z.object({
  cutoffDays: z.tuple([dayOfMonth, dayOfMonth]),
  paydayOffsetDays: z.int().min(0).max(MAX_PAYDAY_OFFSET_DAYS),
  sundayRule: z.enum(SUNDAY_RULES),
});
