import { defineConfig } from "drizzle-kit";
import { existsSync } from "node:fs";

// Migrations use the API's connection string, so it's only written down once.
const apiEnv = "../../apps/api/.env";
if (existsSync(apiEnv)) {
  process.loadEnvFile(apiEnv);
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
