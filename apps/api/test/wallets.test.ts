import { parsePesos, type CardStyle } from "@mone/core";
import { describe, expect, it } from "vitest";
import { setUpApi } from "./testing";

const mone = setUpApi();

const CASH = { name: "Cash", openingBalance: parsePesos("1,500.25"), savings: false };
const PLAIN_CARD = { style: { type: "preset", preset: "slate" }, name: null, lastFour: null, image: null };
const NO_EXTRAS = { name: null, lastFour: null, image: null };
const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const VAULT = { name: "Rainy day", openingBalance: parsePesos("20,000"), savings: true };

describe("adding a Wallet", () => {
  it("starts it at its Opening Balance, from today's date in Manila", async () => {
    const phone = await mone.signedInDevice();
    // 10:00 on Dec 16 in Manila becomes 00:30 on Dec 17, while UTC is still on Dec 16.
    mone.advance({ minutes: 14 * 60 + 30 });

    await phone.wallets.create(CASH);

    const { wallets } = await phone.wallets.list();
    expect(wallets).toEqual([
      {
        id: expect.any(String),
        name: "Cash",
        savings: false,
        openingBalance: 150025,
        balance: 150025,
        openedOn: "2026-12-17",
        card: PLAIN_CARD,
      },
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

describe("a Wallet's card", () => {
  it.each<[string, CardStyle]>([
    ["a preset", { type: "preset", preset: "gcash" }],
    ["one color", { type: "color", color: "#7a1fa2" }],
    ["a two-color gradient", { type: "gradient", from: "#7a1fa2", to: "#ff8800" }],
  ])("can be styled with %s", async (_what, style) => {
    const phone = await mone.signedInDevice();

    await phone.wallets.create({ ...CASH, card: { ...NO_EXTRAS, style } });

    expect((await phone.wallets.list()).wallets).toMatchObject([{ card: { style } }]);
  });

  it("can have a name, last four digits and an image, and lose them again", async () => {
    const phone = await mone.signedInDevice();
    const { id } = await phone.wallets.create(CASH);
    const style: CardStyle = { type: "preset", preset: "bpi" };

    await phone.wallets.update({ ...CASH, id, card: { style, name: " Payroll ", lastFour: "0042", image: PIXEL } });
    expect((await phone.wallets.list()).wallets).toMatchObject([
      { card: { style, name: "Payroll", lastFour: "0042", image: PIXEL } },
    ]);

    await phone.wallets.update({ ...CASH, id, card: { style, name: null, lastFour: null, image: null } });
    expect((await phone.wallets.list()).wallets).toMatchObject([{ card: { style, name: null, lastFour: null, image: null } }]);
  });

  it("stays as it was when only the Wallet's other details change", async () => {
    const phone = await mone.signedInDevice();
    const card = { style: { type: "color", color: "#7a1fa2" }, name: "Payroll", lastFour: "0042", image: PIXEL } as const;
    const { id } = await phone.wallets.create({ ...CASH, card });

    await phone.wallets.update({ ...CASH, id, name: "Coin jar" });

    expect((await phone.wallets.list()).wallets).toMatchObject([{ name: "Coin jar", card }]);
  });

  it.each([
    ["a color that isn't a hex code", { style: { type: "color" as const, color: "#red" as const } }],
    ["a blank name", { name: "  " }],
    ["a name over 30 characters", { name: "x".repeat(31) }],
    ["three digits", { lastFour: "123" }],
    ["a whole card number", { lastFour: "4000123412341234" }],
    ["letters for digits", { lastFour: "12a4" }],
    ["an image from another site", { image: "https://example.com/logo.png" }],
    ["an SVG, which can carry scripts", { image: "data:image/svg+xml;base64,PHN2Zy8+" }],
    ["an image that's too big", { image: `data:image/png;base64,${"A".repeat(100_000)}` }],
  ])("can't have %s", async (_what, wrong) => {
    const phone = await mone.signedInDevice();
    const card = { ...NO_EXTRAS, style: { type: "preset" as const, preset: "cash" as const }, ...wrong };

    await expect(phone.wallets.create({ ...CASH, card })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("the order of Wallets", () => {
  async function phoneWith(...names: string[]) {
    const phone = await mone.signedInDevice();
    const ids: string[] = [];
    for (const name of names) {
      ids.push((await phone.wallets.create({ ...CASH, name })).id);
    }
    const order = async () => (await phone.wallets.list()).wallets.map((wallet) => wallet.name);
    return { phone, ids, order };
  }

  it("is the order they were added in, until the owner changes it", async () => {
    const { phone, ids, order } = await phoneWith("A", "B", "C");
    expect(await order()).toEqual(["A", "B", "C"]);

    const [a = "", b = "", c = ""] = ids;
    await phone.wallets.reorder({ ids: [c, a, b] });

    expect(await order()).toEqual(["C", "A", "B"]);
  });

  it("is kept when a Wallet is edited, and new Wallets go last", async () => {
    const { phone, ids, order } = await phoneWith("A", "B");
    const [a = "", b = ""] = ids;
    await phone.wallets.reorder({ ids: [b, a] });

    await phone.wallets.update({ ...CASH, id: b, name: "B2" });
    await phone.wallets.create({ ...CASH, name: "C" });

    expect(await order()).toEqual(["B2", "A", "C"]);
  });

  it("puts a restored Wallet last", async () => {
    const { phone, ids, order } = await phoneWith("A", "B", "C");
    const [a = "", b = "", c = ""] = ids;
    await phone.wallets.archive({ id: a });
    await phone.wallets.reorder({ ids: [c, b] });

    await phone.wallets.restore({ id: a });

    expect(await order()).toEqual(["C", "B", "A"]);
  });

  it.each<[string, (ids: string[]) => string[]]>([
    ["leaves one out", (ids) => ids.slice(1)],
    ["repeats one", ([a = "", b = ""]) => [a, b, b]],
    ["names one that doesn't exist", ([a = "", b = ""]) => [a, b, "00000000-0000-4000-8000-000000000000"]],
  ])("is refused, and nothing moves, when it %s", async (_what, wrong) => {
    const { phone, ids, order } = await phoneWith("A", "B", "C");

    await expect(phone.wallets.reorder({ ids: wrong(ids).reverse() })).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Your wallets have changed since. Refresh and try again.",
    });

    expect(await order()).toEqual(["A", "B", "C"]);
  });
});
