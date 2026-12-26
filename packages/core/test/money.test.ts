import { describe, expect, it } from "vitest";
import { addMoney, formatPesos, money, parsePesos, splitMoney, subtractMoney } from "../src/index";

const m = money;

describe("money: only whole centavos count as Money", () => {
  it.each([1234, 0, -73900])("accepts %d", (centavos) => {
    expect(money(centavos)).toBe(centavos);
  });

  it.each([12.5, NaN, Infinity, 2 ** 53])("rejects %d", (centavos) => {
    expect(() => money(centavos)).toThrow(/whole number of centavos/i);
  });
});

describe("parsePesos: what the user types becomes centavos", () => {
  it.each([
    ["1234", 123400],
    ["1,234.5", 123450],
    ["₱1,234.50", 123450],
    [" 0.05 ", 5],
  ])("reads %j as %i centavos", (input, centavos) => {
    expect(parsePesos(input)).toBe(centavos);
  });

  it.each(["", "abc", "1.234", "-50", "₱", "1,2,3.x"])("rejects %j", (input) => {
    expect(() => parsePesos(input)).toThrow(/not a valid peso amount/i);
  });
});

describe("formatPesos: centavos shown as pesos", () => {
  it.each([
    [123450, "₱1,234.50"],
    [0, "₱0.00"],
    [-73900, "−₱739.00"],
    [5, "₱0.05"],
    [100000000, "₱1,000,000.00"],
  ])("shows %i centavos as %s", (centavos, text) => {
    expect(formatPesos(m(centavos))).toBe(text);
  });
});

describe("adding and subtracting money", () => {
  it("adds exactly, with none of the 0.1 + 0.2 drift of floating-point pesos", () => {
    expect(addMoney(parsePesos("100.10"), parsePesos("0.20"))).toBe(10030);
  });

  it("adds any number of amounts", () => {
    expect(addMoney(m(100), m(250), m(5))).toBe(355);
  });

  it("adds nothing up to zero", () => {
    expect(addMoney()).toBe(0);
  });

  it("can go below zero when subtracting, as Safe to Spend can", () => {
    expect(subtractMoney(m(1266000), m(1339900))).toBe(-73900);
  });
});

describe("splitMoney: leftover centavos are handed out one by one, larger shares first", () => {
  it.each([
    [10000, 3, [3334, 3333, 3333]],
    [2, 3, [1, 1, 0]],
    [900, 3, [300, 300, 300]],
    [5, 1, [5]],
  ])("splits %i centavos into %i parts as %j", (total, parts, shares) => {
    expect(splitMoney(m(total), parts)).toEqual(shares);
  });

  it.each([0, -1, 1.5])("refuses to split into %s parts", (parts) => {
    expect(() => splitMoney(m(100), parts)).toThrow(/parts/i);
  });
});

describe("Money type safety", () => {
  it("a plain number is not accepted where Money is expected (checked by the type checker)", () => {
    // @ts-expect-error a plain number must be turned into Money first (parsePesos or a centavo amount from the database)
    expect(() => formatPesos(1234)).not.toThrow();
  });
});
