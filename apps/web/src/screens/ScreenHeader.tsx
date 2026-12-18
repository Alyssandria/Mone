import type { ReactNode } from "react";

export function ScreenHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 pt-3.5">
      <div>
        {subtitle ? <p className="text-[13px] text-muted-foreground">{subtitle}</p> : null}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function ComingSoon({ what }: { what: string }) {
  return <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground shadow-sm">{what} will appear here.</p>;
}
