import { parsePesos } from "@mone/core";
import { eq, schema } from "@mone/db";
import { describe, expect, it } from "vitest";
import { setUpApi } from "./testing";

const mone = setUpApi();

const NOWHERE = "00000000-0000-4000-8000-000000000000";
const TODAY = "2026-12-16";

/** A signed-in phone with ₱5,000 in Bank and ₱100 in GCash. */
async function phoneWithWallets() {
  const phone = await mone.signedInDevice();
  const bank = await phone.wallets.create({ name: "Bank", openingBalance: parsePesos("5,000"), savings: false });
  const gcash = await phone.wallets.create({ name: "GCash", openingBalance: parsePesos("100"), savings: false });
  const { categories } = await phone.categories.list();
  const expenseCategory = (name: string) => {
    const found = categories.find((category) => category.kind === "expense" && category.name === name);
    if (!found) {
      throw new Error(`No expense category called ${name}`);
    }
    return found;
  };
  const transfer = { walletId: bank.id, toWalletId: gcash.id, amount: parsePesos("1,000"), date: TODAY, note: null, fee: null };
  const balances = async () => {
    const { wallets, totals } = await phone.wallets.list();
    return { ...Object.fromEntries(wallets.map((wallet) => [wallet.name, wallet.balance])), total: totals.all };
  };
  return { phone, bank, gcash, expenseCategory, transfer, balances };
}

describe("a Transfer", () => {
  it("moves the amount from one Wallet to the other and leaves the total alone", async () => {
    const { phone, transfer, balances } = await phoneWithWallets();

    await phone.entries.createTransfer(transfer);

    expect(await balances()).toEqual({ Bank: 400000, GCash: 110000, total: 510000 });
  });

  it("adds up with others in both directions and with Expenses", async () => {
    const { phone, bank, gcash, expenseCategory, transfer, balances } = await phoneWithWallets();

    await phone.entries.createTransfer(transfer);
    await phone.entries.createTransfer({ ...transfer, walletId: gcash.id, toWalletId: bank.id, amount: parsePesos("300.50") });
    await phone.entries.create({
      kind: "expense",
      walletId: gcash.id,
      categoryId: expenseCategory("Food").id,
      amount: parsePesos("50"),
      date: TODAY,
      note: null,
    });

    // 5,000 − 1,000 + 300.50, and 100 + 1,000 − 300.50 − 50
    expect(await balances()).toEqual({ Bank: 430050, GCash: 74950, total: 505000 });
  });

  it("into a Savings Wallet turns spendable money into savings", async () => {
    const { phone, transfer } = await phoneWithWallets();
    const vault = await phone.wallets.create({ name: "Vault", openingBalance: parsePesos("0"), savings: true });

    await phone.entries.createTransfer({ ...transfer, toWalletId: vault.id });

    const { totals } = await phone.wallets.list();
    expect(totals).toEqual({ all: 510000, spendable: 410000, savings: 100000 });
  });

  it("needs two different Wallets", async () => {
    const { phone, bank, transfer, balances } = await phoneWithWallets();

    await expect(phone.entries.createTransfer({ ...transfer, toWalletId: bank.id })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Pick two different wallets to transfer between.",
    });

    expect(await balances()).toMatchObject({ Bank: 500000 });
  });

  it.each(["walletId", "toWalletId"] as const)("needs a %s that exists and isn't archived", async (side) => {
    const { phone, transfer } = await phoneWithWallets();
    const refusal = { code: "NOT_FOUND", message: "That wallet doesn't exist or is archived." };

    await expect(phone.entries.createTransfer({ ...transfer, [side]: NOWHERE })).rejects.toMatchObject(refusal);
    await phone.wallets.archive({ id: transfer[side] });
    await expect(phone.entries.createTransfer(transfer)).rejects.toMatchObject(refusal);
  });

  it("can't be in the future", async () => {
    const { phone, transfer } = await phoneWithWallets();

    await expect(phone.entries.createTransfer({ ...transfer, date: "2026-12-17" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "That date is in the future. Pick today or earlier.",
    });
  });

  it.each([
    ["no amount", { amount: 0 }],
    ["a fee of nothing", { fee: { amount: 0 } }],
    ["a negative fee", { fee: { amount: -100 } }],
  ])("can't have %s", async (_what, wrong) => {
    const { phone, transfer, balances } = await phoneWithWallets();

    await expect(phone.entries.createTransfer({ ...transfer, ...wrong })).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(await balances()).toMatchObject({ Bank: 500000, GCash: 10000 });
  });
});

describe("a Transfer's fee", () => {
  it("comes out of the Wallet the money left, on top of the amount", async () => {
    const { phone, transfer, balances } = await phoneWithWallets();

    await phone.entries.createTransfer({ ...transfer, fee: { amount: parsePesos("15") } });

    expect(await balances()).toEqual({ Bank: 398500, GCash: 110000, total: 508500 });
  });

  it("is a separate Expense on the same day, linked to the Transfer, in Other by default", async () => {
    const { phone, bank, expenseCategory, transfer } = await phoneWithWallets();

    const { id } = await phone.entries.createTransfer({ ...transfer, date: "2026-12-15", fee: { amount: parsePesos("15") } });

    // Read from the database, since the API can't list entries yet (#13).
    const fees = await mone.db.select().from(schema.entries).where(eq(schema.entries.transferId, id));
    expect(fees).toMatchObject([
      { kind: "expense", walletId: bank.id, categoryId: expenseCategory("Other").id, amount: 1500, date: "2026-12-15" },
    ]);
  });

  it("can go in another expense Category", async () => {
    const { phone, expenseCategory, transfer } = await phoneWithWallets();
    const categoryId = expenseCategory("Personal").id;

    const { id } = await phone.entries.createTransfer({ ...transfer, fee: { amount: parsePesos("15"), categoryId } });

    const fees = await mone.db.select().from(schema.entries).where(eq(schema.entries.transferId, id));
    expect(fees).toMatchObject([{ categoryId }]);
  });

  it("asks for a Category when Other is archived, and then nothing moves", async () => {
    const { phone, expenseCategory, transfer, balances } = await phoneWithWallets();
    await phone.categories.archive({ id: expenseCategory("Other").id });

    await expect(phone.entries.createTransfer({ ...transfer, fee: { amount: parsePesos("15") } })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Pick a category for the fee.",
    });

    expect(await balances()).toMatchObject({ Bank: 500000, GCash: 10000 });
  });

  it("needs an expense Category that exists", async () => {
    const { phone, transfer, balances } = await phoneWithWallets();

    await expect(
      phone.entries.createTransfer({ ...transfer, fee: { amount: parsePesos("15"), categoryId: NOWHERE } }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", message: "That expense category doesn't exist or is archived." });

    expect(await balances()).toMatchObject({ Bank: 500000, GCash: 10000 });
  });

  it("doesn't change the last-used Wallet for Expenses", async () => {
    const { phone, gcash, expenseCategory, transfer } = await phoneWithWallets();
    const lunch = { kind: "expense", categoryId: expenseCategory("Food").id, amount: parsePesos("50"), date: TODAY, note: null } as const;
    await phone.entries.create({ ...lunch, walletId: gcash.id });
    mone.advance({ minutes: 1 });

    await phone.entries.createTransfer({ ...transfer, fee: { amount: parsePesos("15") } });

    expect(await phone.entries.lastWallet({ kind: "expense" })).toEqual({ walletId: gcash.id });
  });
});
