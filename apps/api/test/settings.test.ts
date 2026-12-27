import { describe, expect, it } from "vitest";
import { setUpApi } from "./testing";

const mone = setUpApi();

const DEFAULTS = { cutoffDays: [10, 25], paydayOffsetDays: 4, sundayRule: "earlier" };

describe("the Cutoff settings", () => {
  it("start as the 10th and 25th, paid 4 days later, or the Saturday before a Sunday", async () => {
    const phone = await mone.signedInDevice();

    expect(await phone.settings.cutoffs()).toEqual(DEFAULTS);
  });

  it("can be changed, again and again, from any device", async () => {
    const phone = await mone.signedInDevice();
    const laptop = await mone.signedInDevice();

    await phone.settings.updateCutoffs({ cutoffDays: [15, 31], paydayOffsetDays: 0, sundayRule: "later" });
    expect(await laptop.settings.cutoffs()).toEqual({ cutoffDays: [15, 31], paydayOffsetDays: 0, sundayRule: "later" });

    await laptop.settings.updateCutoffs({ cutoffDays: [5, 20], paydayOffsetDays: 14, sundayRule: "earlier" });
    expect(await phone.settings.cutoffs()).toEqual({ cutoffDays: [5, 20], paydayOffsetDays: 14, sundayRule: "earlier" });
  });

  it("need Cutoff Dates at least a week apart", async () => {
    const phone = await mone.signedInDevice();

    await expect(
      phone.settings.updateCutoffs({ cutoffDays: [10, 12], paydayOffsetDays: 4, sundayRule: "earlier" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST", message: "Pick cutoff dates at least 7 days apart, counting into the next month too." });

    expect(await phone.settings.cutoffs()).toEqual(DEFAULTS);
  });

  it.each<[string, { cutoffDays?: [number, number]; paydayOffsetDays?: number }]>([
    ["a day 0", { cutoffDays: [0, 15] }],
    ["a day 32", { cutoffDays: [10, 32] }],
    ["half a day", { cutoffDays: [10.5, 25] }],
    ["a Payday before its Cutoff Date", { paydayOffsetDays: -1 }],
    ["a Payday over two weeks later", { paydayOffsetDays: 15 }],
  ])("can't have %s", async (_what, wrong) => {
    const phone = await mone.signedInDevice();

    await expect(
      phone.settings.updateCutoffs({ cutoffDays: [10, 25], paydayOffsetDays: 4, sundayRule: "earlier", ...wrong }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("are only for the signed-in owner", async () => {
    await expect(mone.device().settings.cutoffs()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
