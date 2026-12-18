import { hash, verify } from "@node-rs/argon2";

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
