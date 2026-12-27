import { DEFAULT_CUTOFF_SETTINGS, MIN_DAYS_BETWEEN_CUTOFF_DATES, hasUsableCutoffDays, type CutoffSettings } from "@mone/core";
import { schema, type Database } from "@mone/db";
import { TRPCError } from "@trpc/server";

type WithDatabase = { db: Database };

export async function cutoffSettings({ db }: WithDatabase): Promise<CutoffSettings> {
  const [saved] = await db.select().from(schema.settings);
  if (!saved) {
    return DEFAULT_CUTOFF_SETTINGS;
  }
  const { firstCutoffDay, secondCutoffDay, paydayOffsetDays, sundayRule } = saved;
  return { cutoffDays: [firstCutoffDay, secondCutoffDay], paydayOffsetDays, sundayRule };
}

export async function updateCutoffSettings({ db }: WithDatabase, { cutoffDays, ...rest }: CutoffSettings) {
  if (!hasUsableCutoffDays(cutoffDays)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Pick cutoff dates at least ${MIN_DAYS_BETWEEN_CUTOFF_DATES} days apart, counting into the next month too.`,
    });
  }
  const [firstCutoffDay, secondCutoffDay] = cutoffDays;
  const values = { ...rest, firstCutoffDay, secondCutoffDay };
  await db.insert(schema.settings).values(values).onConflictDoUpdate({ target: schema.settings.id, set: values });
}
