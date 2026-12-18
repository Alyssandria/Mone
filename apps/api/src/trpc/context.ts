import type { Database } from "@mone/db";

/** Everything a procedure may use. The clock is injected so "today" is testable. */
export type Context = {
  db: Database;
  now: () => Date;
};

export type ContextOptions = {
  db: Database;
  now: () => Date;
};

/** Returns the function tRPC calls on every request to build its context. */
export function createContextFactory({ db, now }: ContextOptions) {
  return (): Context => ({ db, now });
}
