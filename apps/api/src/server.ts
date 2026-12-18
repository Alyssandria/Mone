import { createDatabase } from "@mone/db";
import { existsSync } from "node:fs";
import { createApp } from "./app";
import { readEnv } from "./env";

if (existsSync(".env")) process.loadEnvFile(".env");
const env = readEnv(process.env);
const { db } = createDatabase(env.DATABASE_URL);

createApp(() => ({ db, now: () => new Date() })).listen(env.PORT, () => {
  console.log(`Mone API listening on http://localhost:${env.PORT}/trpc`);
});
