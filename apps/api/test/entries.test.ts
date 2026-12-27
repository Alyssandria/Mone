import { parsePesos } from "@mone/core";
import { describe, expect, it } from "vitest";
import { setUpApi } from "./testing";

const mone = setUpApi();

const NOWHERE = "00000000-0000-4000-8000-000000000000";
const TODAY = "2026-12-16";

/** A signed-in phone with ₱1,000 in Cash and ₱5,000 in a Savings Wallet. */
async function phoneWithWallets() {
  const phone = await mone.signedInDevice();
  const cash = await phone.wallets.create({ name: "Cash", openingBalance: parsePesos("1,000"), savings: false });
  const vault = await phone.wallets.create({ name: "Vault", openingBalance: parsePesos("5,000"), savings: true });
  const { categories } = await phone.categories.list();
  const categoryId = (kind: "expense" | "income", name: string) => {
    const found = categories.find((category) => category.kind === kind && category.name === name);
    if (!found) {
      throw new Error(`No ${kind} category called ${name}`);
    }
    return found.id;
  };
  const food = categoryId("expense", "Food");
  const salary = categoryId("income", "Salary");
  const lunch = { kind: "expense", walletId: cash.id, categoryId: food, amount: parsePesos("150.25"), date: TODAY, note: null } as const;
  const pay = { kind: "income", walletId: cash.id, categoryId: salary, amount: parsePesos("20,000"), date: TODAY, note: null } as const;
  const balances = async () => {
    const { wallets, totals } = await phone.wallets.list();
    return { ...Object.fromEntries(wallets.map((wallet) => [wallet.name, wallet.balance])), total: totals.all };
  };
  return { phone, cash, vault, food, salary, lunch, pay, balances };
}

describe("a Wallet's balance", () => {
  it("goes down by an Expense, along with the totals", async () => {
    const { phone, lunch } = await phoneWithWallets();

    await phone.entries.create(lunch);

    const { wallets, totals } = await phone.wallets.list();
    expect(wallets).toMatchObject([
      { name: "Cash", openingBalance: 100000, balance: 84975 },
      { name: "Vault", balance: 500000 },
    ]);
    expect(totals).toEqual({ all: 584975, spendable: 84975, savings: 500000 });
  });

  it("goes up by Income", async () => {
    const { phone, pay, balances } = await phoneWithWallets();

    await phone.entries.create(pay);

    expect(await balances()).toEqual({ Cash: 2100000, Vault: 500000, total: 2600000 });
  });

  it("follows every entry in that Wallet and none of another's", async () => {
    const { phone, vault, lunch, pay, balances } = await phoneWithWallets();

    await phone.entries.create(lunch);
    await phone.entries.create({ ...lunch, amount: parsePesos("49.75") });
    await phone.entries.create(pay);
    await phone.entries.create({ ...lunch, walletId: vault.id, amount: parsePesos("500") });

    // 1,000 − 150.25 − 49.75 + 20,000, and 5,000 − 500
    expect(await balances()).toEqual({ Cash: 2080000, Vault: 450000, total: 2530000 });
  });

  it("can go below zero, so a logging mistake shows instead of blocking", async () => {
    const { phone, lunch, balances } = await phoneWithWallets();

    await phone.entries.create({ ...lunch, amount: parsePesos("1,200") });

    expect(await balances()).toMatchObject({ Cash: -20000 });
  });

  it("still moves with its Opening Balance", async () => {
    const { phone, cash, lunch, balances } = await phoneWithWallets();
    await phone.entries.create(lunch);

    await phone.wallets.update({ id: cash.id, name: "Cash", openingBalance: parsePesos("2,000"), savings: false });

    expect(await balances()).toMatchObject({ Cash: 184975 });
  });

  it("doesn't change when the Category of its entries is archived", async () => {
    const { phone, food, lunch, balances } = await phoneWithWallets();
    await phone.entries.create(lunch);

    await phone.categories.archive({ id: food });

    expect(await balances()).toMatchObject({ Cash: 84975 });
  });
});

describe("the date of an entry", () => {
  it("can be in the past", async () => {
    const { phone, lunch, balances } = await phoneWithWallets();

    await phone.entries.create({ ...lunch, date: "2026-12-15" });

    expect(await balances()).toMatchObject({ Cash: 84975 });
  });

  it("can be today in Manila, even while it's still yesterday in UTC", async () => {
    const { phone, lunch, balances } = await phoneWithWallets();
    // 00:30 on Dec 17 in Manila, 16:30 on Dec 16 in UTC.
    mone.advance({ minutes: 14 * 60 + 30 });

    await phone.entries.create({ ...lunch, date: "2026-12-17" });

    expect(await balances()).toMatchObject({ Cash: 84975 });
  });

  it("can't be in the future", async () => {
    const { phone, lunch, balances } = await phoneWithWallets();

    await expect(phone.entries.create({ ...lunch, date: "2026-12-17" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "That date is in the future. Pick today or earlier.",
    });

    expect(await balances()).toMatchObject({ Cash: 100000 });
  });
});

describe("an entry", () => {
  it("can have a note", async () => {
    const { phone, lunch } = await phoneWithWallets();

    await expect(phone.entries.create({ ...lunch, note: "Lunch with Ana" })).resolves.toEqual({ id: expect.any(String) });
  });

  it.each([
    ["no amount", { amount: 0 }],
    ["a negative amount", { amount: -100 }],
    ["a fraction of a centavo", { amount: 10.5 }],
    ["more than a billion pesos", { amount: 100_000_000_001 }],
    ["a day that doesn't exist", { date: "2026-02-30" }],
    ["a date written another way", { date: "12/16/2026" }],
    ["a blank note", { note: "  " }],
    ["a note over 200 characters", { note: "x".repeat(201) }],
  ])("can't have %s", async (_what, wrong) => {
    const { phone, lunch, balances } = await phoneWithWallets();

    await expect(phone.entries.create({ ...lunch, ...wrong })).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(await balances()).toMatchObject({ Cash: 100000 });
  });

  it("needs a Wallet that exists and isn't archived", async () => {
    const { phone, cash, lunch } = await phoneWithWallets();
    const refusal = { code: "NOT_FOUND", message: "That wallet doesn't exist or is archived." };

    await expect(phone.entries.create({ ...lunch, walletId: NOWHERE })).rejects.toMatchObject(refusal);
    await phone.wallets.archive({ id: cash.id });
    await expect(phone.entries.create(lunch)).rejects.toMatchObject(refusal);
  });

  it("needs a Category of its own kind that exists and isn't archived", async () => {
    const { phone, food, salary, lunch, pay } = await phoneWithWallets();

    await expect(phone.entries.create({ ...lunch, categoryId: salary })).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "That expense category doesn't exist or is archived.",
    });
    await expect(phone.entries.create({ ...pay, categoryId: food })).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "That income category doesn't exist or is archived.",
    });
    await expect(phone.entries.create({ ...lunch, categoryId: NOWHERE })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await phone.categories.archive({ id: food });
    await expect(phone.entries.create(lunch)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("the last-used Wallet", () => {
  it("is nothing before the first entry", async () => {
    const { phone } = await phoneWithWallets();

    expect(await phone.entries.lastWallet({ kind: "expense" })).toEqual({ walletId: null });
  });

  it("is the one last logged from, whatever date the entry has, and separate for Expenses and Income", async () => {
    const { phone, cash, vault, lunch, pay } = await phoneWithWallets();
    await phone.entries.create(lunch);
    mone.advance({ minutes: 1 });
    await phone.entries.create({ ...lunch, walletId: vault.id, date: "2026-12-01" });
    mone.advance({ minutes: 1 });
    await phone.entries.create(pay);

    expect(await phone.entries.lastWallet({ kind: "expense" })).toEqual({ walletId: vault.id });
    expect(await phone.entries.lastWallet({ kind: "income" })).toEqual({ walletId: cash.id });
  });

  it("skips archived Wallets", async () => {
    const { phone, cash, vault, lunch } = await phoneWithWallets();
    await phone.entries.create(lunch);
    mone.advance({ minutes: 1 });
    await phone.entries.create({ ...lunch, walletId: vault.id });

    await phone.wallets.archive({ id: vault.id });

    expect(await phone.entries.lastWallet({ kind: "expense" })).toEqual({ walletId: cash.id });
  });
});
