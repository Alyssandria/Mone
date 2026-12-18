import { describe, expect, it } from "vitest";
import { setUpApi } from "./testing";

const mone = setUpApi();

describe("health.ping", () => {
  it("reports the API and database as up, with today's date in Manila", async () => {
    const phone = await mone.signedInDevice();
    // From 10:00 to 00:30 the next day in Manila, which is still Dec 16 in UTC.
    mone.advance({ minutes: 14 * 60 + 30 });

    await expect(phone.health.ping()).resolves.toEqual({ status: "ok", database: "up", today: "2026-12-17" });
  });
});
