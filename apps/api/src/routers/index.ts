import { createCallerFactory, router } from "../trpc/init";
import { authRouter } from "./auth";
import { healthRouter } from "./health";

export const appRouter = router({
  auth: authRouter,
  health: healthRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
