import { eq, schema } from "@mone/db";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { loginInput } from "../../schemas/auth";
import { countLoginAttempt, forgetLoginAttempts } from "./loginLimit";
import { verifyAgainstNobody, verifyPassword } from "./password";
import { startSession, type SessionContext } from "./sessions";

/** Signs this device in, or refuses with the same message whether the email or the password is wrong. */
export async function login(ctx: SessionContext & { ip: string }, { email, password }: z.output<typeof loginInput>) {
  const attempt = { email, ip: ctx.ip };
  await countLoginAttempt(ctx, attempt);

  const [user] = await ctx.db.select().from(schema.users).where(eq(schema.users.email, email));
  const passwordMatches = user ? await verifyPassword(user.passwordHash, password) : await verifyAgainstNobody(password);
  if (!user || !passwordMatches) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Wrong email or password." });
  }

  await forgetLoginAttempts(ctx, attempt);
  await startSession(ctx, user.id);
}
