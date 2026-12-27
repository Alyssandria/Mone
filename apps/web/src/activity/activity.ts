import { formatPesos, type Money } from "@mone/core";
import type { inferOutput } from "@trpc/tanstack-react-query";
import type { useTRPC } from "../trpc";

export type ActivityPage = inferOutput<ReturnType<typeof useTRPC>["activity"]["list"]>;
export type ActivityDay = ActivityPage["days"][number];
export type ActivityEntry = ActivityDay["entries"][number];

/** Joins pages into one list, putting back together a day that was split between two. */
export function joinDays(pages: ActivityPage[]): ActivityDay[] {
  const days: ActivityDay[] = [];
  for (const day of pages.flatMap((page) => page.days)) {
    const last = days.at(-1);
    if (last?.date === day.date) {
      days[days.length - 1] = { ...day, entries: [...last.entries, ...day.entries] };
    } else {
      days.push(day);
    }
  }
  return days;
}

/** Shows an amount with its sign, e.g. "+₱500.00" or "−₱20.00". */
export function formatSigned(amount: Money): string {
  return amount > 0 ? `+${formatPesos(amount)}` : formatPesos(amount);
}
