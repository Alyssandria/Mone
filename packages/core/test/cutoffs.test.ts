import { describe, expect, it } from "vitest";
import {
  DEFAULT_CUTOFF_SETTINGS,
  MAX_PAYDAY_OFFSET_DAYS,
  addDays,
  cutoffContaining,
  cutoffsBetween,
  daysLeft,
  hasUsableCutoffDays,
  isCalendarDate,
  type CutoffSettings,
} from "../src/index";

function day(text: string) {
  if (!isCalendarDate(text)) {
    throw new Error(`Not a date: ${text}`);
  }
  return text;
}

const EARLIER = DEFAULT_CUTOFF_SETTINGS;
const LATER: CutoffSettings = { ...EARLIER, sundayRule: "later" };
const MONTH_END: CutoffSettings = { cutoffDays: [15, 31], paydayOffsetDays: 0, sundayRule: "earlier" };

describe("cutoffContaining: the Cutoff a date belongs to", () => {
  it.each([
    ["the middle of one", EARLIER, "2026-12-16", "10th cutoff", "2026-12-14", "2026-12-28"],
    ["its Payday", EARLIER, "2026-12-29", "25th cutoff", "2026-12-29", "2027-01-13"],
    ["its last day", EARLIER, "2026-12-28", "10th cutoff", "2026-12-14", "2026-12-28"],
    ["a new year in the middle", EARLIER, "2027-01-05", "25th cutoff", "2026-12-29", "2027-01-13"],
    // February 14 and March 14, 2027 are Sundays.
    ["a Sunday Payday moved earlier", EARLIER, "2027-02-13", "10th cutoff", "2027-02-13", "2027-02-28"],
    ["a Sunday Payday moved later", LATER, "2027-02-14", "25th cutoff", "2027-01-29", "2027-02-14"],
    ["the Monday after a Sunday Payday", LATER, "2027-02-15", "10th cutoff", "2027-02-15", "2027-02-28"],
    ["February's 25th, paid in March", EARLIER, "2027-03-01", "25th cutoff", "2027-03-01", "2027-03-12"],
    ["February's 25th before a Payday moved later", LATER, "2027-03-05", "25th cutoff", "2027-03-01", "2027-03-14"],
    ["February's 25th in a leap year, paid on the 29th", EARLIER, "2028-02-29", "25th cutoff", "2028-02-29", "2028-03-13"],
    ["the 10th in a leap February", EARLIER, "2028-02-28", "10th cutoff", "2028-02-14", "2028-02-28"],
    ["a Cutoff Date past the end of February", MONTH_END, "2028-03-01", "31st cutoff", "2028-02-29", "2028-03-14"],
    ["a Payday pulled into the month before", { ...EARLIER, cutoffDays: [1, 15], paydayOffsetDays: 0 }, "2027-07-31", "1st cutoff", "2027-07-31", "2027-08-13"],
  ] satisfies [string, CutoffSettings, string, string, string, string][])("%s", (_case, settings, date, name, start, end) => {
    expect(cutoffContaining(settings, day(date))).toMatchObject({ name, start, end });
  });

  it("knows the next Payday, the day after it ends", () => {
    expect(cutoffContaining(EARLIER, day("2027-01-30"))).toMatchObject({ end: "2027-02-12", nextPayday: "2027-02-13" });
  });
});

describe("cutoffsBetween: the Cutoffs that overlap a range", () => {
  it("lists them in order, including those only partly inside", () => {
    const cutoffs = cutoffsBetween(EARLIER, day("2026-12-28"), day("2027-02-13"));

    expect(cutoffs.map(({ name, start }) => [name, start])).toEqual([
      ["10th cutoff", "2026-12-14"],
      ["25th cutoff", "2026-12-29"],
      ["10th cutoff", "2027-01-14"],
      ["25th cutoff", "2027-01-29"],
      ["10th cutoff", "2027-02-13"],
    ]);
  });

  it("is empty when the range ends before it starts", () => {
    expect(cutoffsBetween(EARLIER, day("2026-12-28"), day("2026-12-01"))).toEqual([]);
  });
});

describe("every date belongs to exactly one Cutoff", () => {
  const schedules: [number, number][] = [[10, 25], [15, 30], [15, 31], [7, 28], [1, 15], [21, 28], [5, 30], [10, 12], [1, 27]];
  const every = schedules.flatMap((cutoffDays) =>
    [0, 4, MAX_PAYDAY_OFFSET_DAYS].flatMap((paydayOffsetDays) =>
      (["earlier", "later"] as const).map((sundayRule) => ({ cutoffDays, paydayOffsetDays, sundayRule })),
    ),
  );

  it.each(every)("with $cutoffDays, $paydayOffsetDays days, Sundays $sundayRule", (settings) => {
    const [from, to] = [day("2027-01-01"), day("2029-01-31")];
    const cutoffs = cutoffsBetween(settings, from, to);

    // Two a month for 25 months, plus or minus the ones cut by the range's ends.
    expect(cutoffs.length).toBeGreaterThanOrEqual(49);
    expect(cutoffs.every(({ start, end }) => start <= end)).toBe(true);
    // Each starts right after the one before, so there are no gaps and no overlaps.
    expect(cutoffs.slice(1).map((cutoff) => cutoff.start)).toEqual(cutoffs.slice(0, -1).map((cutoff) => addDays(cutoff.end, 1)));
    for (let date = from; date <= to; date = addDays(date, 1)) {
      const { start, end } = cutoffContaining(settings, date);
      expect(start <= date && date <= end).toBe(true);
    }
  });
});

describe("daysLeft: the days until Payday, counting today", () => {
  it.each([
    ["2026-12-14", 15],
    ["2026-12-16", 13],
    ["2026-12-28", 1],
  ])("on %s is %i", (today, left) => {
    expect(daysLeft(cutoffContaining(EARLIER, day(today)), day(today))).toBe(left);
  });
});

describe("hasUsableCutoffDays: in order and at least 2 days apart in every month", () => {
  it.each([[[10, 25]], [[15, 31]], [[7, 28]], [[5, 30]], [[1, 25]], [[10, 12]], [[26, 31]], [[1, 27]]] satisfies [[number, number]][])("accepts %j", (days) => {
    expect(hasUsableCutoffDays(days)).toBe(true);
  });

  it.each([
    [[10, 11]],
    // One day apart in a February of 28 days.
    [[27, 31]],
    [[25, 10]],
    [[10, 10]],
    // Both fall on February 28.
    [[28, 31]],
    // One day apart from month to month.
    [[1, 31]],
  ] satisfies [[number, number]][])("rejects %j", (days) => {
    expect(hasUsableCutoffDays(days)).toBe(false);
  });
});
