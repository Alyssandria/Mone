import { manilaDate } from "@mone/core";
import { sql } from "@mone/db";
import { publicProcedure, router } from "./trpc";

export const healthRouter = router({
  /** Proves the whole path works: client → API → database. */
  ping: publicProcedure.query(async ({ ctx }) => {
    await ctx.db.execute(sql`select 1`);
    return { status: "ok" as const, database: "up" as const, today: manilaDate(ctx.now()) };
  }),
});
