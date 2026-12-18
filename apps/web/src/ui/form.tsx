import type { ComponentProps, ReactNode } from "react";

export function Field({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <input
        {...input}
        className="rounded-xl border border-line bg-card px-3.5 py-3 text-base font-normal outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
      />
      {hint ? <span className="font-normal text-ink-2">{hint}</span> : null}
    </label>
  );
}

export function Button({ tone = "primary", ...button }: { tone?: "primary" | "quiet" } & ComponentProps<"button">) {
  const style = { primary: "bg-accent text-white", quiet: "border border-line bg-card text-ink hover:bg-bg" }[tone];
  return (
    <button
      type="button"
      {...button}
      className={`rounded-xl px-4 py-3 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-60 ${style}`}
    />
  );
}

export function Notice({ tone, children }: { tone: "good" | "crit"; children: ReactNode }) {
  const style = { good: "bg-good-soft text-good-ink", crit: "bg-crit-soft text-crit-ink" }[tone];
  return (
    <p role={tone === "crit" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm font-semibold ${style}`}>
      {children}
    </p>
  );
}
