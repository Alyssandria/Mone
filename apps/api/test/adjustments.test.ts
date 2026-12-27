import { parsePesos } from "@mone/core";
import { describe, expect, it } from "vitest";
import { setUpApi, withWallets } from "./testing";

// Today is Wednesday, December 16, 2026, in the 10th cutoff: December 14 to 28.
const mone = setUpApi();

/** Bank holds ₱5,000 and GCash ₱100. */
const phoneWithWallets = async () => withWallets(await mone.signedInDevice());

describe("updating a Wallet's balance", () => {
  it("records the money that's missing as a Balance Adjustment dated today", async () => {
    const { phone, bank, spend, balances } = await phoneWithWallets();
    await spend("Lunch", "200", "2026-12-16");
    mone.advance({ minutes: 1 });

    await phone.wallets.updateBalance({ id: bank.id, balance: parsePesos("4,500") });

    expect(await balances()).toEqual({ Bank: 450000, GCash: 10000 });
    const { days } = await phone.activity.list({});
    expect(days).toHaveLength(1);
    expect(days[0]?.date).toBe("2026-12-16");
    expect(days[0]?.entries[0]).toMatchObject({
      kind: "balance_adjustment",
      direction: "missing",
      amount: 30000,
      wallet: { name: "Bank" },
      toWallet: null,
      category: null,
    });
  });

  it("records money that wasn't expected as extra", async () => {
    const { phone, gcash, balances } = await phoneWithWallets();

    await phone.wallets.updateBalance({ id: gcash.id, balance: parsePesos("120.50") });

    expect(await balances()).toEqual({ Bank: 500000, GCash: 12050 });
    const { days } = await phone.activity.list({});
    expect(days[0]?.entries).toMatchObject([{ kind: "balance_adjustment", direction: "extra", amount: 2050 }]);
  });

  it("records nothing when the balance already matches, so sending it twice adjusts once", async () => {
    const { phone, bank, balances } = await phoneWithWallets();

    await phone.wallets.updateBalance({ id: bank.id, balance: parsePesos("4,900") });
    await phone.wallets.updateBalance({ id: bank.id, balance: parsePesos("4,900") });

    expect(await balances()).toMatchObject({ Bank: 490000 });
    const { days } = await phone.activity.list({});
    expect(days.flatMap((day) => day.entries)).toHaveLength(1);
  });

  it("needs a Wallet that isn't archived", async () => {
    const { phone, gcash } = await phoneWithWallets();
    await phone.wallets.archive({ id: gcash.id });

    await expect(phone.wallets.updateBalance({ id: gcash.id, balance: parsePesos("50") })).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "That wallet doesn't exist or is archived.",
    });
  });
});

describe("Balance Adjustments in Activity", () => {
  it("count as money out when money was missing, but never as money in", async () => {
    const { phone, bank, gcash, spend, earn } = await phoneWithWallets();
    await earn("Pay", "1,000", "2026-12-16");
    await spend("Lunch", "200", "2026-12-16");
    await phone.wallets.updateBalance({ id: bank.id, balance: parsePesos("5,750") });
    await phone.wallets.updateBalance({ id: gcash.id, balance: parsePesos("130") });

    const { totals, days } = await phone.activity.list({});

    // In: the pay. Out: ₱200 for lunch and ₱50 missing from Bank. The extra ₱30 in GCash is neither.
    expect(totals).toEqual({ in: 100000, out: 25000 });
    expect(days.map((day) => day.net)).toEqual([75000]);
  });
});

/** Leaves Bank ₱300 short and GCash ₱20 over, each as a Balance Adjustment. */
async function phoneWithAdjustments() {
  const setup = await phoneWithWallets();
  const { phone, bank, gcash } = setup;
  await phone.wallets.updateBalance({ id: bank.id, balance: parsePesos("4,700") });
  await phone.wallets.updateBalance({ id: gcash.id, balance: parsePesos("120") });
  const adjustmentIn = async (walletId: string) => {
    const { days } = await phone.activity.list({ walletId, kind: "balance_adjustment" });
    const id = days[0]?.entries[0]?.id;
    if (!id) {
      throw new Error("That wallet has no adjustment");
    }
    return id;
  };
  return { ...setup, missing: await adjustmentIn(bank.id), extra: await adjustmentIn(gcash.id) };
}

describe("explaining a Balance Adjustment", () => {
  it("turns missing money into an Expense in the picked Category, leaving the balance alone", async () => {
    const { phone, missing, categoryId, balances } = await phoneWithAdjustments();
    const food = categoryId("expense", "Food");

    await phone.entries.convertAdjustment({ id: missing, categoryId: food });

    expect(await phone.entries.get({ id: missing })).toMatchObject({ kind: "expense", categoryId: food, amount: 30000, date: "2026-12-16" });
    expect(await balances()).toEqual({ Bank: 470000, GCash: 12000 });
    expect((await phone.activity.list({})).totals).toEqual({ in: 0, out: 30000 });
  });

  it("turns extra money into Income in the picked Category, leaving the balance alone", async () => {
    const { phone, extra, categoryId, balances } = await phoneWithAdjustments();
    const salary = categoryId("income", "Salary");

    await phone.entries.convertAdjustment({ id: extra, categoryId: salary });

    expect(await phone.entries.get({ id: extra })).toMatchObject({ kind: "income", categoryId: salary, amount: 2000 });
    expect(await balances()).toEqual({ Bank: 470000, GCash: 12000 });
    expect((await phone.activity.list({})).totals).toEqual({ in: 2000, out: 30000 });
  });

  it("needs a Category that fits: an expense one for missing money, an income one for extra", async () => {
    const { phone, missing, extra, categoryId } = await phoneWithAdjustments();

    await expect(phone.entries.convertAdjustment({ id: missing, categoryId: categoryId("income", "Salary") })).rejects.toMatchObject({
      message: "That expense category doesn't exist or is archived.",
    });
    await expect(phone.entries.convertAdjustment({ id: extra, categoryId: categoryId("expense", "Food") })).rejects.toMatchObject({
      message: "That income category doesn't exist or is archived.",
    });
  });

  it("only works on a Balance Adjustment", async () => {
    const { phone, spend, categoryId } = await phoneWithWallets();
    const { id } = await spend("Lunch", "200", "2026-12-16");

    await expect(phone.entries.convertAdjustment({ id, categoryId: categoryId("expense", "Food") })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Only a balance adjustment can be given a category this way.",
    });
  });
});

describe("a Balance Adjustment nobody has explained", () => {
  it("opens with its direction and no Category", async () => {
    const { phone, bank, missing } = await phoneWithAdjustments();

    expect(await phone.entries.get({ id: missing })).toEqual({
      id: missing,
      kind: "balance_adjustment",
      direction: "missing",
      walletId: bank.id,
      amount: 30000,
      date: "2026-12-16",
      note: null,
    });
  });

  it("can't be edited as if it were an Expense or a Transfer", async () => {
    const { phone, bank, gcash, missing, categoryId } = await phoneWithAdjustments();
    const details = { id: missing, walletId: bank.id, amount: parsePesos("1"), date: "2026-12-16", note: null };

    await expect(phone.entries.update({ ...details, kind: "expense", categoryId: categoryId("expense", "Food") })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    await expect(phone.entries.updateTransfer({ ...details, toWalletId: gcash.id, fee: null })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("can be deleted, which puts the balance back", async () => {
    const { phone, missing, balances } = await phoneWithAdjustments();

    await phone.entries.delete({ id: missing });

    expect(await balances()).toEqual({ Bank: 500000, GCash: 12000 });
  });
});
