import { inArray, schema, sql, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";

const MAX_FAILURES = 5;
const WINDOW_MINUTES = 15;

type Attempt = { email: string; ip: string };

const keysOf = ({ email, ip }: Attempt) => [`email:${email}`, `ip:${ip}`];

/**
 * Counts this attempt before the password is checked, so parallel guesses can't slip past the limit.
 * The window runs from the first failure and isn't extended by blocked attempts.
 */
export async function countLoginAttempt({ db, now }: { db: Database; now: () => Date }, attempt: Attempt) {
  const { count, windowStartedAt } = schema.loginAttempts;
  const at = now();
  const windowStart = new Date(at.getTime() - WINDOW_MINUTES * 60_000).toISOString();
  const expired = sql`${windowStartedAt} <= ${windowStart}::timestamptz`;

  const counted = await db
    .insert(schema.loginAttempts)
    .values(keysOf(attempt).map((key) => ({ key, count: 1, windowStartedAt: at })))
    .onConflictDoUpdate({
      target: schema.loginAttempts.key,
      set: {
        count: sql`case when ${expired} then 1 else ${count} + 1 end`,
        windowStartedAt: sql`case when ${expired} then excluded.window_started_at else ${windowStartedAt} end`,
      },
    })
    .returning({ count });

  if (counted.some((row) => row.count > MAX_FAILURES)) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `Too many failed attempts. Try again in ${WINDOW_MINUTES} minutes.`,
    });
  }
}

export async function forgetLoginAttempts({ db }: { db: Database }, attempt: Attempt) {
  await db.delete(schema.loginAttempts).where(inArray(schema.loginAttempts.key, keysOf(attempt)));
}
