import { isCalendarDate } from "@mone/core";
import { z } from "zod";

export const calendarDay = z.string().transform((text, ctx) => {
  if (isCalendarDate(text)) {
    return text;
  }
  ctx.addIssue("Use a real date, written YYYY-MM-DD.");
  return z.NEVER;
});
