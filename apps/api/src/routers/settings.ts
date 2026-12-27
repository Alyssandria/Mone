import { cutoffSettingsInput } from "../schemas/settings";
import { cutoffSettings, updateCutoffSettings } from "../services/settings";
import { protectedProcedure, router } from "../trpc/init";

export const settingsRouter = router({
  cutoffs: protectedProcedure.query(({ ctx }) => cutoffSettings(ctx)),

  updateCutoffs: protectedProcedure.input(cutoffSettingsInput).mutation(({ ctx, input }) => updateCutoffSettings(ctx, input)),
});
