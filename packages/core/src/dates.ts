/** A calendar date in Manila, formatted YYYY-MM-DD. All financial dates are Manila calendar dates. */
export type CalendarDate = string & { readonly __brand: "CalendarDate" };

const manilaFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The Manila calendar date of an instant, e.g. 2026-12-16T16:30Z → "2026-12-17". */
export function manilaDate(instant: Date): CalendarDate {
  return manilaFormat.format(instant) as CalendarDate;
}
