import { parsePesos } from "@mone/core";
import { describe, expect, it } from "vitest";
import { setUpApi } from "./testing";

const mone = setUpApi();

const CASH = { name: "Cash", openingBalance: parsePesos("1,500.25"), savings: false };
const VAULT = { name: "Rainy day", openingBalance: parsePesos("20,000"), savings: true };

describe("adding a Wallet", () => {
  it("starts it at its Opening Balance, from today's date in Manila", async () => {
    const phone = await mone.signedInDevice();
    // 10:00 on Dec 16 in Manila becomes 00:30 on Dec 17, while UTC is still on Dec 16.
    mone.advance({ minutes: 14 * 60 + 30 });

    await phone.wallets.create(CASH);

    const { wallets } = await phone.wallets.list();
    expect(wallets).toEqual([
      { id: expect.any(String), name: "Cash", savings: false, openingBalance: 150025, balance: 150025, openedOn: "2026-12-17" },
    ]);
  });
});

describe("the owner's overall position", () => {
  it("is the total of all Wallets, split into spendable money and savings", async () => {
    const phone = await mone.signedInDevice();
    await phone.wallets.create(CASH);
    await phone.wallets.create({ ...CASH, name: "Bank", openingBalance: parsePesos("10,000.50") });
    await phone.wallets.create(VAULT);

    const { totals } = await phone.wallets.list();

    expect(totals).toEqual({ all: 3150075, spendable: 1150075, savings: 2000000 });
  });
});

describe("editing a Wallet", () => {
  it("changes its details, and its balance follows the Opening Balance", async () => {
    const phone = await mone.signedInDevice();
    const { id } = await phone.wallets.create(CASH);

    await phone.wallets.update({ id, name: "Coin jar", openingBalance: parsePesos("2,000"), savings: true });

    const { wallets, totals } = await phone.wallets.list();
    expect(wallets).toMatchObject([{ id, name: "Coin jar", savings: true, openingBalance: 200000, balance: 200000 }]);
    expect(totals).toEqual({ all: 200000, spendable: 0, savings: 200000 });
  });

  it("leaves other Wallets alone", async () => {
    const phone = await mone.signedInDevice();
    const { id } = await phone.wallets.create(CASH);
    await phone.wallets.create(VAULT);

    await phone.wallets.update({ ...CASH, id, name: "Coin jar" });

    const { wallets } = await phone.wallets.list();
    expect(wallets.map((wallet) => wallet.name).sort()).toEqual(["Coin jar", "Rainy day"]);
  });

  it("is refused when the Wallet doesn't exist", async () => {
    const phone = await mone.signedInDevice();

    await expect(
      phone.wallets.update({ ...CASH, id: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", message: "That wallet doesn't exist." });
  });
});

describe("archiving a Wallet", () => {
  it("takes it out of the list and totals but keeps it, unchanged, among the archived ones", async () => {
    const phone = await mone.signedInDevice();
    const { id } = await phone.wallets.create(CASH);
    await phone.wallets.create(VAULT);

    await phone.wallets.archive({ id });

    const { wallets, archived, totals } = await phone.wallets.list();
    expect(wallets.map((wallet) => wallet.name)).toEqual(["Rainy day"]);
    expect(archived).toMatchObject([{ id, name: "Cash", openingBalance: 150025, balance: 150025 }]);
    expect(totals).toEqual({ all: 2000000, spendable: 0, savings: 2000000 });
  });

  it("can be undone", async () => {
    const phone = await mone.signedInDevice();
    const { id } = await phone.wallets.create(CASH);
    await phone.wallets.archive({ id });

    await phone.wallets.restore({ id });

    const { wallets, archived, totals } = await phone.wallets.list();
    expect(wallets).toMatchObject([{ id, name: "Cash", balance: 150025 }]);
    expect(archived).toEqual([]);
    expect(totals.all).toBe(150025);
  });
});

describe("a Wallet's details", () => {
  it.each([
    ["a blank name", { name: "   " }],
    ["a name over 50 characters", { name: "x".repeat(51) }],
    ["a negative Opening Balance", { openingBalance: -1 }],
    ["a fraction of a centavo", { openingBalance: 10.5 }],
  ])("can't have %s", async (_what, wrong) => {
    const phone = await mone.signedInDevice();

    await expect(phone.wallets.create({ ...CASH, ...wrong })).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect((await phone.wallets.list()).wallets).toEqual([]);
  });

  it("lose stray spaces around the name", async () => {
    const phone = await mone.signedInDevice();

    await phone.wallets.create({ ...CASH, name: "  Cash " });

    expect((await phone.wallets.list()).wallets).toMatchObject([{ name: "Cash" }]);
  });
});
