import { useQuery } from "@tanstack/react-query";
import { Settings } from "lucide-react";
import { Link } from "react-router";
import { useTRPC } from "../trpc";
import { ComingSoon, ScreenHeader } from "./ScreenHeader";

export function HomeScreen() {
  return (
    <>
      <ScreenHeader
        title="Home"
        action={
          <Link to="/settings" aria-label="Settings" className="rounded-lg p-2 text-muted-foreground min-[900px]:hidden">
            <Settings size={22} aria-hidden />
          </Link>
        }
      />
      <ConnectionStatus />
      <ComingSoon what="Your wallets and Safe to Spend" />
    </>
  );
}

/** Walking-skeleton check: proves browser → proxy → API → database works end to end. */
function ConnectionStatus() {
  const trpc = useTRPC();
  const ping = useQuery(trpc.health.ping.queryOptions());

  if (ping.isPending) {
    return <StatusLine tone="muted">Checking the connection…</StatusLine>;
  }
  if (ping.isError) {
    return <StatusLine tone="crit">Can't reach the API. Is it running (pnpm dev)?</StatusLine>;
  }
  return (
    <StatusLine tone="good">
      API connected · Database {ping.data.database} · Today: {ping.data.today}
    </StatusLine>
  );
}

function StatusLine({ tone, children }: { tone: "muted" | "good" | "crit"; children: React.ReactNode }) {
  const style = { muted: "bg-card text-muted-foreground", good: "bg-good-soft text-good-ink", crit: "bg-destructive/10 text-destructive" }[tone];
  return <p role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${style}`}>{children}</p>;
}
