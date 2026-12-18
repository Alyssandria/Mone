import { formatPesos, type Money } from "@mone/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { Button, Notice } from "../ui/form";
import { WalletSheet } from "../wallets/WalletSheet";
import type { Wallet, WalletList } from "../wallets/wallet";
import { ScreenHeader } from "./ScreenHeader";

export function WalletsScreen() {
  const trpc = useTRPC();
  const list = useQuery(trpc.wallets.list.queryOptions());
  const [sheet, setSheet] = useState<"add" | Wallet>();

  return (
    <>
      <ScreenHeader
        title="Wallets"
        action={
          <button
            type="button"
            onClick={() => setSheet("add")}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-semibold text-primary"
          >
            <Plus size={18} aria-hidden /> Add wallet
          </button>
        }
      />
      {list.isPending ? <p className="p-6 text-center text-muted-foreground">Loading your wallets…</p> : null}
      {list.isError ? (
        <>
          <Notice tone="crit">{errorMessage(list.error)}</Notice>
          <Button tone="quiet" onClick={() => list.refetch()}>
            Try again
          </Button>
        </>
      ) : null}
      {list.data ? (
        <div className="grid items-start gap-4 min-[900px]:grid-cols-[1fr_2fr]">
          <Totals totals={list.data.totals} />
          <div className="flex flex-col gap-4">
            <Wallets wallets={list.data.wallets} onOpen={setSheet} />
            {list.data.archived.length > 0 ? <Archived wallets={list.data.archived} /> : null}
          </div>
        </div>
      ) : null}
      {sheet ? (
        <WalletSheet {...(sheet === "add" ? {} : { wallet: sheet })} onClose={() => setSheet(undefined)} />
      ) : null}
    </>
  );
}

function Totals({ totals }: { totals: WalletList["totals"] }) {
  return (
    <section aria-label="Total money" className="rounded-2xl bg-card p-5 shadow-sm">
      <p className="text-sm text-muted-foreground">Total money</p>
      <p className="text-3xl font-bold tracking-tight tabular-nums">
        <Amount value={totals.all} />
      </p>
      <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1.5 text-sm">
        <dt className="text-muted-foreground">Spendable</dt>
        <dd className="text-right font-semibold tabular-nums">
          <Amount value={totals.spendable} />
        </dd>
        <dt className="text-muted-foreground">Savings</dt>
        <dd className="text-right font-semibold tabular-nums">
          <Amount value={totals.savings} />
        </dd>
      </dl>
    </section>
  );
}

function Wallets({ wallets, onOpen }: { wallets: Wallet[]; onOpen: (wallet: Wallet) => void }) {
  if (wallets.length === 0) {
    return (
      <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground shadow-sm">
        Add a wallet for each place you keep money, such as a bank account, an e-wallet or cash.
      </p>
    );
  }
  return (
    <ul aria-label="Wallets" className="divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-sm">
      {wallets.map((wallet) => (
        <li key={wallet.id}>
          <button type="button" onClick={() => onOpen(wallet)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-background">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{wallet.name}</span>
              {wallet.balance < 0 ? (
                <span className="block text-sm text-destructive">Below zero. Update it to match what you really have.</span>
              ) : (
                <span className="block text-sm text-muted-foreground">{wallet.savings ? "Savings · not spendable" : "Spendable"}</span>
              )}
            </span>
            <span className="font-semibold tabular-nums">
              <Amount value={wallet.balance} />
            </span>
            <ChevronRight size={18} className="text-muted-foreground" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Archived({ wallets }: { wallets: Wallet[] }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const restore = useMutation(
    trpc.wallets.restore.mutationOptions({ onSuccess: () => queryClient.invalidateQueries(trpc.wallets.pathFilter()) }),
  );

  return (
    <details className="rounded-2xl bg-card px-5 py-4 shadow-sm">
      <summary className="cursor-pointer font-semibold text-muted-foreground">Archived ({wallets.length})</summary>
      <ul className="mt-2 divide-y divide-border">
        {wallets.map((wallet) => (
          <li key={wallet.id} className="flex items-center gap-3 py-3">
            <span className="min-w-0 flex-1 truncate">{wallet.name}</span>
            <span className="tabular-nums text-muted-foreground">
              <Amount value={wallet.balance} />
            </span>
            <button
              type="button"
              aria-label={`Restore ${wallet.name}`}
              disabled={restore.isPending}
              onClick={() => restore.mutate({ id: wallet.id })}
              className="rounded-lg px-2 py-1 font-semibold text-primary disabled:opacity-60"
            >
              Restore
            </button>
          </li>
        ))}
      </ul>
      {restore.isError ? <Notice tone="crit">{errorMessage(restore.error)}</Notice> : null}
    </details>
  );
}

function Amount({ value }: { value: Money }) {
  return <span className={value < 0 ? "text-destructive" : undefined}>{formatPesos(value)}</span>;
}
