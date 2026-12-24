import { eq, schema } from "@mone/db";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { changePasswordInput } from "../../schemas/auth";
import { hashPassword, verifyPassword } from "./password";
import { endOtherSessions, type Session, type SessionContext } from "./sessions";

/** Changes the owner's password and signs out every other device. */
export async function changePassword(
  ctx: SessionContext & { session: Session },
  { currentPassword, newPassword }: z.output<typeof changePasswordInput>,
) {
  const isOwner = eq(schema.users.id, ctx.session.user.id);
  const [user] = await ctx.db.select().from(schema.users).where(isOwner);
  if (!user || !(await verifyPassword(user.passwordHash, currentPassword))) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Your current password is wrong." });
  }
  const passwordHash = await hashPassword(newPassword);
  await ctx.db.transaction(async (tx) => {
    await tx.update(schema.users).set({ passwordHash }).where(isOwner);
    await endOtherSessions({ ...ctx, db: tx }, ctx.session);
  });
}
