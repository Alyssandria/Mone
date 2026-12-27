import { formatPesos } from "@mone/core";
import { ArrowRightLeft } from "lucide-react";
import { CategoryIcon } from "../categories/CategoryIcon";
import { CardSwatch } from "../wallets/WalletCard";
import type { ActivityEntry } from "./activity";

function describe({ note, wallet, toWallet, category, transferId }: ActivityEntry) {
  if (toWallet) {
    return { title: `${wallet.name} → ${toWallet.name}`, detail: note ? `Transfer · ${note}` : "Transfer" };
  }
  const name = category?.name ?? "";
  if (transferId) {
    return { title: "Transfer fee", detail: name };
  }
  return { title: note ?? name, detail: name };
}

const AMOUNTS = {
  expense: { sign: "−", color: "" },
  income: { sign: "+", color: "text-good-ink" },
  // Neither spent nor earned, so it has no sign.
  transfer: { sign: "", color: "text-muted-foreground" },
};

export function EntryRow({ entry, onOpen }: { entry: ActivityEntry; onOpen: (id: string) => void }) {
  const { title, detail } = describe(entry);
  const { sign, color } = AMOUNTS[entry.kind];
  return (
    <button type="button" onClick={() => onOpen(entry.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-background">
      {entry.category ? (
        <CategoryIcon category={entry.category} />
      ) : (
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
          <ArrowRightLeft size={20} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{title}</span>
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span className="truncate">{detail}</span>
          {entry.toWallet ? null : (
            <>
              <CardSwatch style={entry.wallet.cardStyle} className="h-3 w-4.5 rounded-[3px]" />
              <span className="truncate">{entry.wallet.name}</span>
            </>
          )}
        </span>
      </span>
      <span className={`font-semibold tabular-nums ${color}`}>
        {sign}
        {formatPesos(entry.amount)}
      </span>
    </button>
  );
}
