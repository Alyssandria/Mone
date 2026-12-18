export function ScreenHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="pt-3.5">
      {subtitle ? <p className="text-[13px] text-ink-2">{subtitle}</p> : null}
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
    </header>
  );
}

export function ComingSoon({ what }: { what: string }) {
  return <p className="rounded-2xl bg-card p-6 text-center text-ink-2 shadow-sm">{what} will appear here.</p>;
}
