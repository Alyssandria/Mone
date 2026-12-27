import type { ReactNode } from "react";
import { Link } from "react-router";

/** Stands in for a choice that has nothing to choose from yet. */
export function Missing({ to, link, onFollow, children }: { to: string; link: string; onFollow: () => void; children: ReactNode }) {
  return (
    <p className="rounded-xl bg-muted p-4 text-sm">
      {children}{" "}
      <Link to={to} onClick={onFollow} className="font-semibold text-primary">
        {link}
      </Link>
    </p>
  );
}
