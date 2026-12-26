import { PGlite } from "@electric-sql/pglite";
import { TransactionRollbackError } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import type { Database } from "../src/index";
import * as schema from "../src/schema";

const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));

export type TestDatabase = {
  db: Database;
  /** Opens a transaction for one test; `rollback` undoes everything the test did. */
  begin: () => Promise<{ db: Database; rollback: () => Promise<void> }>;
  close: () => Promise<void>;
};

/** A fresh in-process Postgres (PGlite) with every real migration applied. */
export async function createTestDatabase(): Promise<TestDatabase> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });

  const begin: TestDatabase["begin"] = () =>
    new Promise((resolve, reject) => {
      let endTest = () => {};
      const testDone = new Promise<void>((done) => {
        endTest = done;
      });
      const finished = db
        .transaction(async (tx) => {
          const rollback = () => {
            endTest();
            return finished;
          };
          resolve({ db: tx, rollback });
          await testDone;
          tx.rollback();
        })
        .catch((error: unknown) => {
          if (error instanceof TransactionRollbackError) {
            return;
          }
          reject(error);
          throw error;
        });
    });

  return { db, begin, close: () => client.close() };
}
