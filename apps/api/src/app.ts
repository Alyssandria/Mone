import { createExpressMiddleware } from "@trpc/server/adapters/express";
import express from "express";
import { rootCause } from "./errors";
import { appRouter } from "./routers";
import { createContextFactory, type ContextOptions } from "./trpc/context";

export function createApp(options: ContextOptions): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(
    "/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext: createContextFactory(options),
      onError: ({ error, path }) => {
        if (error.code === "INTERNAL_SERVER_ERROR") {
          console.error(`${path} failed: ${rootCause(error).stack}`);
        }
      },
    }),
  );
  return app;
}
