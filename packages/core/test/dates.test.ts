import { describe, expect, it } from "vitest";
import { calendarDate } from "../src/index";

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
