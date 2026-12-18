import type { ComponentProps, ReactNode } from "react";

export function Field({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <input
        {...input}
        className="rounded-xl border border-border bg-card px-3.5 py-3 text-base font-normal outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
      />
      {hint ? <span className="font-normal text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export function Button({ tone = "primary", ...button }: { tone?: "primary" | "quiet" } & ComponentProps<"button">) {
  const style = { primary: "bg-primary text-primary-foreground", quiet: "border border-border bg-card text-foreground hover:bg-background" }[tone];
  return (
    <button
      type="button"
      {...button}
      className={`rounded-xl px-4 py-3 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-60 ${style}`}
    />
  );
}

export function Notice({ tone, children }: { tone: "good" | "crit"; children: ReactNode }) {
  const style = { good: "bg-good-soft text-good-ink", crit: "bg-destructive/10 text-destructive" }[tone];
  return (
    <p role={tone === "crit" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm font-semibold ${style}`}>
      {children}
    </p>
  );
}
