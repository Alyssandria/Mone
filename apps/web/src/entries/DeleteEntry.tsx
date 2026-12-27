import { useState } from "react";
import { Button } from "../components/ui/button";

/** Asks once more before deleting, since there's no way back. */
export function DeleteEntry({ disabled, onDelete }: { disabled: boolean; onDelete: () => void }) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <Button variant="link" className="self-center text-base font-semibold text-destructive" onClick={() => setAsking(true)}>
        Delete
      </Button>
    );
  }
  return (
    <div role="group" aria-label="Delete this entry" className="flex flex-col gap-3 rounded-xl bg-muted p-4">
      <p className="text-sm">Delete this entry for good? Balances change as if it was never logged.</p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" size="xl" onClick={() => setAsking(false)}>
          Keep it
        </Button>
        <Button variant="destructive" size="xl" disabled={disabled} onClick={onDelete}>
          Delete
        </Button>
      </div>
    </div>
  );
}
