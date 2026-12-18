import { authRouter } from "../auth/router";
import { healthRouter } from "./health";
import { createCallerFactory, router } from "../trpc/init";

export const appRouter = router({
  auth: authRouter,
  health: healthRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
