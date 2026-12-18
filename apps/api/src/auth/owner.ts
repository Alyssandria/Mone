import { schema, type Database } from "@mone/db";
import { z } from "zod";
import { emailSchema } from "./email";
import { hashPassword, newPasswordSchema } from "./password";

const ownerSchema = z.object({
  email: emailSchema.pipe(z.email("Enter a valid email address.")),
  password: newPasswordSchema,
});

export type Credentials = z.input<typeof ownerSchema>;

/** Creates Mone's only account. Used by the setup command; the API never exposes it. */
export async function createOwner({ db, now }: { db: Database; now: () => Date }, credentials: Credentials) {
  const parsed = ownerSchema.safeParse(credentials);
  if (!parsed.success) throw new Error(parsed.error.issues.map((issue) => issue.message).join(" "));
  const { email, password } = parsed.data;

  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (existing) throw new Error("Mone already has an owner.");
  await db.insert(schema.users).values({ email, passwordHash: await hashPassword(password), createdAt: now() });
}
