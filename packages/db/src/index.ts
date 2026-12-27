import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export { schema };
export { and, asc, desc, eq, gt, gte, ilike, inArray, isNull, lte, max, ne, or, sql, type Column } from "drizzle-orm";
export { alias } from "drizzle-orm/pg-core";

/** Any Drizzle Postgres database with our schema: real Postgres in the app, PGlite in tests. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

/** Connects to Postgres (Supabase in development and production). ADR 0002: direct connection, no Supabase client. */
export function createDatabase(databaseUrl: string): { db: Database; close: () => Promise<void> } {
  const client = postgres(databaseUrl, { prepare: false });
  return { db: drizzle(client, { schema }), close: () => client.end() };
}
