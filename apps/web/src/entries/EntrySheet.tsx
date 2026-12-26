import {
  CATEGORY_KINDS,
  DEFAULT_TIME_ZONE,
  MAX_ENTRY_AMOUNT,
  MAX_NOTE_LENGTH,
  calendarDate,
  formatPesos,
  type CategoryKind,
} from "@mone/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { readAmount } from "../amount";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Field, FieldLabel } from "../components/ui/field";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import type { Wallet } from "../wallets/wallet";
import { CategoryGrid } from "./CategoryGrid";

const KIND_LABELS: Record<CategoryKind, string> = { expense: "Expense", income: "Income" };

/** Logs an Expense, or Income after switching. Opens ready to type the amount. */
export function EntrySheet({ onClose }: { onClose: () => void }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const amountInput = useRef<HTMLInputElement>(null);
  const today = calendarDate(new Date(), DEFAULT_TIME_ZONE);

  const [kind, setKind] = useState<CategoryKind>("expense");
  const [typedAmount, setTypedAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string>();
  const [pickedWalletId, setPickedWalletId] = useState<string>();
  const [date, setDate] = useState<string>(today);
  const [note, setNote] = useState("");
  const [badAmount, setBadAmount] = useState(false);

  const walletList = useQuery(trpc.wallets.list.queryOptions());
  const categoryList = useQuery(trpc.categories.list.queryOptions());
  const lastWallet = useQuery(trpc.entries.lastWallet.queryOptions({ kind }));
  const create = useMutation(
    trpc.entries.create.mutationOptions({
      onSuccess: async () => {
        // An entry can change any figure in the app, so everything on screen reloads.
        await queryClient.invalidateQueries();
        onClose();
      },
    }),
  );

  const wallets = walletList.data?.wallets;
  const categories = categoryList.data?.categories.filter((category) => category.kind === kind);
  // Waits for the last-used Wallet, so the choice doesn't change under the owner's finger.
  const usualWalletId = lastWallet.isPending ? undefined : (lastWallet.data?.walletId ?? wallets?.[0]?.id);
  const walletId = pickedWalletId ?? usualWalletId;
  const loadError = walletList.error ?? categoryList.error;

  function switchTo(next: CategoryKind) {
    setKind(next);
    setCategoryId(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = readAmount(typedAmount);
    const usable = amount !== undefined && amount > 0 && amount <= MAX_ENTRY_AMOUNT;
    setBadAmount(!usable);
    if (!usable) {
      amountInput.current?.focus();
      return;
    }
    if (!walletId || !categoryId) {
      return;
    }
    create.mutate({ kind, walletId, categoryId, amount, date, note: note.trim() || null });
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <SheetContent side="bottom" initialFocus={amountInput}>
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg font-bold">Add {KIND_LABELS[kind].toLowerCase()}</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="flex flex-col gap-4 px-4">
          <KindSwitch value={kind} onChange={switchTo} />
          <TextField
            ref={amountInput}
            label="Amount"
            value={typedAmount}
            onChange={(event) => {
              setTypedAmount(event.target.value);
              setBadAmount(false);
            }}
            inputMode="decimal"
            placeholder="₱0.00"
            autoComplete="off"
            className="h-14 text-2xl font-bold tabular-nums md:text-2xl"
            required
          />
          {badAmount ? <Alert variant="destructive">Enter an amount like 1,234.50, up to {formatPesos(MAX_ENTRY_AMOUNT)}.</Alert> : null}
          {loadError ? <Alert variant="destructive">{errorMessage(loadError)}</Alert> : null}
          {categories?.length === 0 ? (
            <Missing to="/settings/categories" link="Add a category" onFollow={onClose}>
              You have no {kind} categories.
            </Missing>
          ) : null}
          {categories?.length ? <CategoryGrid categories={categories} value={categoryId} onChange={setCategoryId} /> : null}
          {wallets?.length === 0 ? (
            <Missing to="/wallets" link="Add a wallet" onFollow={onClose}>
              You have no wallets yet.
            </Missing>
          ) : null}
          {wallets?.length ? <WalletField kind={kind} wallets={wallets} value={walletId} onChange={setPickedWalletId} /> : null}
          <TextField label="Date" type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} required />
          <TextField
            label="Note (optional)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={MAX_NOTE_LENGTH}
            autoComplete="off"
          />
          {create.isError ? <Alert variant="destructive">{errorMessage(create.error)}</Alert> : null}
          {/* Always in view, so logging never needs a scroll. */}
          <div className="sticky bottom-0 -mx-4 bg-popover px-4 pt-2 pb-5">
            <Button type="submit" size="xl" className="w-full" disabled={create.isPending || !walletId || !categories?.length}>
              Add {KIND_LABELS[kind].toLowerCase()}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function KindSwitch({ value, onChange }: { value: CategoryKind; onChange: (kind: CategoryKind) => void }) {
  return (
    <fieldset className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
      <legend className="sr-only">Kind</legend>
      {CATEGORY_KINDS.map((kind) => (
        <label
          key={kind}
          className="relative flex min-h-10 cursor-pointer items-center justify-center rounded-lg font-semibold text-muted-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
        >
          <input type="radio" name="kind" checked={kind === value} onChange={() => onChange(kind)} className="sr-only" />
          {KIND_LABELS[kind]}
        </label>
      ))}
    </fieldset>
  );
}

type WalletFieldProps = { kind: CategoryKind; wallets: Wallet[]; value: string | undefined; onChange: (id: string) => void };

function WalletField({ kind, wallets, value, onChange }: WalletFieldProps) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id} className="font-semibold">
        {kind === "expense" ? "Paid from" : "Received in"}
      </FieldLabel>
      <select
        id={id}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        disabled={value === undefined}
        className="h-12 w-full min-w-0 rounded-xl border border-input bg-card px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {wallets.map((wallet) => (
          <option key={wallet.id} value={wallet.id}>
            {wallet.name} · {formatPesos(wallet.balance)}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Stands in for a choice that has nothing to choose from yet. */
function Missing({ to, link, onFollow, children }: { to: string; link: string; onFollow: () => void; children: ReactNode }) {
  return (
    <p className="rounded-xl bg-muted p-4 text-sm">
      {children}{" "}
      <Link to={to} onClick={onFollow} className="font-semibold text-primary">
        {link}
      </Link>
    </p>
  );
}
