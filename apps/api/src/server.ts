import { createDatabase } from "@mone/db";
import { createApp } from "./app";
import { loadEnv } from "./env";

const env = loadEnv();
const { db } = createDatabase(env.DATABASE_URL);

createApp({ db, now: () => new Date(), secureCookies: env.NODE_ENV === "production" }).listen(env.PORT, () => {
  console.log(`Mone API listening on http://localhost:${env.PORT}/trpc`);
});
