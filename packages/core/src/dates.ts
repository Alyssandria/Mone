/** A date on the calendar, formatted YYYY-MM-DD, with no time or time zone attached. */
export type CalendarDate = string & { readonly __brand: "CalendarDate" };

/** The time zone Mone's financial dates follow unless told otherwise. */
export const DEFAULT_TIME_ZONE = "Asia/Manila";

/** The calendar date of an instant in a time zone, e.g. 2026-12-16T16:30Z in Asia/Manila → "2026-12-17". */
export function calendarDate(instant: Date, timeZone: string): CalendarDate {
  // Canadian English is the locale that writes dates as YYYY-MM-DD.
  const format = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- this locale's format is what CalendarDate means
  return format.format(instant) as CalendarDate;
}
