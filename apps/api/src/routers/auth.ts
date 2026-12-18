import { changePasswordInput, loginInput } from "../schemas/auth";
import { changePassword } from "../services/auth/changePassword";
import { login } from "../services/auth/login";
import { endAllSessions, endSession } from "../services/auth/sessions";
import { protectedProcedure, publicProcedure, router } from "../trpc/init";

export const authRouter = router({
  login: publicProcedure.input(loginInput).mutation(({ ctx, input }) => login(ctx, input)),

  logout: protectedProcedure.mutation(({ ctx }) => endSession(ctx, ctx.session.tokenHash)),

  logoutAll: protectedProcedure.mutation(({ ctx }) => endAllSessions(ctx, ctx.session.user.id)),

  changePassword: protectedProcedure.input(changePasswordInput).mutation(({ ctx, input }) => changePassword(ctx, input)),

  me: protectedProcedure.query(({ ctx }) => ({ email: ctx.session.user.email })),
});
