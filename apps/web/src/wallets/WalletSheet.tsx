import {
  DEFAULT_CARD_STYLE,
  MAX_CARD_NAME_LENGTH,
  MAX_WALLET_NAME_LENGTH,
  addMoney,
  formatPesos,
  money,
  subtractMoney,
  type Money,
} from "@mone/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { readAmount } from "../amount";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel } from "../components/ui/field";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { CardImageField } from "./CardImageField";
import { CardStylePicker } from "./CardStylePicker";
import { WalletCard } from "./WalletCard";
import type { Card, Wallet } from "./wallet";

const PLAIN_CARD: Card = { style: DEFAULT_CARD_STYLE, name: null, lastFour: null, image: null };

type WalletSheetProps = { wallet?: Wallet; onUpdateBalance: (wallet: Wallet) => void; onClose: () => void };

/** Adds a Wallet, or edits and archives the one given. */
export function WalletSheet({ wallet, onUpdateBalance, onClose }: WalletSheetProps) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const onSuccess = async () => {
    await queryClient.invalidateQueries(trpc.wallets.pathFilter());
    onClose();
  };
  const create = useMutation(trpc.wallets.create.mutationOptions({ onSuccess }));
  const update = useMutation(trpc.wallets.update.mutationOptions({ onSuccess }));
  const save = wallet ? update : create;
  const [name, setName] = useState(wallet?.name ?? "");
  const [typedBalance, setTypedBalance] = useState(wallet ? formatPesos(wallet.openingBalance) : "");
  const [savings, setSavings] = useState(wallet?.savings ?? false);
  const [card, setCard] = useState(wallet?.card ?? PLAIN_CARD);
  const [badAmount, setBadAmount] = useState(false);
  const openingBalance = readAmount(typedBalance);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBadAmount(openingBalance === undefined);
    if (openingBalance === undefined) {
      return;
    }
    const details = { name, openingBalance, savings, card: { ...card, name: card.name?.trim() || null } };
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
          <div className="sticky top-0 z-10 -mx-4 bg-popover px-4 py-2">
            <div className="mx-auto w-60" role="group" aria-label="Preview">
              <WalletCard wallet={{ name, savings, card, balance: balanceAfter(wallet, openingBalance) }} />
            </div>
          </div>
          {wallet ? (
            <Button variant="outline" size="xl" onClick={() => onUpdateBalance(wallet)}>
              Update balance
            </Button>
          ) : null}
          <form onSubmit={submit} className="flex flex-col gap-4">
            <TextField
              label="Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={MAX_WALLET_NAME_LENGTH}
              pattern=".*\S.*"
              title="Enter a name"
              autoComplete="off"
              required
            />
            <TextField
              label="Opening balance"
              value={typedBalance}
              onChange={(event) => setTypedBalance(event.target.value)}
              inputMode="decimal"
              placeholder="₱0.00"
              autoComplete="off"
              hint={wallet ? "What it held when you started. To match what it holds now, use Update balance." : "What's in it right now. Mone counts from here."}
              required
            />
            <Field orientation="horizontal">
              <Checkbox id="savings" checked={savings} onCheckedChange={setSavings} aria-describedby="savings-hint" />
              <FieldContent>
                <FieldLabel htmlFor="savings" className="font-semibold">
                  Savings wallet
                </FieldLabel>
                <FieldDescription id="savings-hint">Its money is never counted as spendable.</FieldDescription>
              </FieldContent>
            </Field>
            <CardStylePicker value={card.style} onChange={(style) => setCard({ ...card, style })} />
            <TextField
              label="Name on the card (optional)"
              value={card.name ?? ""}
              onChange={(event) => setCard({ ...card, name: event.target.value })}
              maxLength={MAX_CARD_NAME_LENGTH}
              autoComplete="off"
            />
            <TextField
              label="Last four digits (optional)"
              value={card.lastFour ?? ""}
              onChange={(event) => setCard({ ...card, lastFour: event.target.value || null })}
              inputMode="numeric"
              maxLength={4}
              pattern="[0-9]{4}"
              title="Enter four digits"
              autoComplete="off"
              hint="Only these four, never the whole number."
            />
            <CardImageField value={card.image} onChange={(image) => setCard((current) => ({ ...current, image }))} />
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

/** What the Wallet will hold once saved: its balance moves with its Opening Balance. */
function balanceAfter(wallet: Wallet | undefined, openingBalance: Money | undefined): Money {
  if (!wallet) {
    return openingBalance ?? money(0);
  }
  return openingBalance === undefined ? wallet.balance : addMoney(wallet.balance, subtractMoney(openingBalance, wallet.openingBalance));
}
