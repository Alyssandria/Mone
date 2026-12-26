import { categoryId, createCategoryInput, updateCategoryInput } from "../schemas/categories";
import { archiveCategory, createCategory, listCategories, restoreCategory, updateCategory } from "../services/categories";
import { protectedProcedure, router } from "../trpc/init";

export const categoriesRouter = router({
  list: protectedProcedure.query(({ ctx }) => listCategories(ctx)),

  create: protectedProcedure.input(createCategoryInput).mutation(({ ctx, input }) => createCategory(ctx, input)),

  update: protectedProcedure.input(updateCategoryInput).mutation(({ ctx, input }) => updateCategory(ctx, input)),

  archive: protectedProcedure.input(categoryId).mutation(({ ctx, input }) => archiveCategory(ctx, input.id)),

  restore: protectedProcedure.input(categoryId).mutation(({ ctx, input }) => restoreCategory(ctx, input.id)),
});
