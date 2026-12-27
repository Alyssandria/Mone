import {
  DEFAULT_TIME_ZONE,
  ENTRY_KINDS,
  MAX_ENTRY_AMOUNT,
  MAX_NOTE_LENGTH,
  calendarDate,
  formatPesos,
  type EntryKind,
} from "@mone/core";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { readAmount } from "../amount";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { WalletSelect } from "../wallets/WalletSelect";
import { CategoryGrid } from "./CategoryGrid";
import { TransferFields, type TransferDraft } from "./TransferFields";

const KIND_LABELS: Record<EntryKind, string> = { expense: "Expense", income: "Income", transfer: "Transfer" };

/** Reads a typed amount that can be logged, or undefined. */
function readEntryAmount(typed: string) {
  const amount = readAmount(typed);
  return amount !== undefined && amount > 0 && amount <= MAX_ENTRY_AMOUNT ? amount : undefined;
}

/** Logs an Expense, or Income or a Transfer after switching. Opens ready to type the amount. */
export function EntrySheet({ onClose }: { onClose: () => void }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const amountInput = useRef<HTMLInputElement>(null);
  const feeInput = useRef<HTMLInputElement>(null);
  const today = calendarDate(new Date(), DEFAULT_TIME_ZONE);

  const [kind, setKind] = useState<EntryKind>("expense");
  const [typedAmount, setTypedAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string>();
  const [pickedWalletId, setPickedWalletId] = useState<string>();
  const [date, setDate] = useState<string>(today);
  const [note, setNote] = useState("");
  const [transfer, setTransfer] = useState<TransferDraft>({ fee: "" });
  const [badField, setBadField] = useState<"amount" | "fee">();

  const walletList = useQuery(trpc.wallets.list.queryOptions());
  const categoryList = useQuery(trpc.categories.list.queryOptions());
  const lastWallet = useQuery(trpc.entries.lastWallet.queryOptions(kind === "transfer" ? skipToken : { kind }));
  const onSuccess = async () => {
    // An entry can change any figure in the app, so everything on screen reloads.
    await queryClient.invalidateQueries();
    onClose();
  };
  const create = useMutation(trpc.entries.create.mutationOptions({ onSuccess }));
  const createTransfer = useMutation(trpc.entries.createTransfer.mutationOptions({ onSuccess }));
  const saving = kind === "transfer" ? createTransfer : create;

  const wallets = walletList.data?.wallets;
  const categories = categoryList.data?.categories.filter((category) => category.kind === kind);
  // Waits for the last-used Wallet, so the choice doesn't change under the owner's finger.
  const usualWalletId = lastWallet.isPending ? undefined : (lastWallet.data?.walletId ?? wallets?.[0]?.id);
  const walletId = pickedWalletId ?? usualWalletId;
  const ready = kind === "transfer" ? wallets && wallets.length > 1 && categories : walletId && categories?.length;
  const loadError = walletList.error ?? categoryList.error;

  function switchTo(next: EntryKind) {
    setKind(next);
    setCategoryId(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = readEntryAmount(typedAmount);
    if (!amount) {
      setBadField("amount");
      amountInput.current?.focus();
      return;
    }
    const details = { amount, date, note: note.trim() || null };
    if (kind !== "transfer") {
      if (walletId && categoryId) {
        create.mutate({ ...details, kind, walletId, categoryId });
      }
      return;
    }
    const { fromId, toId, feeCategoryId } = transfer;
    const fee = readEntryAmount(transfer.fee);
    if (transfer.fee.trim() && !fee) {
      setBadField("fee");
      feeInput.current?.focus();
      return;
    }
    if (fromId && toId) {
      createTransfer.mutate({
        ...details,
        walletId: fromId,
        toWalletId: toId,
        fee: fee ? { amount: fee, ...(feeCategoryId ? { categoryId: feeCategoryId } : {}) } : null,
      });
    }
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
              setBadField(undefined);
            }}
            inputMode="decimal"
            placeholder="₱0.00"
            autoComplete="off"
            className="h-14 text-2xl font-bold tabular-nums md:text-2xl"
            required
          />
          {badField === "amount" ? <AmountProblem /> : null}
          {loadError ? <Alert variant="destructive">{errorMessage(loadError)}</Alert> : null}
          {kind !== "transfer" && categories?.length === 0 ? (
            <Missing to="/settings/categories" link="Add a category" onFollow={onClose}>
              You have no {kind} categories.
            </Missing>
          ) : null}
          {kind !== "transfer" && categories?.length ? <CategoryGrid categories={categories} value={categoryId} onChange={setCategoryId} /> : null}
          {kind !== "transfer" && wallets?.length === 0 ? (
            <Missing to="/wallets" link="Add a wallet" onFollow={onClose}>
              You have no wallets yet.
            </Missing>
          ) : null}
          {kind !== "transfer" && wallets?.length ? (
            <WalletSelect
              label={kind === "expense" ? "Paid from" : "Received in"}
              wallets={wallets}
              value={walletId}
              onChange={setPickedWalletId}
              disabled={walletId === undefined}
            />
          ) : null}
          {kind === "transfer" && wallets && wallets.length < 2 ? (
            <Missing to="/wallets" link="Add a wallet" onFollow={onClose}>
              You need two wallets to transfer between.
            </Missing>
          ) : null}
          {kind === "transfer" && wallets && wallets.length > 1 ? (
            <TransferFields
              wallets={wallets}
              categories={categoryList.data?.categories ?? []}
              value={transfer}
              onChange={(draft) => {
                setTransfer(draft);
                setBadField(undefined);
              }}
              feeInput={feeInput}
              feeProblem={badField === "fee" ? <AmountProblem /> : null}
            />
          ) : null}
          <TextField label="Date" type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} required />
          <TextField
            label="Note (optional)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={MAX_NOTE_LENGTH}
            autoComplete="off"
          />
          {saving.isError ? <Alert variant="destructive">{errorMessage(saving.error)}</Alert> : null}
          {/* Always in view, so logging never needs a scroll. */}
          <div className="sticky bottom-0 -mx-4 bg-popover px-4 pt-2 pb-5">
            <Button type="submit" size="xl" className="w-full" disabled={saving.isPending || !ready}>
              Add {KIND_LABELS[kind].toLowerCase()}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function KindSwitch({ value, onChange }: { value: EntryKind; onChange: (kind: EntryKind) => void }) {
  return (
    <fieldset className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
      <legend className="sr-only">Kind</legend>
      {ENTRY_KINDS.map((kind) => (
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

function AmountProblem() {
  return <Alert variant="destructive">Enter an amount like 1,234.50, up to {formatPesos(MAX_ENTRY_AMOUNT)}.</Alert>;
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
