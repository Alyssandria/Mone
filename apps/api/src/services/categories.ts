import { asc, eq, max, schema, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { createCategoryInput, updateCategoryInput } from "../schemas/categories";

type WithDatabase = { db: Database };
type WithClock = WithDatabase & { now: () => Date };

function foundCategory([category]: { id: string }[]) {
  if (!category) {
    throw new TRPCError({ code: "NOT_FOUND", message: "That category doesn't exist." });
  }
  return category;
}

async function changeCategory(db: Database, id: string, changes: Partial<typeof schema.categories.$inferInsert>) {
  const { categories } = schema;
  return foundCategory(await db.update(categories).set(changes).where(eq(categories.id, id)).returning({ id: categories.id }));
}

export async function listCategories({ db }: WithDatabase) {
  const { id, kind, name, emoji, color, sortOrder, createdAt, archivedAt } = schema.categories;
  const rows = await db
    .select({ id, kind, name, emoji, color, archivedAt })
    .from(schema.categories)
    .orderBy(asc(kind), asc(sortOrder), asc(createdAt));
  const all = rows.map(({ archivedAt, ...category }) => ({ isArchived: archivedAt !== null, category }));
  return {
    categories: all.filter((row) => !row.isArchived).map((row) => row.category),
    archived: all.filter((row) => row.isArchived).map((row) => row.category),
  };
}

export async function createCategory({ db, now }: WithClock, details: z.output<typeof createCategoryInput>) {
  const { categories } = schema;
  const [last] = await db.select({ place: max(categories.sortOrder) }).from(categories).where(eq(categories.kind, details.kind));
  const created = await db
    .insert(categories)
    .values({ ...details, sortOrder: (last?.place ?? 0) + 1, createdAt: now() })
    .returning({ id: categories.id });
  return foundCategory(created);
}

export function updateCategory({ db }: WithDatabase, { id, ...changes }: z.output<typeof updateCategoryInput>) {
  return changeCategory(db, id, changes);
}

/** Hides a Category from the lists to pick from. Nothing is deleted, so its entries keep it. */
export function archiveCategory({ db, now }: WithClock, id: string) {
  return changeCategory(db, id, { archivedAt: now() });
}

export function restoreCategory({ db }: WithDatabase, id: string) {
  return changeCategory(db, id, { archivedAt: null });
}
