import { MAX_ENTRY_AMOUNT, formatPesos, money, subtractMoney, type Money } from "@mone/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { readAmount } from "../amount";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import type { Wallet } from "./wallet";

/** Takes what a Wallet really holds. Any difference is recorded as a Balance Adjustment. */
export function UpdateBalanceSheet({ wallet, onClose }: { wallet: Wallet; onClose: () => void }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const balanceInput = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [badAmount, setBadAmount] = useState(false);
  const update = useMutation(
    trpc.wallets.updateBalance.mutationOptions({
      onSuccess: async () => {
        // An adjustment can change any figure in the app, so everything on screen reloads.
        await queryClient.invalidateQueries();
        onClose();
      },
    }),
  );
  const amount = readAmount(typed);
  const balance = amount !== undefined && amount <= MAX_ENTRY_AMOUNT ? amount : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (balance === undefined) {
      setBadAmount(true);
      balanceInput.current?.focus();
      return;
    }
    update.mutate({ id: wallet.id, balance });
  }

  return (
    <Sheet open onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent side="bottom" initialFocus={balanceInput}>
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg font-bold">Update balance</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="flex flex-col gap-4 px-4 pb-5">
          <p className="text-sm text-muted-foreground">
            Mone has {formatPesos(wallet.balance)} in {wallet.name}.
          </p>
          <TextField
            ref={balanceInput}
            label="What it really holds"
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value);
              setBadAmount(false);
            }}
            inputMode="decimal"
            placeholder="₱0.00"
            autoComplete="off"
            className="h-14 text-2xl font-bold tabular-nums md:text-2xl"
            required
          />
          <p className="min-h-10 text-sm" aria-live="polite">
            {balance === undefined ? null : explainDifference(wallet.balance, balance)}
          </p>
          {badAmount ? (
            <Alert variant="destructive">Enter an amount like 1,234.50, up to {formatPesos(MAX_ENTRY_AMOUNT)}.</Alert>
          ) : null}
          {update.isError ? <Alert variant="destructive">{errorMessage(update.error)}</Alert> : null}
          <Button type="submit" size="xl" disabled={update.isPending}>
            Update balance
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function explainDifference(tracked: Money, real: Money): string {
  const difference = subtractMoney(real, tracked);
  if (difference === 0) {
    return "That matches, so there's nothing to record.";
  }
  const amount = formatPesos(money(Math.abs(difference)));
  return `${amount} ${difference < 0 ? "is missing" : "extra"}. It's recorded as a balance adjustment, which you can explain later in Activity.`;
}
