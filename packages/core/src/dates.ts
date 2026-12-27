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

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Whether the text is a real day written YYYY-MM-DD, so not February 30. Such dates compare correctly with < and >. */
export function isCalendarDate(text: string): text is CalendarDate {
  if (!DATE_PATTERN.test(text)) {
    return false;
  }
  // An impossible day either isn't a date at all or rolls over into the next month.
  const midnight = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(midnight.getTime()) && midnight.toISOString().startsWith(text);
}

const midnightUtc = (date: CalendarDate) => new Date(`${date}T00:00:00Z`);

/** A date's numbers. The month counts from 0, as in JavaScript's own dates. */
export function datePartsOf(date: CalendarDate) {
  return { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) - 1, day: Number(date.slice(8)) };
}

/** The date with these numbers. Months and days past either end roll over, so day 0 is the last day of the month before. */
export function dateFromParts(year: number, month: number, day: number): CalendarDate {
  // Not calendarDate(…, "UTC"): that sets up a formatter on each call, far too slow for walking through dates.
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- an ISO timestamp starts with YYYY-MM-DD
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10) as CalendarDate;
}

/** The date this many days later, or earlier when negative. */
export function addDays(date: CalendarDate, days: number): CalendarDate {
  const { year, month, day } = datePartsOf(date);
  return dateFromParts(year, month, day + days);
}

/** How many days `to` comes after `from`. */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return (midnightUtc(to).getTime() - midnightUtc(from).getTime()) / 86_400_000;
}

export function isSunday(date: CalendarDate): boolean {
  return midnightUtc(date).getUTCDay() === 0;
}
