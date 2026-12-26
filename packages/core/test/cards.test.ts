import { describe, expect, it } from "vitest";
import { CARD_PRESET_KEYS, cardColors, cardInk, type CardStyle } from "../src/index";

describe("cardColors: the two ends of a card's background", () => {
  it.each<[string, CardStyle, [string, string]]>([
    ["a single color is the same at both ends", { type: "color", color: "#123456" }, ["#123456", "#123456"]],
    ["a gradient goes from one color to the other", { type: "gradient", from: "#112233", to: "#445566" }, ["#112233", "#445566"]],
  ])("%s", (_what, style, colors) => {
    expect(cardColors(style)).toEqual(colors);
  });
});

describe("cardInk: text that stays readable on the card", () => {
  it.each<[string, CardStyle, "light" | "dark"]>([
    ["black", { type: "color", color: "#000000" }, "light"],
    ["navy", { type: "color", color: "#000080" }, "light"],
    ["white", { type: "color", color: "#ffffff" }, "dark"],
    ["yellow", { type: "color", color: "#ffff00" }, "dark"],
    ["capital letters", { type: "color", color: "#FFFF00" }, "dark"],
    ["a gradient between two dark colors", { type: "gradient", from: "#000000", to: "#000080" }, "light"],
    ["a gradient between two pale colors", { type: "gradient", from: "#ffffff", to: "#ffff00" }, "dark"],
    // White text would vanish on the white end; dark text is still faintly readable on mid gray.
    ["a gradient from gray to white", { type: "gradient", from: "#666666", to: "#ffffff" }, "dark"],
  ])("on %s", (_what, style, ink) => {
    expect(cardInk(style)).toBe(ink);
  });

  it("is light on every preset except sand", () => {
    const dark = CARD_PRESET_KEYS.filter((preset) => cardInk({ type: "preset", preset }) === "dark");
    expect(dark).toEqual(["sand"]);
  });
});
