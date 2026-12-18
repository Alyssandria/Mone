import type { Database } from "@mone/db";
import { createTestDatabase, type TestDatabase } from "@mone/db/testing";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { createOwner } from "../src/services/auth/owner";
import { createCaller } from "../src/routers";

export const OWNER = { email: "owner@example.com", password: "correct horse battery" };

/** A clock the test moves by hand. */
export function createClock(start = "2026-12-16T02:00:00Z") {
  let current = new Date(start).getTime();
  return {
    now: () => new Date(current),
    advance: ({ days = 0, minutes = 0 }: { days?: number; minutes?: number }) => {
      current += (days * 24 * 60 + minutes) * 60_000;
    },
  };
}

/** One browser: calls the API in-process and keeps its own session cookie, like a real device. */
export function createDevice({ db, now, ip = "203.0.113.1" }: { db: Database; now: () => Date; ip?: string }) {
  let cookie: string | undefined;
  return createCaller({
    db,
    now,
    ip,
    sessionCookie: {
      read: () => cookie,
      write: (token) => {
        cookie = token;
      },
      clear: () => {
        cookie = undefined;
      },
    },
  });
}

/** Gives every test in the file an empty Mone with an owner, undone afterwards. Call once at the top of the file. */
export function setUpApi() {
  let database: TestDatabase;
  let test: Awaited<ReturnType<TestDatabase["begin"]>>;
  let clock: ReturnType<typeof createClock>;

  beforeAll(async () => {
    database = await createTestDatabase();
  });
  afterAll(() => database.close());
  beforeEach(async () => {
    test = await database.begin();
    clock = createClock();
    await createOwner({ db: test.db, now: clock.now }, { ...OWNER, email: "Owner@Example.com" });
  });
  afterEach(() => test.rollback());

  const now = () => clock.now();
  return {
    get db() {
      return test.db;
    },
    now,
    advance: (time: { days?: number; minutes?: number }) => clock.advance(time),
    device: (ip?: string) => createDevice({ db: test.db, now, ...(ip ? { ip } : {}) }),
    signedInDevice: async () => {
      const device = createDevice({ db: test.db, now });
      await device.auth.login(OWNER);
      return device;
    },
  };
}
