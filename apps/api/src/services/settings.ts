import { CUTOFF_DAYS_RULE, DEFAULT_CUTOFF_SETTINGS, hasUsableCutoffDays, type CutoffSettings } from "@mone/core";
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
    throw new TRPCError({ code: "BAD_REQUEST", message: CUTOFF_DAYS_RULE });
  }
  const [firstCutoffDay, secondCutoffDay] = cutoffDays;
  const values = { ...rest, firstCutoffDay, secondCutoffDay };
  await db.insert(schema.settings).values(values).onConflictDoUpdate({ target: schema.settings.id, set: values });
}
