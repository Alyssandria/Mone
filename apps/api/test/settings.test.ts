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

    await laptop.settings.updateCutoffs({ cutoffDays: [5, 30], paydayOffsetDays: 31, sundayRule: "earlier" });
    expect(await phone.settings.cutoffs()).toEqual({ cutoffDays: [5, 30], paydayOffsetDays: 31, sundayRule: "earlier" });
  });

  it.each<[string, [number, number]]>([
    ["too close together", [10, 11]],
    ["out of order", [25, 10]],
  ])("can't have Cutoff Dates %s", async (_what, cutoffDays) => {
    const phone = await mone.signedInDevice();

    await expect(
      phone.settings.updateCutoffs({ cutoffDays, paydayOffsetDays: 4, sundayRule: "earlier" }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Pick the earlier cutoff date first, with the two at least 2 days apart, even in February and into the next month.",
    });

    expect(await phone.settings.cutoffs()).toEqual(DEFAULTS);
  });

  it.each<[string, { cutoffDays?: [number, number]; paydayOffsetDays?: number }]>([
    ["a day 0", { cutoffDays: [0, 15] }],
    ["a day 32", { cutoffDays: [10, 32] }],
    ["half a day", { cutoffDays: [10.5, 25] }],
    ["a Payday before its Cutoff Date", { paydayOffsetDays: -1 }],
    ["a Payday over a month later", { paydayOffsetDays: 32 }],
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
