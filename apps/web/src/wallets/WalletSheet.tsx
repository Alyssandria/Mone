import { MAX_WALLET_NAME_LENGTH, formatPesos, parsePesos, type Money } from "@mone/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { Button, Field, Notice } from "../ui/form";
import { Sheet } from "../ui/Sheet";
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
    if (openingBalance === undefined) return;
    const details = { name: String(form.get("name")), openingBalance, savings: form.has("savings") };
    if (wallet) update.mutate({ id: wallet.id, ...details });
    else create.mutate(details);
  }

  return (
    <Sheet title={wallet ? "Edit wallet" : "Add wallet"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Name"
          name="name"
          defaultValue={wallet?.name}
          maxLength={MAX_WALLET_NAME_LENGTH}
          pattern=".*\S.*"
          title="Enter a name"
          autoComplete="off"
          required
        />
        <Field
          label="Opening balance"
          name="openingBalance"
          defaultValue={wallet ? formatPesos(wallet.openingBalance) : undefined}
          inputMode="decimal"
          placeholder="₱0.00"
          autoComplete="off"
          hint={wallet ? "Changing this moves the balance by the same amount." : "What's in it right now. Mone counts from here."}
          required
        />
        <label className="flex items-start gap-3">
          <input type="checkbox" name="savings" defaultChecked={wallet?.savings} className="mt-1 size-5 accent-primary" />
          <span>
            <span className="block text-sm font-semibold">Savings wallet</span>
            <span className="block text-sm text-muted-foreground">Its money is never counted as spendable.</span>
          </span>
        </label>
        {badAmount ? <Notice tone="crit">Enter an amount like 1,234.50.</Notice> : null}
        {save.isError ? <Notice tone="crit">{errorMessage(save.error)}</Notice> : null}
        <Button type="submit" disabled={save.isPending}>
          {wallet ? "Save changes" : "Add wallet"}
        </Button>
      </form>
      {wallet ? <ArchiveWallet wallet={wallet} onArchived={onSuccess} /> : null}
    </Sheet>
  );
}

function ArchiveWallet({ wallet, onArchived }: { wallet: Wallet; onArchived: () => Promise<void> }) {
  const trpc = useTRPC();
  const archive = useMutation(trpc.wallets.archive.mutationOptions({ onSuccess: onArchived }));
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button tone="quiet" onClick={() => setConfirming(true)}>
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
      {archive.isError ? <Notice tone="crit">{errorMessage(archive.error)}</Notice> : null}
      <Button disabled={archive.isPending} onClick={() => archive.mutate({ id: wallet.id })}>
        Archive {wallet.name}
      </Button>
      <Button tone="quiet" onClick={() => setConfirming(false)}>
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
