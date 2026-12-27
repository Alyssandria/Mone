import { addDays, dateFromParts, datePartsOf, daysBetween, isSunday, type CalendarDate } from "./dates";

/** Which day a Payday that falls on a Sunday moves to: the Saturday before, or the Monday after. */
export const SUNDAY_RULES = ["earlier", "later"] as const;
export type SundayRule = (typeof SUNDAY_RULES)[number];

export type CutoffSettings = {
  /** The two Cutoff Dates as days of the month, in order. A month too short for one uses its last day. */
  cutoffDays: [number, number];
  /** How many days after its Cutoff Date a Payday comes. */
  paydayOffsetDays: number;
  sundayRule: SundayRule;
};

export const DEFAULT_CUTOFF_SETTINGS: CutoffSettings = { cutoffDays: [10, 25], paydayOffsetDays: 4, sundayRule: "earlier" };

/** A month at most. `cutoffsBetween` doesn't look back far enough for Paydays later than that. */
export const MAX_PAYDAY_OFFSET_DAYS = 31;

/** Moving off a Sunday shifts a Payday by a day, so Cutoff Dates only one day apart could share a Payday. */
export const MIN_DAYS_BETWEEN_CUTOFF_DATES = 2;

/** Says what `hasUsableCutoffDays` asks for. */
export const CUTOFF_DAYS_RULE = `Pick the earlier cutoff date first, with the two at least ${MIN_DAYS_BETWEEN_CUTOFF_DATES} days apart, even in February and into the next month.`;

/** From one Payday up to the day before the next. */
export type Cutoff = {
  /** After the Cutoff Date that produced it, e.g. "10th cutoff". */
  name: string;
  /** Its Payday. */
  start: CalendarDate;
  end: CalendarDate;
  nextPayday: CalendarDate;
};

export const SHORTEST_MONTH = 28;
export const LONGEST_MONTH = 31;

/** Whether the Cutoff Dates are in order and far enough apart in every month, so no Cutoff can end up without days. */
export function hasUsableCutoffDays([first, second]: [number, number]): boolean {
  const [firstInFebruary, secondInFebruary] = [Math.min(first, SHORTEST_MONTH), Math.min(second, SHORTEST_MONTH)];
  const withinMonth = secondInFebruary - firstInFebruary;
  const intoNextMonth = SHORTEST_MONTH - secondInFebruary + first;
  return Math.min(withinMonth, intoNextMonth) >= MIN_DAYS_BETWEEN_CUTOFF_DATES;
}

/** Writes a day of the month as people say it, e.g. 22 → "22nd". */
export function ordinal(day: number): string {
  const isTeen = day >= 11 && day <= 13;
  const suffix = isTeen ? undefined : { 1: "st", 2: "nd", 3: "rd" }[day % 10];
  return `${day}${suffix ?? "th"}`;
}

/** The Payday that a Cutoff Date leads to. `month` counts from 0 and may run past either end of the year. */
function paydayFor({ paydayOffsetDays, sundayRule }: CutoffSettings, year: number, month: number, day: number) {
  const lastDay = datePartsOf(dateFromParts(year, month + 1, 0)).day;
  const cutoffDate = dateFromParts(year, month, Math.min(day, lastDay));
  const payday = addDays(cutoffDate, paydayOffsetDays);
  if (!isSunday(payday)) {
    return payday;
  }
  return addDays(payday, sundayRule === "earlier" ? -1 : 1);
}

/** The Cutoffs that overlap a range of dates, both ends included, in order. */
export function cutoffsBetween(settings: CutoffSettings, from: CalendarDate, to: CalendarDate): Cutoff[] {
  if (from > to) {
    return [];
  }
  const { year, month } = datePartsOf(from);
  const last = datePartsOf(to);
  const months = (last.year - year) * 12 + last.month - month;
  // A Payday can come weeks after its Cutoff Date, so the first Cutoff can start from two months back.
  const paydays = Array.from({ length: months + 4 }, (_, i) => month - 2 + i).flatMap((m) =>
    settings.cutoffDays.map((day) => ({ day, date: paydayFor(settings, year, m, day) })),
  );
  return paydays
    .flatMap(({ day, date }, i) => {
      const next = paydays[i + 1];
      return next ? [{ name: `${ordinal(day)} cutoff`, start: date, end: addDays(next.date, -1), nextPayday: next.date }] : [];
    })
    .filter((cutoff) => cutoff.end >= from && cutoff.start <= to);
}

export function cutoffContaining(settings: CutoffSettings, date: CalendarDate): Cutoff {
  const [cutoff] = cutoffsBetween(settings, date, date);
  if (!cutoff) {
    throw new Error(`No cutoff contains ${date}. Check that the cutoff settings are usable.`);
  }
  return cutoff;
}

/** The days left to spend in a Cutoff, counting today. */
export function daysLeft(cutoff: Cutoff, today: CalendarDate): number {
  return daysBetween(today, cutoff.nextPayday);
}
