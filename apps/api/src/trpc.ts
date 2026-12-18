import type { Database } from "@mone/db";
import { initTRPC } from "@trpc/server";

/** Everything a procedure may use. The clock is injected so "today" is testable. */
export type Context = {
  db: Database;
  now: () => Date;
};

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;
export const createCallerFactory = t.createCallerFactory;
