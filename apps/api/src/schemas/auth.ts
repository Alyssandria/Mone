import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@mone/core";
import { z } from "zod";

/** Emails are compared without capitals or stray spaces. */
const emailSchema = z.string().max(254).trim().toLowerCase();

/** A password being checked. It may predate today's rules, so only its length is limited. */
const passwordInput = z.string().max(MAX_PASSWORD_LENGTH);

/** The rule for choosing a password, at setup or when changing it. */
const newPasswordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
  .max(MAX_PASSWORD_LENGTH, `Use at most ${MAX_PASSWORD_LENGTH} characters.`);

export const loginInput = z.object({ email: emailSchema, password: passwordInput });

export const changePasswordInput = z.object({ currentPassword: passwordInput, newPassword: newPasswordSchema });

export const ownerInput = z.object({
  email: emailSchema.pipe(z.email("Enter a valid email address.")),
  password: newPasswordSchema,
});
