import { CARD_INKS, cardColors, cardInk, formatPesos, type CardStyle } from "@mone/core";
import type { Wallet } from "./wallet";

function cardBackground(style: CardStyle): string {
  const [from, to] = cardColors(style);
  return `linear-gradient(135deg, ${from}, ${to})`;
}

/** A Wallet drawn like a bank card. */
export function WalletCard({ wallet }: { wallet: Pick<Wallet, "name" | "balance" | "savings" | "card"> }) {
  const { style, name, lastFour, image } = wallet.card;
  return (
    <span
      className="flex aspect-[1.7] w-full flex-col justify-between rounded-2xl p-4 text-left shadow-md select-none"
      style={{ background: cardBackground(style), color: CARD_INKS[cardInk(style)] }}
    >
      <span className="flex items-start gap-3">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-bold">{wallet.name || "Wallet name"}</span>
          {wallet.savings ? <span className="block text-xs">Savings</span> : null}
        </span>
        {image ? <img src={image} alt="" draggable={false} className="size-9 shrink-0 rounded-md object-contain" /> : null}
      </span>
      <span>
        <span className="block truncate text-xl font-bold tracking-tight tabular-nums">{formatPesos(wallet.balance)}</span>
        <span className="flex min-h-5 justify-between gap-3 text-sm">
          <span className="truncate">{name}</span>
          {lastFour ? (
            <span className="shrink-0 tabular-nums" aria-label={`ending in ${lastFour}`}>
              •••• {lastFour}
            </span>
          ) : null}
        </span>
      </span>
    </span>
  );
}

/** A tiny blank card in a style's colors. Decorative: always show the name beside it. */
export function CardSwatch({ style, className }: { style: CardStyle; className: string }) {
  return <span aria-hidden className={`block shrink-0 rounded-md ${className}`} style={{ background: cardBackground(style) }} />;
}
