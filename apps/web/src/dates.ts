import type { CalendarDate } from "@mone/core";

// A calendar date has no time zone, so it's read and written in the same one.
const shortDay = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });

/** Shows a date with its weekday, e.g. "Tue, Dec 29". */
export function formatDay(date: CalendarDate): string {
  return shortDay.format(new Date(date));
}
