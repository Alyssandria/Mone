import { describe, expect, it } from "vitest";
import { setUpApi } from "./testing";

const mone = setUpApi();

const COFFEE = { kind: "expense", name: "Coffee", emoji: "☕", color: "orange" } as const;
const NOWHERE = "00000000-0000-4000-8000-000000000000";

type Listed = { kind: string; name: string };
const names = (categories: Listed[], kind: string) =>
  categories.filter((category) => category.kind === kind).map((category) => category.name);

describe("the preset Categories", () => {
  it("are ready from the start, with none for bills", async () => {
    const phone = await mone.signedInDevice();

    const { categories, archived } = await phone.categories.list();

    expect(names(categories, "expense")).toEqual([
      "Food",
      "Transport",
      "Shopping",
      "Health",
      "Entertainment",
      "Load & Subscriptions",
      "Personal",
      "Other",
    ]);
    expect(names(categories, "income")).toEqual(["Salary", "Freelance", "Gift", "Other"]);
    expect(archived).toEqual([]);
  });

  it("follow the same rules as the owner's own, so each can be saved again as it is", async () => {
    const phone = await mone.signedInDevice();
    const before = await phone.categories.list();

    for (const { id, name, emoji, color } of before.categories) {
      await phone.categories.update({ id, name, emoji, color });
    }

    expect(await phone.categories.list()).toEqual(before);
  });
});

describe("adding a Category", () => {
  it("puts it after the others of its kind", async () => {
    const phone = await mone.signedInDevice();

    const { id } = await phone.categories.create(COFFEE);

    const { categories } = await phone.categories.list();
    expect(categories.filter((category) => category.kind === "expense").at(-1)).toEqual({ id, ...COFFEE });
    expect(names(categories, "income")).not.toContain("Coffee");
  });

  it("keeps new ones in the order they were added", async () => {
    const phone = await mone.signedInDevice();

    await phone.categories.create(COFFEE);
    await phone.categories.create({ ...COFFEE, name: "Pets", emoji: "🐶" });

    const { categories } = await phone.categories.list();
    expect(names(categories, "expense").slice(-2)).toEqual(["Coffee", "Pets"]);
  });
});

describe("editing a Category", () => {
  it("changes its name, emoji and color, and leaves its place and the others alone", async () => {
    const phone = await mone.signedInDevice();
    const { categories: before } = await phone.categories.list();
    const [food, ...others] = before;

    await phone.categories.update({ id: food?.id ?? "", name: "Eating out", emoji: "🍜", color: "red" });

    const { categories } = await phone.categories.list();
    expect(categories).toEqual([{ id: food?.id, kind: "expense", name: "Eating out", emoji: "🍜", color: "red" }, ...others]);
  });
});

describe("archiving a Category", () => {
  it("takes it out of the list but keeps it, unchanged, among the archived ones", async () => {
    const phone = await mone.signedInDevice();
    const { id } = await phone.categories.create(COFFEE);

    await phone.categories.archive({ id });

    const { categories, archived } = await phone.categories.list();
    expect(names(categories, "expense")).not.toContain("Coffee");
    expect(archived).toEqual([{ id, ...COFFEE }]);
  });

  it("can be undone, back in the same place", async () => {
    const phone = await mone.signedInDevice();
    const before = await phone.categories.list();
    const id = before.categories[0]?.id ?? "";
    await phone.categories.archive({ id });

    await phone.categories.restore({ id });

    expect(await phone.categories.list()).toEqual(before);
  });
});

describe("a Category that doesn't exist", () => {
  it("can't be edited, archived or restored", async () => {
    const phone = await mone.signedInDevice();
    const missing = { code: "NOT_FOUND", message: "That category doesn't exist." };

    await expect(phone.categories.update({ ...COFFEE, id: NOWHERE })).rejects.toMatchObject(missing);
    await expect(phone.categories.archive({ id: NOWHERE })).rejects.toMatchObject(missing);
    await expect(phone.categories.restore({ id: NOWHERE })).rejects.toMatchObject(missing);
  });
});

describe("a Category's details", () => {
  it.each([
    ["a blank name", { name: "   " }],
    ["a name over 30 characters", { name: "x".repeat(31) }],
    ["a word for an emoji", { emoji: "coffee" }],
    ["two emoji", { emoji: "☕🍩" }],
  ])("can't have %s", async (_what, wrong) => {
    const phone = await mone.signedInDevice();

    await expect(phone.categories.create({ ...COFFEE, ...wrong })).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(names((await phone.categories.list()).categories, "expense")).toHaveLength(8);
  });

  it("lose stray spaces around the name and emoji", async () => {
    const phone = await mone.signedInDevice();

    const { id } = await phone.categories.create({ ...COFFEE, name: "  Coffee ", emoji: " ☕ " });

    expect((await phone.categories.list()).categories).toContainEqual({ id, ...COFFEE });
  });
});
