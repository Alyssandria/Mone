import { MIN_PASSWORD_LENGTH } from "@mone/core";
import { createDatabase } from "@mone/db";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { createOwner } from "./services/auth/owner";
import { loadEnv } from "./env";
import { rootCause } from "./errors";

// One-time setup: creates the only account. Run with `pnpm owner:create`.

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) {
      process.stdout.write(chunk);
    }
    done();
  },
});
const prompt = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const lines = prompt[Symbol.asyncIterator]();

async function ask(question: string, { hide = false } = {}): Promise<string> {
  prompt.setPrompt(question);
  prompt.prompt();
  hidden = hide;
  const line = await lines.next();
  hidden = false;
  if (hide) {
    process.stdout.write("\n");
  }
  if (line.done) {
    throw new Error("Cancelled.");
  }
  return line.value;
}

const { db, close } = createDatabase(loadEnv().DATABASE_URL);
try {
  const email = await ask("Email: ");
  const password = await ask(`Password (at least ${MIN_PASSWORD_LENGTH} characters, hidden): `, { hide: true });
  if ((await ask("Same password again: ", { hide: true })) !== password) {
    throw new Error("The passwords don't match.");
  }
  await createOwner({ db, now: () => new Date() }, { email, password });
  console.log("Done. You can now sign in to Mone.");
} catch (error) {
  console.error(error instanceof Error ? rootCause(error).message : error);
  process.exitCode = 1;
} finally {
  prompt.close();
  await close();
}
