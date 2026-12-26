import type { inferOutput } from "@trpc/tanstack-react-query";
import type { useTRPC } from "../trpc";

export type Category = inferOutput<ReturnType<typeof useTRPC>["categories"]["list"]>["categories"][number];
