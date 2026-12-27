import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The browser's own select, which opens the phone's picker. */
export function NativeSelect({ className, ...select }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-12 w-full min-w-0 rounded-xl border border-input bg-card px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
      {...select}
    />
  );
}
