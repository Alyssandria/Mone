import { money } from "@mone/core";
import { describe, expect, it } from "vitest";
import { setUpApi, withWallets } from "./testing";

const mone = setUpApi();

const NOWHERE = "00000000-0000-4000-8000-000000000000";
const UNKNOWN = { code: "NOT_FOUND", message: "That entry doesn't exist. It may have been deleted." };
const IS_FEE = { code: "BAD_REQUEST", message: "That's a transfer's fee. Change it from its transfer." };

/** A signed-in phone with Wallets, and ways to see all of Activity and find a Transfer's fee. */
async function phoneWithWallets() {
  const wallets = await withWallets(await mone.signedInDevice());
  const logged = async () => (await wallets.phone.activity.list({})).days.flatMap((day) => day.entries);
  const feeOf = async (transferId: string) => {
    const fee = (await logged()).find((entry) => entry.transferId === transferId);
    if (!fee) {
      throw new Error("That transfer has no fee.");
    }
    return fee;
  };
  return { ...wallets, logged, feeOf };
}

describe("deleting an entry", () => {
  it("takes it out of Activity and its Wallet's balance", async () => {
    const { phone, spend, balances, logged } = await phoneWithWallets();
    const { id } = await spend("Twice by mistake", "100", "2026-12-16");
    await spend("Lunch", "150", "2026-12-16");

    await phone.entries.delete({ id });

    expect((await logged()).map((entry) => entry.note)).toEqual(["Lunch"]);
    expect(await balances()).toEqual({ Bank: 485000, GCash: 10000 });
  });

  it("refuses one that doesn't exist", async () => {
    const { phone } = await phoneWithWallets();

    await expect(phone.entries.delete({ id: NOWHERE })).rejects.toMatchObject(UNKNOWN);
  });

  it("deletes a Transfer along with its fee", async () => {
    const { phone, transfer, balances, logged } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16", "15");

    await phone.entries.delete({ id });

    expect(await logged()).toEqual([]);
    expect(await balances()).toEqual({ Bank: 500000, GCash: 10000 });
  });

  it("refuses a Transfer's fee, which is changed from its Transfer", async () => {
    const { phone, transfer, feeOf, balances } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16", "15");

    await expect(phone.entries.delete({ id: (await feeOf(id)).id })).rejects.toMatchObject(IS_FEE);

    expect(await balances()).toEqual({ Bank: 398500, GCash: 110000 });
  });
});

describe("correcting an Expense or Income", () => {
  it("replaces its details, and balances and Activity follow", async () => {
    const { phone, gcash, categoryId, spend, balances, logged } = await phoneWithWallets();
    const { id } = await spend("Lnch", "100", "2026-12-16");

    const transport = categoryId("expense", "Transport");
    await phone.entries.update({ id, kind: "expense", walletId: gcash.id, categoryId: transport, amount: money(2500), date: "2026-12-15", note: "Bus" });

    expect(await logged()).toMatchObject([
      { id, kind: "expense", wallet: { name: "GCash" }, category: { name: "Transport" }, amount: 2500, date: "2026-12-15", note: "Bus" },
    ]);
    expect(await balances()).toEqual({ Bank: 500000, GCash: 7500 });
  });

  it("can turn an Expense into Income, with an income Category", async () => {
    const { phone, bank, categoryId, spend, balances } = await phoneWithWallets();
    const { id } = await spend("Refund", "100", "2026-12-16");
    const refund = { id, kind: "income", walletId: bank.id, amount: money(10000), date: "2026-12-16", note: "Refund" } as const;

    await expect(phone.entries.update({ ...refund, categoryId: categoryId("expense", "Food") })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await phone.entries.update({ ...refund, categoryId: categoryId("income", "Other") });

    expect(await balances()).toMatchObject({ Bank: 510000 });
  });

  it("can keep a Wallet and Category that were archived since, but not move to one", async () => {
    const { phone, bank, gcash, categoryId, spend, logged } = await phoneWithWallets();
    const { id } = await spend("Lnch", "100", "2026-12-16");
    const { id: other } = await spend("Bus", "20", "2026-12-15", gcash.id);
    const food = categoryId("expense", "Food");
    await phone.wallets.archive({ id: bank.id });
    await phone.categories.archive({ id: food });
    const lunch = { id, kind: "expense", walletId: bank.id, categoryId: food, amount: money(10000), date: "2026-12-16", note: "Lunch" } as const;

    await phone.entries.update(lunch);
    await expect(phone.entries.update({ ...lunch, id: other })).rejects.toMatchObject({
      message: "That wallet doesn't exist or is archived.",
    });

    expect((await logged()).map((entry) => entry.note)).toEqual(["Lunch", "Bus"]);
  });

  it("refuses a future date, an unknown entry, a Transfer and a Transfer's fee", async () => {
    const { phone, bank, categoryId, spend, transfer, feeOf } = await phoneWithWallets();
    const { id } = await spend("Lunch", "100", "2026-12-16");
    const { id: transferId } = await transfer("Cash in", "1,000", "2026-12-16", "15");
    const food = categoryId("expense", "Food");
    const lunch = { id, kind: "expense", walletId: bank.id, categoryId: food, amount: money(10000), date: "2026-12-16", note: null } as const;

    await expect(phone.entries.update({ ...lunch, date: "2026-12-17" })).rejects.toMatchObject({
      message: "That date is in the future. Pick today or earlier.",
    });
    await expect(phone.entries.update({ ...lunch, id: NOWHERE })).rejects.toMatchObject(UNKNOWN);
    await expect(phone.entries.update({ ...lunch, id: transferId })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "That entry is a transfer, which can't become an expense or income.",
    });
    await expect(phone.entries.update({ ...lunch, id: (await feeOf(transferId)).id })).rejects.toMatchObject(IS_FEE);
  });
});

describe("correcting a Transfer", () => {
  it("replaces its details, and its fee keeps the same Wallet and date", async () => {
    const { phone, bank, gcash, transfer, feeOf, balances, logged } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16", "15");

    // It really went the other way, a day earlier, for ₱50 and a fee of ₱10.
    await phone.entries.updateTransfer({
      id, walletId: gcash.id, toWalletId: bank.id, amount: money(5000), date: "2026-12-15", note: "Cash out", fee: { amount: money(1000) },
    });

    expect(await balances()).toEqual({ Bank: 505000, GCash: 4000 });
    expect(await logged()).toHaveLength(2);
    expect(await feeOf(id)).toMatchObject({ wallet: { name: "GCash" }, amount: 1000, date: "2026-12-15" });
  });

  it("can add a fee, recategorize it and take it away", async () => {
    const { phone, bank, gcash, categoryId, transfer, feeOf, balances, logged } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16");
    const cashIn = { id, walletId: bank.id, toWalletId: gcash.id, amount: money(100000), date: "2026-12-16", note: null };

    await phone.entries.updateTransfer({ ...cashIn, fee: { amount: money(1500) } });
    expect(await feeOf(id)).toMatchObject({ amount: 1500, category: { name: "Other" } });

    await phone.entries.updateTransfer({ ...cashIn, fee: { amount: money(1500), categoryId: categoryId("expense", "Personal") } });
    expect(await feeOf(id)).toMatchObject({ amount: 1500, category: { name: "Personal" } });

    await phone.entries.updateTransfer({ ...cashIn, fee: null });
    expect(await logged()).toHaveLength(1);
    expect(await balances()).toEqual({ Bank: 400000, GCash: 110000 });
  });

  it("keeps the fee's Category when none is given, even one archived since", async () => {
    const { phone, bank, gcash, categoryId, transfer, feeOf } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16", "15");
    await phone.categories.archive({ id: categoryId("expense", "Other") });

    await phone.entries.updateTransfer({
      id, walletId: bank.id, toWalletId: gcash.id, amount: money(100000), date: "2026-12-16", note: null, fee: { amount: money(2000) },
    });

    expect(await feeOf(id)).toMatchObject({ amount: 2000, category: { name: "Other" } });
  });

  it("refuses the same Wallet twice, a future date, and an entry that isn't a Transfer", async () => {
    const { phone, bank, gcash, spend, transfer, balances } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16");
    const { id: lunch } = await spend("Lunch", "100", "2026-12-16");
    const cashIn = { id, walletId: bank.id, toWalletId: gcash.id, amount: money(100000), date: "2026-12-16", note: null, fee: null };

    await expect(phone.entries.updateTransfer({ ...cashIn, toWalletId: bank.id })).rejects.toMatchObject({
      message: "Pick two different wallets to transfer between.",
    });
    await expect(phone.entries.updateTransfer({ ...cashIn, date: "2026-12-17" })).rejects.toMatchObject({
      message: "That date is in the future. Pick today or earlier.",
    });
    await expect(phone.entries.updateTransfer({ ...cashIn, id: lunch })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "That entry is an expense or income, which can't become a transfer.",
    });

    expect(await balances()).toEqual({ Bank: 390000, GCash: 110000 });
  });
});

describe("opening an entry to correct it", () => {
  it("gives an Expense's details", async () => {
    const { phone, bank, categoryId, spend } = await phoneWithWallets();
    const { id } = await spend("Lunch", "100", "2026-12-16");

    expect(await phone.entries.get({ id })).toEqual({
      id, kind: "expense", walletId: bank.id, categoryId: categoryId("expense", "Food"), amount: 10000, date: "2026-12-16", note: "Lunch",
    });
  });

  it("gives a Transfer with its fee, also when opened from the fee", async () => {
    const { phone, bank, gcash, categoryId, transfer, feeOf } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16", "15");
    const cashIn = {
      id, kind: "transfer", walletId: bank.id, toWalletId: gcash.id, amount: 100000, date: "2026-12-16", note: "Cash in",
      fee: { amount: 1500, categoryId: categoryId("expense", "Other") },
    };

    expect(await phone.entries.get({ id })).toEqual(cashIn);
    expect(await phone.entries.get({ id: (await feeOf(id)).id })).toEqual(cashIn);
  });

  it("gives a Transfer without a fee, and refuses an unknown entry", async () => {
    const { phone, transfer } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16");

    expect(await phone.entries.get({ id })).toMatchObject({ kind: "transfer", fee: null });
    await expect(phone.entries.get({ id: NOWHERE })).rejects.toMatchObject(UNKNOWN);
  });
});
