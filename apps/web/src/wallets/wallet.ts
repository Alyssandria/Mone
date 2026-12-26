import type { inferOutput } from "@trpc/tanstack-react-query";
import type { useTRPC } from "../trpc";

export type WalletList = inferOutput<ReturnType<typeof useTRPC>["wallets"]["list"]>;
export type Wallet = WalletList["wallets"][number];
export type Card = Wallet["card"];
