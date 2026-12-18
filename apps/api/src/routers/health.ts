import { DEFAULT_TIME_ZONE, calendarDate } from "@mone/core";
import { sql } from "@mone/db";
import { publicProcedure, router } from "../trpc/init";

export const healthRouter = router({
  /** Proves the whole path works: client → API → database. */
  ping: publicProcedure.query(async ({ ctx }) => {
    await ctx.db.execute(sql`select 1`);
    return { status: "ok" as const, database: "up" as const, today: calendarDate(ctx.now(), DEFAULT_TIME_ZONE) };
  }),
});
