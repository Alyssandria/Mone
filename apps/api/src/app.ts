import { createExpressMiddleware } from "@trpc/server/adapters/express";
import express from "express";
import { appRouter } from "./router";
import type { Context } from "./trpc";

export function createApp(context: () => Context): express.Express {
  const app = express();
  app.disable("x-powered-by");
  app.use("/trpc", createExpressMiddleware({ router: appRouter, createContext: context }));
  return app;
}
