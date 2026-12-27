import type { inferOutput } from "@trpc/tanstack-react-query";
import type { useTRPC } from "../trpc";

export type Entry = inferOutput<ReturnType<typeof useTRPC>["entries"]["get"]>;
export type Adjustment = Extract<Entry, { kind: "balance_adjustment" }>;

/** An entry the owner logged, rather than one Mone recorded. */
export type LoggedEntry = Exclude<Entry, Adjustment>;
