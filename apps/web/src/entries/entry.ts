import type { inferOutput } from "@trpc/tanstack-react-query";
import type { useTRPC } from "../trpc";

export type Entry = inferOutput<ReturnType<typeof useTRPC>["entries"]["get"]>;
