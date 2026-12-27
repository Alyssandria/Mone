import { TRPCError, initTRPC } from "@trpc/server";
import { findSession } from "../services/auth/sessions";
import type { Context } from "./context";

const t = initTRPC.context<Context>().create({
  // Keeps stack traces out of responses. The API logs them instead.
  isDev: false,
  // Unexpected errors can hold queries and personal data, so the browser only learns that something failed.
  errorFormatter: ({ shape, error }) =>
    error.code === "INTERNAL_SERVER_ERROR" ? { ...shape, message: "Something went wrong in Mone. Try again." } : shape,
});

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
