import { createCallerFactory, router } from "../trpc/init";
import { walletsRouter } from "../wallets/router";
import { authRouter } from "./auth";
import { healthRouter } from "./health";

export const appRouter = router({
  auth: authRouter,
  health: healthRouter,
  wallets: walletsRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
