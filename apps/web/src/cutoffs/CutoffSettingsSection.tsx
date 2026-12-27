import {
  CUTOFF_DAYS_RULE,
  DEFAULT_TIME_ZONE,
  LONGEST_MONTH,
  MAX_PAYDAY_OFFSET_DAYS,
  SHORTEST_MONTH,
  SUNDAY_RULES,
  calendarDate,
  cutoffContaining,
  daysLeft,
  hasUsableCutoffDays,
  ordinal,
  type CutoffSettings,
  type SundayRule,
} from "@mone/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { SelectField } from "../components/SelectField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { formatDay } from "../dates";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";

const DAYS_OF_MONTH = Array.from({ length: LONGEST_MONTH }, (_, i) => i + 1);
const OFFSETS = Array.from({ length: MAX_PAYDAY_OFFSET_DAYS + 1 }, (_, i) => i);
const SUNDAY_LABELS: Record<SundayRule, string> = { earlier: "The Saturday before", later: "The Monday after" };

function offsetLabel(days: number) {
  if (days === 0) {
    return "The same day";
  }
  return days === 1 ? "1 day after" : `${days} days after`;
}

export function CutoffSettingsSection() {
  const trpc = useTRPC();
  const saved = useQuery(trpc.settings.cutoffs.queryOptions());

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-sm">
      <h2 className="text-lg font-bold">Cutoffs and paydays</h2>
      {saved.isPending ? <p className="text-muted-foreground">Loading…</p> : null}
      {saved.isError ? (
        <>
          <Alert variant="destructive">{errorMessage(saved.error)}</Alert>
          <Button variant="outline" size="xl" onClick={() => saved.refetch()}>
            Try again
          </Button>
        </>
      ) : null}
      {saved.data ? <CutoffSettingsForm saved={saved.data} /> : null}
    </section>
  );
}

function CutoffSettingsForm({ saved }: { saved: CutoffSettings }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  // Only what was picked here, so settings saved on another device still show and aren't undone.
  const [picked, setPicked] = useState<Partial<CutoffSettings>>({});
  const draft = { ...saved, ...picked };
  const update = useMutation(
    trpc.settings.updateCutoffs.mutationOptions({
      onSuccess: async () => {
        // Every figure in the app is measured per Cutoff, so everything reloads.
        await queryClient.invalidateQueries();
        setPicked({});
      },
    }),
  );
  const [first, second] = draft.cutoffDays;
  const usable = hasUsableCutoffDays(draft.cutoffDays);

  function change(changes: Partial<CutoffSettings>) {
    setPicked({ ...picked, ...changes });
    update.reset();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update.mutate(draft);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {/* Locked while saving, so a pick made meanwhile can't get lost. */}
      <fieldset disabled={update.isPending} className="flex min-w-0 flex-col gap-4">
        <legend className="sr-only">Cutoffs and paydays</legend>
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="First cutoff date"
            value={first}
            onChange={(event) => change({ cutoffDays: [Number(event.target.value), second] })}
          >
            <DayOptions />
          </SelectField>
          <SelectField
            label="Second cutoff date"
            value={second}
            onChange={(event) => change({ cutoffDays: [first, Number(event.target.value)] })}
          >
            <DayOptions />
          </SelectField>
        </div>
        {second > SHORTEST_MONTH ? <p className="text-sm text-muted-foreground">In a shorter month, this is its last day.</p> : null}
        <SelectField
          label="Payday"
          hint="How long after a cutoff date your pay arrives."
          value={draft.paydayOffsetDays}
          onChange={(event) => change({ paydayOffsetDays: Number(event.target.value) })}
        >
          {OFFSETS.map((days) => (
            <option key={days} value={days}>
              {offsetLabel(days)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="When payday is a Sunday, pay arrives"
          value={draft.sundayRule}
          onChange={(event) => {
            const sundayRule = SUNDAY_RULES.find((rule) => rule === event.target.value);
            if (sundayRule) {
              change({ sundayRule });
            }
          }}
        >
          {SUNDAY_RULES.map((rule) => (
            <option key={rule} value={rule}>
              {SUNDAY_LABELS[rule]}
            </option>
          ))}
        </SelectField>
      </fieldset>
      {usable ? (
        <CurrentCutoff settings={draft} />
      ) : (
        <Alert variant="destructive">{CUTOFF_DAYS_RULE}</Alert>
      )}
      {update.isError ? <Alert variant="destructive">{errorMessage(update.error)}</Alert> : null}
      {update.isSuccess ? <Alert variant="success" role="status">Cutoffs saved.</Alert> : null}
      <Button type="submit" size="xl" disabled={update.isPending || !usable}>
        Save cutoffs
      </Button>
    </form>
  );
}

function DayOptions() {
  return DAYS_OF_MONTH.map((day) => (
    <option key={day} value={day}>
      {ordinal(day)}
    </option>
  ));
}

/** Where today falls under the settings as picked, so their effect shows before saving. */
function CurrentCutoff({ settings }: { settings: CutoffSettings }) {
  const today = calendarDate(new Date(), DEFAULT_TIME_ZONE);
  const cutoff = cutoffContaining(settings, today);
  const left = daysLeft(cutoff, today);
  return (
    <dl aria-label="Current cutoff" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-muted p-4 text-sm">
      <dt className="text-muted-foreground">Now</dt>
      <dd className="text-right font-semibold">{cutoff.name}</dd>
      <dt className="text-muted-foreground">Dates</dt>
      <dd className="text-right font-semibold">
        {formatDay(cutoff.start)} – {formatDay(cutoff.end)}
      </dd>
      <dt className="text-muted-foreground">Days left</dt>
      <dd className="text-right font-semibold">{left === 1 ? "1, today" : `${left}, counting today`}</dd>
      <dt className="text-muted-foreground">Next payday</dt>
      <dd className="text-right font-semibold">{formatDay(cutoff.nextPayday)}</dd>
    </dl>
  );
}
