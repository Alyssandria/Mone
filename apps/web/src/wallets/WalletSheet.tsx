import { MAX_WALLET_NAME_LENGTH, formatPesos, parsePesos, type Money } from "@mone/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel } from "../components/ui/field";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import type { Wallet } from "./wallet";

/** Adds a Wallet, or edits and archives the one given. */
export function WalletSheet({ wallet, onClose }: { wallet?: Wallet; onClose: () => void }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const onSuccess = async () => {
    await queryClient.invalidateQueries(trpc.wallets.pathFilter());
    onClose();
  };
  const create = useMutation(trpc.wallets.create.mutationOptions({ onSuccess }));
  const update = useMutation(trpc.wallets.update.mutationOptions({ onSuccess }));
  const save = wallet ? update : create;
  const [badAmount, setBadAmount] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const openingBalance = readAmount(String(form.get("openingBalance")));
    setBadAmount(openingBalance === undefined);
    if (openingBalance === undefined) {
      return;
    }
    const details = { name: String(form.get("name")), openingBalance, savings: form.has("savings") };
    if (wallet) {
      update.mutate({ id: wallet.id, ...details });
    } else {
      create.mutate(details);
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
      <SheetContent side="bottom">
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg font-bold">{wallet ? "Edit wallet" : "Add wallet"}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4 pb-8">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <TextField
              label="Name"
              name="name"
              defaultValue={wallet?.name}
              maxLength={MAX_WALLET_NAME_LENGTH}
              pattern=".*\S.*"
              title="Enter a name"
              autoComplete="off"
              required
            />
            <TextField
              label="Opening balance"
              name="openingBalance"
              defaultValue={wallet ? formatPesos(wallet.openingBalance) : undefined}
              inputMode="decimal"
              placeholder="₱0.00"
              autoComplete="off"
              hint={wallet ? "Changing this moves the balance by the same amount." : "What's in it right now. Mone counts from here."}
              required
            />
            <Field orientation="horizontal">
              <Checkbox id="savings" name="savings" defaultChecked={wallet?.savings ?? false} aria-describedby="savings-hint" />
              <FieldContent>
                <FieldLabel htmlFor="savings" className="font-semibold">
                  Savings wallet
                </FieldLabel>
                <FieldDescription id="savings-hint">Its money is never counted as spendable.</FieldDescription>
              </FieldContent>
            </Field>
            {badAmount ? <Alert variant="destructive">Enter an amount like 1,234.50.</Alert> : null}
            {save.isError ? <Alert variant="destructive">{errorMessage(save.error)}</Alert> : null}
            <Button type="submit" size="xl" disabled={save.isPending}>
              {wallet ? "Save changes" : "Add wallet"}
            </Button>
          </form>
          {wallet ? <ArchiveWallet wallet={wallet} onArchived={onSuccess} /> : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ArchiveWallet({ wallet, onArchived }: { wallet: Wallet; onArchived: () => Promise<void> }) {
  const trpc = useTRPC();
  const archive = useMutation(trpc.wallets.archive.mutationOptions({ onSuccess: onArchived }));
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button variant="outline" size="xl" onClick={() => setConfirming(true)}>
        Archive wallet
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <p className="text-sm">
        {wallet.name} and its {formatPesos(wallet.balance)} will leave your list and totals. Its history is kept, and you can
        restore it any time.
      </p>
      {archive.isError ? <Alert variant="destructive">{errorMessage(archive.error)}</Alert> : null}
      <Button size="xl" disabled={archive.isPending} onClick={() => archive.mutate({ id: wallet.id })}>
        Archive {wallet.name}
      </Button>
      <Button variant="outline" size="xl" onClick={() => setConfirming(false)}>
        Keep it
      </Button>
    </div>
  );
}

function readAmount(typed: string): Money | undefined {
  try {
    const amount = parsePesos(typed);
    return Number.isSafeInteger(amount) ? amount : undefined;
  } catch {
    return undefined;
  }
}
