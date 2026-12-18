import { createExpressMiddleware } from "@trpc/server/adapters/express";
import express from "express";
import { appRouter } from "./routers";
import { createContextFactory, type ContextOptions } from "./trpc/context";

export function createApp(options: ContextOptions): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use("/trpc", createExpressMiddleware({ router: appRouter, createContext: createContextFactory(options) }));
  return app;
}
