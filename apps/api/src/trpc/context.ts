import type { Database } from "@mone/db";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { SessionCookie } from "../services/auth/sessions";
import { browserSessionCookie } from "./browserCookie";

/** Everything a procedure may use. The clock is injected so "today" is testable. */
export type Context = {
  db: Database;
  now: () => Date;
  ip: string;
  sessionCookie: SessionCookie;
};

export type ContextOptions = {
  db: Database;
  now: () => Date;
  /** Only send the session cookie over HTTPS. Off in development, which runs on plain HTTP. */
  secureCookies: boolean;
};

/** Returns the function tRPC calls on every request to build its context. */
export function createContextFactory({ db, now, secureCookies }: ContextOptions) {
  // req.ip ignores X-Forwarded-For, which anyone can fake. Behind a proxy, set Express's "trust proxy" to match it.
  return ({ req, res }: CreateExpressContextOptions): Context => ({
    db,
    now,
    ip: req.ip ?? "unknown",
    sessionCookie: browserSessionCookie(req, res, { secure: secureCookies }),
  });
}
