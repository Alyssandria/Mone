import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "../src/index";
import { createTestDatabase, type TestDatabase } from "./testing";

let database: TestDatabase;
beforeAll(async () => {
  database = await createTestDatabase();
});
afterAll(() => database.close());

describe("Supabase's public API can't read anything (ADR 0002)", () => {
  it("every table has row-level security on and no policies", async () => {
    const tables = await database.db.execute(sql`
      select c.relname as name, c.relrowsecurity as secured, count(p.polname)::int as policies
      from pg_class c left join pg_policy p on p.polrelid = c.oid
      where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
      group by c.oid, c.relname, c.relrowsecurity`);
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- `Database` covers any driver, so raw results are untyped. PGlite returns { rows }
    const { rows } = tables as unknown as { rows: { name: string; secured: boolean; policies: number }[] };

    expect(rows.map((table) => table.name)).toContain("users");
    expect(rows.filter((table) => !table.secured || table.policies > 0)).toEqual([]);
  });
});
