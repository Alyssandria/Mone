import { DEFAULT_TIME_ZONE, MAX_NOTE_LENGTH, addDays, calendarDate, formatPesos, type CalendarDate, type EntryKind } from "@mone/core";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { formatSigned, joinDays, type ActivityDay, type ActivityPage } from "../activity/activity";
import { EntryRow } from "../activity/EntryRow";
import { SegmentedControl } from "../components/SegmentedControl";
import { SelectField } from "../components/SelectField";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { dayLabel, formatDay } from "../dates";
import { EntryDetails } from "../entries/EntryDetails";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { useDebounced } from "../useDebounced";
import { ScreenHeader } from "./ScreenHeader";

const KINDS: { value: EntryKind | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfers" },
];

export function ActivityScreen() {
  const trpc = useTRPC();
  const [on, setOn] = useState<CalendarDate>();
  const [kind, setKind] = useState<EntryKind | "all">("all");
  const [walletId, setWalletId] = useState("");
  const [typed, setTyped] = useState("");
  const [openId, setOpenId] = useState<string>();
  const search = useDebounced(typed.trim());
  const today = calendarDate(new Date(), DEFAULT_TIME_ZONE);

  const walletList = useQuery(trpc.wallets.list.queryOptions());
  const activity = useInfiniteQuery(
    trpc.activity.list.infiniteQueryOptions(
      { ...(on ? { on } : {}), ...(kind === "all" ? {} : { kind }), ...(walletId ? { walletId } : {}), ...(search ? { search } : {}) },
      { getNextPageParam: (page) => page.nextCursor, placeholderData: keepPreviousData },
    ),
  );
  const pages = activity.data?.pages;
  const latest = pages?.[0];
  const isFiltered = kind !== "all" || walletId !== "" || search !== "";

  return (
    <>
      <ScreenHeader title="Activity" />
      {latest ? <CutoffSummary {...latest} today={today} onPick={setOn} /> : null}
      <div className="grid gap-3 min-[900px]:grid-cols-[2fr_1fr] min-[900px]:items-end">
        <TextField
          label="Search"
          type="search"
          placeholder="Note or category"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          maxLength={MAX_NOTE_LENGTH}
          autoComplete="off"
        />
        <SelectField label="Wallet" value={walletId} onChange={(event) => setWalletId(event.target.value)}>
          <option value="">All wallets</option>
          {walletList.data?.wallets.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>
              {wallet.name}
            </option>
          ))}
          {walletList.data?.archived.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>
              {wallet.name} (archived)
            </option>
          ))}
        </SelectField>
      </div>
      <SegmentedControl label="Kind" options={KINDS} value={kind} onChange={setKind} />
      {activity.isPending ? <p className="p-6 text-center text-muted-foreground">Loading your activity…</p> : null}
      {activity.isError ? (
        <>
          <Alert variant="destructive">{errorMessage(activity.error)}</Alert>
          <Button variant="outline" size="xl" onClick={() => activity.refetch()}>
            Try again
          </Button>
        </>
      ) : null}
      {pages ? (
        <div className={`flex flex-col gap-4 ${activity.isPlaceholderData ? "opacity-60" : ""}`}>
          {joinDays(pages).map((day) => (
            <Day key={day.date} day={day} today={today} onOpen={setOpenId} />
          ))}
        </div>
      ) : null}
      {latest?.days.length === 0 ? (
        <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground shadow-sm">
          {isFiltered ? "Nothing in this cutoff matches." : "Nothing logged in this cutoff."}
        </p>
      ) : null}
      {activity.hasNextPage ? (
        <Button variant="outline" size="xl" disabled={activity.isFetchingNextPage} onClick={() => activity.fetchNextPage()}>
          Show more
        </Button>
      ) : null}
      {openId ? <EntryDetails id={openId} onClose={() => setOpenId(undefined)} /> : null}
    </>
  );
}

type CutoffSummaryProps = Pick<ActivityPage, "cutoff" | "totals"> & { today: CalendarDate; onPick: (dateInCutoff: CalendarDate) => void };

/** The Cutoff on screen with its money in and out, and ways to the ones before and after. */
function CutoffSummary({ cutoff, totals, today, onPick }: CutoffSummaryProps) {
  return (
    <section aria-label="Cutoff" className="rounded-2xl bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="icon-lg" aria-label="Earlier cutoff" onClick={() => onPick(addDays(cutoff.start, -1))}>
          <ChevronLeft aria-hidden />
        </Button>
        <div className="text-center" aria-live="polite">
          <h2 className="font-bold">{cutoff.name}</h2>
          <p className="text-sm text-muted-foreground">
            {formatDay(cutoff.start)} – {formatDay(cutoff.end)}, {cutoff.end.slice(0, 4)}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Later cutoff"
          disabled={cutoff.nextPayday > today}
          onClick={() => onPick(cutoff.nextPayday)}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-center">
        <div>
          <dt className="text-sm text-muted-foreground">Money in</dt>
          <dd className="text-lg font-bold text-good-ink tabular-nums">{formatPesos(totals.in)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Money out</dt>
          <dd className="text-lg font-bold tabular-nums">{formatPesos(totals.out)}</dd>
        </div>
      </dl>
    </section>
  );
}

function Day({ day, today, onOpen }: { day: ActivityDay; today: CalendarDate; onOpen: (id: string) => void }) {
  const label = dayLabel(day.date, today);
  return (
    <section aria-label={label}>
      <div className="flex justify-between px-1 pb-1.5 text-sm font-semibold text-muted-foreground">
        <h3>{label}</h3>
        <span className="tabular-nums">{formatSigned(day.net)}</span>
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-sm">
        {day.entries.map((entry) => (
          <li key={entry.id}>
            <EntryRow entry={entry} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </section>
  );
}
