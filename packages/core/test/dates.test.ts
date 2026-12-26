import { describe, expect, it } from "vitest";
import { calendarDate, isCalendarDate } from "../src/index";

describe("calendarDate: the date on the calendar at a moment, which depends on where you are", () => {
  it.each([
    ["Asia/Manila", "2026-12-17"],
    ["UTC", "2026-12-16"],
    ["America/New_York", "2026-12-16"],
    ["Pacific/Auckland", "2026-12-17"],
  ])("in %s is %s", (timeZone, date) => {
    expect(calendarDate(new Date("2026-12-16T16:30:00Z"), timeZone)).toBe(date);
  });

  it("refuses a time zone that doesn't exist", () => {
    expect(() => calendarDate(new Date("2026-12-16T16:30:00Z"), "Asia/Nowhere")).toThrow(/time zone/i);
  });
});

describe("isCalendarDate: a real day written YYYY-MM-DD", () => {
  it.each(["2026-12-16", "2028-02-29", "2000-02-29"])("accepts %s", (text) => {
    expect(isCalendarDate(text)).toBe(true);
  });

  it.each(["", "2026-02-29", "2100-02-29", "2026-04-31", "2026-13-01", "2026-00-10", "2026-1-5", "12/16/2026", "2026-12-16T00:00:00Z"])(
    "rejects %j",
    (text) => {
      expect(isCalendarDate(text)).toBe(false);
    },
  );
});
