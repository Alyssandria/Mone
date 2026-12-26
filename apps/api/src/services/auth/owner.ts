import { schema, type Database } from "@mone/db";
import type { z } from "zod";
import { ownerInput } from "../../schemas/auth";
import { hashPassword } from "./password";

export type Credentials = z.input<typeof ownerInput>;

/** Creates Mone's only account. Used by the setup command; the API never exposes it. */
export async function createOwner({ db, now }: { db: Database; now: () => Date }, credentials: Credentials) {
  const parsed = ownerInput.safeParse(credentials);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((issue) => issue.message).join(" "));
  }
  const { email, password } = parsed.data;

  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (existing) {
    throw new Error("Mone already has an owner.");
  }
  await db.insert(schema.users).values({ email, passwordHash: await hashPassword(password), createdAt: now() });
}
