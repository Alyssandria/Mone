import { TRPCError, initTRPC } from "@trpc/server";
import { findSession } from "../services/auth/sessions";
import type { Context } from "./context";

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const createCallerFactory = t.createCallerFactory;

/** Open to anyone. Only signing in should use this. */
export const publicProcedure = t.procedure;

/** Requires a signed-in owner. The default for every procedure. */
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  const session = await findSession(ctx);
  if (!session) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in to continue." });
  }
  return next({ ctx: { session } });
});
