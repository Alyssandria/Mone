import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";

export const MAX_PASSWORD_LENGTH = 200;

/** The rule for choosing a password, at setup or when changing it. */
export const newPasswordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(MAX_PASSWORD_LENGTH, `Use at most ${MAX_PASSWORD_LENGTH} characters.`);

// Argon2id (the library's default variant) with OWASP's recommended minimum cost.
const COST = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const hashPassword = (password: string) => hash(password, COST);
export const verifyPassword = (passwordHash: string, password: string) => verify(passwordHash, password);

let decoyHash: Promise<string> | undefined;

/** Takes as long as checking a real password, so response time doesn't reveal that an email is unknown. */
export async function verifyAgainstNobody(password: string): Promise<false> {
  decoyHash ??= hashPassword("nobody");
  await verifyPassword(await decoyHash, password);
  return false;
}
