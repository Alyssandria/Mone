import { eq, schema } from "@mone/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../trpc/init";
import { emailSchema } from "./email";
import { countLoginAttempt, forgetLoginAttempts } from "./loginLimit";
import { MAX_PASSWORD_LENGTH, hashPassword, newPasswordSchema, verifyAgainstNobody, verifyPassword } from "./password";
import { endAllSessions, endOtherSessions, endSession, startSession } from "./sessions";

/** Long enough for any passphrase, short enough that hashing it can't be used to tie up the server. */
const passwordInput = z.string().max(MAX_PASSWORD_LENGTH);

export const authRouter = router({
  login: publicProcedure.input(z.object({ email: emailSchema, password: passwordInput })).mutation(async ({ ctx, input }) => {
    const attempt = { email: input.email, ip: ctx.ip };
    await countLoginAttempt(ctx, attempt);

    const [user] = await ctx.db.select().from(schema.users).where(eq(schema.users.email, input.email));
    const passwordMatches = user
      ? await verifyPassword(user.passwordHash, input.password)
      : await verifyAgainstNobody(input.password);
    if (!user || !passwordMatches) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "Wrong email or password." });
    }

    await forgetLoginAttempts(ctx, attempt);
    await startSession(ctx, user.id);
  }),

  logout: protectedProcedure.mutation(({ ctx }) => endSession(ctx, ctx.session.tokenHash)),

  logoutAll: protectedProcedure.mutation(({ ctx }) => endAllSessions(ctx, ctx.session.user.id)),

  changePassword: protectedProcedure
    .input(z.object({ currentPassword: passwordInput, newPassword: newPasswordSchema }))
    .mutation(async ({ ctx, input }) => {
      const isOwner = eq(schema.users.id, ctx.session.user.id);
      const [user] = await ctx.db.select().from(schema.users).where(isOwner);
      if (!user || !(await verifyPassword(user.passwordHash, input.currentPassword))) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Your current password is wrong." });
      }
      const passwordHash = await hashPassword(input.newPassword);
      await ctx.db.transaction(async (tx) => {
        await tx.update(schema.users).set({ passwordHash }).where(isOwner);
        await endOtherSessions({ ...ctx, db: tx }, ctx.session);
      });
    }),

  me: protectedProcedure.query(({ ctx }) => ({ email: ctx.session.user.email })),
});
