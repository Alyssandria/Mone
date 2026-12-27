import {
  CATEGORY_KINDS,
  DEFAULT_TIME_ZONE,
  MAX_ENTRY_AMOUNT,
  MAX_NOTE_LENGTH,
  calendarDate,
  defaultFeeCategory,
  formatPesos,
} from "@mone/core";
import { matchQuery, skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { SegmentedControl } from "../components/SegmentedControl";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import type { Wallet } from "../wallets/wallet";
import { WalletSelect } from "../wallets/WalletSelect";
import { readEntryAmount, readFee } from "./amounts";
import { CategoryGrid } from "./CategoryGrid";
import { DeleteEntry } from "./DeleteEntry";
import type { LoggedEntry } from "./entry";
import { Missing } from "./Missing";
import { TransferFields, type TransferDraft } from "./TransferFields";

type LoggedKind = LoggedEntry["kind"];
const LOGGED_KINDS: LoggedKind[] = [...CATEGORY_KINDS, "transfer"];
const KIND_LABELS: Record<LoggedKind, string> = { expense: "Expense", income: "Income", transfer: "Transfer" };
const KIND_OPTIONS = LOGGED_KINDS.map((kind) => ({ value: kind, label: KIND_LABELS[kind] }));

/** What to pick from: everything active, plus what the entry already has if that was archived since. */
function withCurrent<T extends { id: string }>(list: { active: T[]; archived: T[] }, current: (string | null | undefined)[]) {
  return [...list.active, ...list.archived.filter((item) => current.includes(item.id))];
}

function transferDraft(entry: LoggedEntry | undefined): TransferDraft {
  if (entry?.kind !== "transfer") {
    return { fee: "" };
  }
  const { walletId, toWalletId, fee } = entry;
  return {
    fromId: walletId,
    toId: toWalletId,
    fee: fee ? formatPesos(fee.amount) : "",
    ...(fee?.categoryId ? { feeCategoryId: fee.categoryId } : {}),
  };
}

/**
 * Logs an Expense, or Income or a Transfer after switching, and opens ready to type the amount.
 * Given an entry, it shows that one's details to correct or delete instead.
 */
export function EntrySheet({ entry, onClose }: { entry?: LoggedEntry; onClose: () => void }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const amountInput = useRef<HTMLInputElement>(null);
  const feeInput = useRef<HTMLInputElement>(null);
  const today = calendarDate(new Date(), DEFAULT_TIME_ZONE);

  const [kind, setKind] = useState<LoggedKind>(entry?.kind ?? "expense");
  const [typedAmount, setTypedAmount] = useState(entry ? formatPesos(entry.amount) : "");
  const [categoryId, setCategoryId] = useState(entry?.kind === "transfer" ? undefined : entry?.categoryId);
  const [pickedWalletId, setPickedWalletId] = useState(entry?.walletId);
  const [date, setDate] = useState<string>(entry?.date ?? today);
  const [note, setNote] = useState(entry?.note ?? "");
  const [transfer, setTransfer] = useState(() => transferDraft(entry));
  const [badField, setBadField] = useState<"amount" | "fee">();

  const walletList = useQuery(trpc.wallets.list.queryOptions());
  const categoryList = useQuery(trpc.categories.list.queryOptions());
  const lastWallet = useQuery(trpc.entries.lastWallet.queryOptions(kind === "transfer" ? skipToken : { kind }));
  const onSuccess = async () => {
    // An entry can change any figure in the app, so everything on screen reloads, except the entry open here, which may be gone.
    const opened = trpc.entries.get.queryFilter();
    await queryClient.invalidateQueries({ predicate: (query) => !matchQuery(opened, query) });
    onClose();
  };
  const create = useMutation(trpc.entries.create.mutationOptions({ onSuccess }));
  const createTransfer = useMutation(trpc.entries.createTransfer.mutationOptions({ onSuccess }));
  const update = useMutation(trpc.entries.update.mutationOptions({ onSuccess }));
  const updateTransfer = useMutation(trpc.entries.updateTransfer.mutationOptions({ onSuccess }));
  const remove = useMutation(trpc.entries.delete.mutationOptions({ onSuccess }));
  const changes = [create, createTransfer, update, updateTransfer, remove];
  const isSaving = changes.some((change) => change.isPending);
  const saveError = changes.find((change) => change.isError)?.error;

  const currentWallets = entry?.kind === "transfer" ? [entry.walletId, entry.toWalletId] : [entry?.walletId];
  const wallets: Wallet[] | undefined =
    walletList.data && withCurrent({ active: walletList.data.wallets, archived: walletList.data.archived }, currentWallets);
  const currentCategory = entry?.kind === "transfer" ? entry.fee?.categoryId : entry?.categoryId;
  const allCategories =
    categoryList.data && withCurrent({ active: categoryList.data.categories, archived: categoryList.data.archived }, [currentCategory]);
  const categories = allCategories?.filter((category) => category.kind === kind);
  // Waits for the last-used Wallet, so the choice doesn't change under the owner's finger.
  const usualWalletId = lastWallet.isPending ? undefined : (lastWallet.data?.walletId ?? wallets?.[0]?.id);
  const walletId = pickedWalletId ?? usualWalletId;
  const ready = kind === "transfer" ? wallets && wallets.length > 1 && categories : walletId && categories?.length;
  // Sent as shown, so the fee never lands in a Category the owner didn't see.
  const feeCategoryId = transfer.feeCategoryId ?? defaultFeeCategory(allCategories ?? [])?.id;
  const loadError = walletList.error ?? categoryList.error;

  function switchTo(next: LoggedKind) {
    setKind(next);
    setCategoryId(undefined);
    changes.forEach((change) => change.reset());
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    changes.forEach((change) => change.reset());
    const amount = readEntryAmount(typedAmount);
    if (!amount) {
      setBadField("amount");
      amountInput.current?.focus();
      return;
    }
    const details = { amount, date, note: note.trim() || null };
    if (kind !== "transfer") {
      if (walletId && categoryId) {
        const changed = { ...details, kind, walletId, categoryId };
        if (entry) {
          update.mutate({ ...changed, id: entry.id });
        } else {
          create.mutate(changed);
        }
      }
      return;
    }
    const { fromId, toId } = transfer;
    const fee = readFee(transfer.fee);
    if (fee === undefined) {
      setBadField("fee");
      feeInput.current?.focus();
      return;
    }
    if (fromId && toId) {
      const changed = {
        ...details,
        walletId: fromId,
        toWalletId: toId,
        fee: fee ? { amount: fee, ...(feeCategoryId ? { categoryId: feeCategoryId } : {}) } : null,
      };
      if (entry) {
        updateTransfer.mutate({ ...changed, id: entry.id });
      } else {
        createTransfer.mutate(changed);
      }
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
      <SheetContent side="bottom" initialFocus={entry ? true : amountInput}>
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg font-bold">
            {entry ? "Edit" : "Add"} {KIND_LABELS[kind].toLowerCase()}
          </SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="flex flex-col gap-4 px-4">
          {/* A Transfer has two Wallets and no Category, so it can't turn into the others or back. */}
          {entry?.kind === "transfer" ? null : (
            <SegmentedControl
              label="Kind"
              options={entry ? KIND_OPTIONS.filter((option) => option.value !== "transfer") : KIND_OPTIONS}
              value={kind}
              onChange={switchTo}
            />
          )}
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
          {kind === "transfer" ? (
            <>
              {wallets && wallets.length < 2 ? (
                <Missing to="/wallets" link="Add a wallet" onFollow={onClose}>
                  You need two wallets to transfer between.
                </Missing>
              ) : null}
              {wallets && wallets.length > 1 && allCategories ? (
                <TransferFields
                  wallets={wallets}
                  categories={allCategories}
                  value={transfer}
                  feeCategoryId={feeCategoryId}
                  onChange={(draft) => {
                    setTransfer(draft);
                    setBadField(undefined);
                  }}
                  feeInput={feeInput}
                  feeProblem={badField === "fee" ? <AmountProblem /> : null}
                  onLeave={onClose}
                />
              ) : null}
            </>
          ) : (
            <>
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
              {wallets?.length ? (
                <WalletSelect
                  label={kind === "expense" ? "Paid from" : "Received in"}
                  wallets={wallets}
                  value={walletId}
                  onChange={setPickedWalletId}
                  disabled={walletId === undefined}
                />
              ) : null}
            </>
          )}
          <TextField label="Date" type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} required />
          <TextField
            label="Note (optional)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={MAX_NOTE_LENGTH}
            autoComplete="off"
          />
          {saveError ? <Alert variant="destructive">{errorMessage(saveError)}</Alert> : null}
          {entry ? <DeleteEntry disabled={isSaving} onDelete={() => remove.mutate({ id: entry.id })} /> : null}
          {/* Always in view, so logging never needs a scroll. */}
          <div className="sticky bottom-0 -mx-4 bg-popover px-4 pt-2 pb-5">
            <Button type="submit" size="xl" className="w-full" disabled={isSaving || !ready}>
              {entry ? "Save changes" : `Add ${KIND_LABELS[kind].toLowerCase()}`}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function AmountProblem() {
  return <Alert variant="destructive">Enter an amount like 1,234.50, up to {formatPesos(MAX_ENTRY_AMOUNT)}.</Alert>;
}
