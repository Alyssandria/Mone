import { addDays, type CalendarDate } from "@mone/core";

// A calendar date has no time zone, so it's read and written in the same one.
const shortDay = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });

/** Shows a date with its weekday, e.g. "Tue, Dec 29". */
export function formatDay(date: CalendarDate): string {
  return shortDay.format(new Date(date));
}

/** Names a day the way a statement would: Today, Yesterday, or its date, with the year when it isn't this one. */
export function dayLabel(date: CalendarDate, today: CalendarDate): string {
  if (date === today) {
    return "Today";
  }
  if (date === addDays(today, -1)) {
    return "Yesterday";
  }
  const year = date.slice(0, 4);
  return today.startsWith(year) ? formatDay(date) : `${formatDay(date)}, ${year}`;
}
