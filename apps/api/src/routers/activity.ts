import { activityInput } from "../schemas/activity";
import { listActivity } from "../services/activity";
import { protectedProcedure, router } from "../trpc/init";

export const activityRouter = router({
  list: protectedProcedure.input(activityInput).query(({ ctx, input }) => listActivity(ctx, input)),
});
