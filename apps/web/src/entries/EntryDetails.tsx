import { useQuery } from "@tanstack/react-query";
import { Alert } from "../components/ui/alert";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { AdjustmentSheet } from "./AdjustmentSheet";
import { EntrySheet } from "./EntrySheet";

/** Opens an entry to correct, explain or delete. A Transfer's fee opens its Transfer. */
export function EntryDetails({ id, onClose }: { id: string; onClose: () => void }) {
  const trpc = useTRPC();
  // Never kept after closing: the form starts from these details, so they can't be old ones.
  const entry = useQuery(trpc.entries.get.queryOptions({ id }, { gcTime: 0 }));

  if (entry.data?.kind === "balance_adjustment") {
    return <AdjustmentSheet entry={entry.data} onClose={onClose} />;
  }
  if (entry.data) {
    return <EntrySheet entry={entry.data} onClose={onClose} />;
  }
  if (!entry.isError) {
    return null;
  }
  return (
    <Sheet open onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle className="text-lg font-bold">Can't open this entry</SheetTitle>
        </SheetHeader>
        <Alert variant="destructive" className="mx-4 mb-5 w-auto">
          {errorMessage(entry.error)}
        </Alert>
      </SheetContent>
    </Sheet>
  );
}
