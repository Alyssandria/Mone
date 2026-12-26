import { and, eq, gt, ne, schema, type Database } from "@mone/db";
import { createHash, randomBytes } from "node:crypto";

const SESSION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Where a device keeps its session token: an httpOnly cookie in the app, a variable in tests. */
export type SessionCookie = {
  read: () => string | undefined;
  write: (token: string, expiresAt: Date) => void;
  clear: () => void;
};

export type SessionContext = { db: Database; now: () => Date; sessionCookie: SessionCookie };

/** A signed-in device and its owner. */
export type Session = { tokenHash: string; user: { id: string; email: string } };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const expiryFrom = (at: Date) => new Date(at.getTime() + SESSION_DAYS * DAY_MS);

export async function startSession({ db, now, sessionCookie }: SessionContext, userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = expiryFrom(now());
  await db.insert(schema.sessions).values({ tokenHash: hashToken(token), userId, expiresAt, lastUsedAt: now() });
  sessionCookie.write(token, expiresAt);
}

/** The signed-in device making this request, if any. Using a session renews it, at most once a day. */
export async function findSession({ db, now, sessionCookie }: SessionContext): Promise<Session | undefined> {
  const token = sessionCookie.read();
  if (!token) {
    return undefined;
  }
  const { sessions, users } = schema;
  const at = now();
  const [session] = await db
    .select({ tokenHash: sessions.tokenHash, lastUsedAt: sessions.lastUsedAt, user: { id: users.id, email: users.email } })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, at)));
  if (!session) {
    return undefined;
  }

  if (at.getTime() - session.lastUsedAt.getTime() >= DAY_MS) {
    const expiresAt = expiryFrom(at);
    await db.update(sessions).set({ expiresAt, lastUsedAt: at }).where(eq(sessions.tokenHash, session.tokenHash));
    sessionCookie.write(token, expiresAt);
  }
  return { tokenHash: session.tokenHash, user: session.user };
}

export async function endSession({ db, sessionCookie }: SessionContext, tokenHash: string) {
  await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, tokenHash));
  sessionCookie.clear();
}

export async function endAllSessions({ db, sessionCookie }: SessionContext, userId: string) {
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, userId));
  sessionCookie.clear();
}

export async function endOtherSessions({ db }: SessionContext, { tokenHash, user }: Session) {
  const { sessions } = schema;
  await db.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.tokenHash, tokenHash)));
}
