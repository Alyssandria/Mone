import { CATEGORY_COLORS, CATEGORY_KINDS, MAX_CATEGORY_NAME_LENGTH, isEmoji } from "@mone/core";
import { z } from "zod";

export const categoryId = z.object({ id: z.uuid() });

const details = z.object({
  name: z.string().trim().min(1).max(MAX_CATEGORY_NAME_LENGTH),
  emoji: z.string().trim().refine(isEmoji, "Use a single emoji."),
  color: z.enum(CATEGORY_COLORS),
});

export const createCategoryInput = details.extend({ kind: z.enum(CATEGORY_KINDS) });

// Without the kind: changing it would turn past Expenses into Income.
export const updateCategoryInput = details.extend(categoryId.shape);
