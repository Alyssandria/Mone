import { createCallerFactory, router } from "../trpc/init";
import { authRouter } from "./auth";
import { categoriesRouter } from "./categories";
import { entriesRouter } from "./entries";
import { healthRouter } from "./health";
import { walletsRouter } from "./wallets";

export const appRouter = router({
  auth: authRouter,
  categories: categoriesRouter,
  entries: entriesRouter,
  health: healthRouter,
  wallets: walletsRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
