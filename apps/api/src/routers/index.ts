import { createCallerFactory, router } from "../trpc/init";
import { authRouter } from "./auth";
import { healthRouter } from "./health";
import { walletsRouter } from "./wallets";

export const appRouter = router({
  auth: authRouter,
  health: healthRouter,
  wallets: walletsRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
