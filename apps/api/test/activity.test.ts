import { describe, expect, it } from "vitest";
import { setUpApi, withWallets } from "./testing";

// Today is Wednesday, December 16, 2026, in the 10th cutoff: December 14 to 28.
const mone = setUpApi();

const phoneWithWallets = async () => withWallets(await mone.signedInDevice());

type Activity = Awaited<ReturnType<Awaited<ReturnType<typeof phoneWithWallets>>["phone"]["activity"]["list"]>>;

/** The days of a list, each entry shown by its note. */
const notesByDay = ({ days }: Activity) => days.map(({ date, entries }) => [date, ...entries.map((entry) => entry.note)]);

describe("Activity", () => {
  it("groups entries by day, newest first, with each day's net under the Cutoff's money in and out", async () => {
    const { phone, spend, earn } = await phoneWithWallets();
    await spend("Groceries", "200", "2026-12-15");
    await earn("Pay", "20,000", "2026-12-15");
    await spend("Lunch", "150.25", "2026-12-16");
    mone.advance({ minutes: 1 });
    await spend("Snack", "49.75", "2026-12-16");

    const activity = await phone.activity.list({});

    expect(notesByDay(activity)).toEqual([
      ["2026-12-16", "Snack", "Lunch"],
      ["2026-12-15", expect.any(String), expect.any(String)],
    ]);
    expect(activity.days.map((day) => day.net)).toEqual([-20000, 1980000]);
    expect(activity.totals).toEqual({ in: 2000000, out: 40000 });
    expect(activity.days[0]?.entries[0]).toMatchObject({
      kind: "expense",
      amount: 4975,
      wallet: { name: "Bank" },
      toWallet: null,
      category: { name: "Food", emoji: "🍔" },
    });
  });

  it("shows a Transfer with both Wallets and counts it as neither in nor out, unlike its fee", async () => {
    const { phone, transfer } = await phoneWithWallets();
    const { id } = await transfer("Cash in", "1,000", "2026-12-16", "15");

    const { days, totals } = await phone.activity.list({});

    expect(totals).toEqual({ in: 0, out: 1500 });
    expect(days).toMatchObject([{ date: "2026-12-16", net: -1500 }]);
    const entries = days[0]?.entries ?? [];
    expect(entries.find((entry) => entry.id === id)).toMatchObject({
      kind: "transfer",
      wallet: { name: "Bank" },
      toWallet: { name: "GCash" },
      category: null,
      transferId: null,
    });
    expect(entries.find((entry) => entry.id !== id)).toMatchObject({ kind: "expense", category: { name: "Other" }, transferId: id });
  });

  it("covers the current Cutoff from its Payday to its last day, and any earlier one on request", async () => {
    const { phone, spend } = await phoneWithWallets();
    mone.advance({ days: 14 });
    await spend("Day before Payday", "1", "2026-12-13");
    await spend("Payday", "10", "2026-12-14");
    await spend("Last day", "100", "2026-12-28");
    await spend("Next Payday", "1,000", "2026-12-29");

    const current = await phone.activity.list({});
    const earlier = await phone.activity.list({ on: "2026-12-28" });

    expect(current.cutoff).toMatchObject({ name: "25th cutoff", start: "2026-12-29", end: "2027-01-13" });
    expect(notesByDay(current)).toEqual([["2026-12-29", "Next Payday"]]);
    expect(earlier.cutoff).toMatchObject({ name: "10th cutoff", start: "2026-12-14", end: "2026-12-28" });
    expect(notesByDay(earlier)).toEqual([["2026-12-28", "Last day"], ["2026-12-14", "Payday"]]);
    expect(earlier.totals).toEqual({ in: 0, out: 11000 });
  });

  it("follows the Cutoff settings", async () => {
    const { phone } = await phoneWithWallets();
    await phone.settings.updateCutoffs({ cutoffDays: [15, 31], paydayOffsetDays: 0, sundayRule: "earlier" });

    expect((await phone.activity.list({})).cutoff).toMatchObject({ name: "15th cutoff", start: "2026-12-15", end: "2026-12-30" });
  });

  it("can show one Wallet, with Transfers in and out of it, while the Cutoff's totals stay whole", async () => {
    const { phone, bank, gcash, spend, transfer } = await phoneWithWallets();
    await spend("From Bank", "100", "2026-12-15");
    await spend("From GCash", "30", "2026-12-15", gcash.id);
    await transfer("Cash in", "1,000", "2026-12-14");

    const forGcash = await phone.activity.list({ walletId: gcash.id });
    const forBank = await phone.activity.list({ walletId: bank.id });

    expect(notesByDay(forGcash)).toEqual([["2026-12-15", "From GCash"], ["2026-12-14", "Cash in"]]);
    expect(forGcash.days.map((day) => day.net)).toEqual([-3000, 0]);
    expect(forGcash.totals).toEqual({ in: 0, out: 13000 });
    expect(notesByDay(forBank)).toEqual([["2026-12-15", "From Bank"], ["2026-12-14", "Cash in"]]);
  });

  it("can show one kind", async () => {
    const { phone, spend, earn, transfer } = await phoneWithWallets();
    await spend("Lunch", "100", "2026-12-16");
    await earn("Pay", "500", "2026-12-15");
    await transfer("Cash in", "1,000", "2026-12-14");

    expect(notesByDay(await phone.activity.list({ kind: "expense" }))).toEqual([["2026-12-16", "Lunch"]]);
    expect(notesByDay(await phone.activity.list({ kind: "income" }))).toEqual([["2026-12-15", "Pay"]]);
    expect(notesByDay(await phone.activity.list({ kind: "transfer" }))).toEqual([["2026-12-14", "Cash in"]]);
  });

  it("can be searched by part of a note or Category, in any case and in combination with filters", async () => {
    const { phone, gcash, spend, log } = await phoneWithWallets();
    const ride = log("expense", "Transport");
    await spend("Lunch with Ana", "100", "2026-12-16");
    await ride("Grab home", "200", "2026-12-15");
    await ride("Food delivery fee", "50", "2026-12-14", gcash.id);

    expect(notesByDay(await phone.activity.list({ search: "ana" }))).toEqual([["2026-12-16", "Lunch with Ana"]]);
    expect(notesByDay(await phone.activity.list({ search: "transp" }))).toEqual([
      ["2026-12-15", "Grab home"],
      ["2026-12-14", "Food delivery fee"],
    ]);
    // Once by its Category, once by its note.
    const food = await phone.activity.list({ search: "FOOD" });
    expect(notesByDay(food)).toEqual([["2026-12-16", "Lunch with Ana"], ["2026-12-14", "Food delivery fee"]]);
    expect(food.days.map((day) => day.net)).toEqual([-10000, -5000]);
    expect(notesByDay(await phone.activity.list({ search: "food", walletId: gcash.id }))).toEqual([["2026-12-14", "Food delivery fee"]]);
  });

  it("searches for symbols as typed", async () => {
    const { phone, spend } = await phoneWithWallets();
    await spend("Shoes 50% off", "100", "2026-12-16");
    await spend("50 pesos load", "50", "2026-12-15");

    expect(notesByDay(await phone.activity.list({ search: "50%" }))).toEqual([["2026-12-16", "Shoes 50% off"]]);
  });

  it("loads in pages that miss and repeat nothing, with whole-day nets even when a day is split", async () => {
    const { phone, spend } = await phoneWithWallets();
    // The first three are logged at the same moment, so their order is only settled by a tiebreaker.
    const ids = [
      await spend("A", "1", "2026-12-16"),
      await spend("B", "2", "2026-12-16"),
      await spend("C", "4", "2026-12-16"),
      await spend("D", "8", "2026-12-15"),
      await spend("E", "16", "2026-12-14"),
    ].map((entry) => entry.id);

    const first = await phone.activity.list({ limit: 2 });
    const second = await phone.activity.list({ limit: 2, cursor: first.nextCursor });
    const third = await phone.activity.list({ limit: 2, cursor: second.nextCursor });

    const pages = [first, second, third].map(({ days }) => days.map(({ date, net, entries }) => [date, net, entries.length]));
    expect(pages).toEqual([
      [["2026-12-16", -700, 2]],
      [["2026-12-16", -700, 1], ["2026-12-15", -800, 1]],
      [["2026-12-14", -1600, 1]],
    ]);
    const loaded = [first, second, third].flatMap(({ days }) => days.flatMap((day) => day.entries.map((entry) => entry.id)));
    expect(new Set(loaded)).toEqual(new Set(ids));
    expect(third.nextCursor).toBeNull();
  });
});
