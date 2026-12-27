import { describe, expect, it } from "vitest";
import { isEmoji } from "../src/index";

describe("isEmoji: exactly one emoji, however many characters it's made of", () => {
  it.each(["🍔", "🛍️", "❤️", "🇵🇭", "👩‍💻", "👍🏽", "1️⃣"])("accepts %s", (text) => {
    expect(isEmoji(text)).toBe(true);
  });

  it.each(["", " ", "a", "1", "#", "🍔🍟", "🍔 ", "food"])("rejects %j", (text) => {
    expect(isEmoji(text)).toBe(false);
  });
});
