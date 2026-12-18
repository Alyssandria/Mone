import { createTestDatabase } from "@mone/db/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCaller } from "./routers";

describe("health.ping", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  beforeAll(async () => {
    database = await createTestDatabase();
  });
  afterAll(async () => {
    await database.close();
  });

  it("reports the API and database as up, with today's date in Manila", async () => {
    // 16:30 UTC on Dec 16 is already 00:30 on Dec 17 in Manila (UTC+8).
    const api = createCaller({ db: database.db, now: () => new Date("2026-12-16T16:30:00Z") });

    await expect(api.health.ping()).resolves.toEqual({
      status: "ok",
      database: "up",
      today: "2026-12-17",
    });
  });
});
