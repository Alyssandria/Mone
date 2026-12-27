import { EXPLAINED_KIND, formatPesos } from "@mone/core";
import { matchQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { formatDay } from "../dates";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { CategoryGrid } from "./CategoryGrid";
import { DeleteEntry } from "./DeleteEntry";
import type { Adjustment } from "./entry";
import { Missing } from "./Missing";

/** Shows a Balance Adjustment, to explain with a Category, delete, or close and leave as it is. */
export function AdjustmentSheet({ entry, onClose }: { entry: Adjustment; onClose: () => void }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [categoryId, setCategoryId] = useState<string>();
  const walletList = useQuery(trpc.wallets.list.queryOptions());
  const categoryList = useQuery(trpc.categories.list.queryOptions());
  const onSuccess = async () => {
    // As in EntrySheet: everything on screen reloads, except the entry open here, which may be gone.
    const opened = trpc.entries.get.queryFilter();
    await queryClient.invalidateQueries({ predicate: (query) => !matchQuery(opened, query) });
    onClose();
  };
  const convert = useMutation(trpc.entries.convertAdjustment.mutationOptions({ onSuccess }));
  const remove = useMutation(trpc.entries.delete.mutationOptions({ onSuccess }));
  const isSaving = convert.isPending || remove.isPending;
  const error = convert.error ?? remove.error ?? categoryList.error;

  const kind = EXPLAINED_KIND[entry.direction];
  const categories = categoryList.data?.categories.filter((category) => category.kind === kind);
  const wallets = walletList.data && [...walletList.data.wallets, ...walletList.data.archived];
  const walletName = wallets?.find((wallet) => wallet.id === entry.walletId)?.name ?? "this wallet";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    remove.reset();
    if (categoryId) {
      convert.mutate({ id: entry.id, categoryId });
    }
  }

  return (
    <Sheet open onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent side="bottom">
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg font-bold">Balance adjustment</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="flex flex-col gap-4 px-4">
          <div>
            <p className="text-2xl font-bold tabular-nums">
              {formatPesos(entry.amount)} {entry.direction}
            </p>
            <p className="text-sm text-muted-foreground">
              Found in {walletName} on {formatDay(entry.date)}.
            </p>
          </div>
          <p className="text-sm">
            Remember what it was? Pick a category to count it as {kind === "expense" ? "an expense" : "income"}. If not, you can leave it
            as it is.
          </p>
          {categories?.length === 0 ? (
            <Missing to="/settings/categories" link="Add a category" onFollow={onClose}>
              You have no {kind} categories.
            </Missing>
          ) : null}
          {categories?.length ? <CategoryGrid categories={categories} value={categoryId} onChange={setCategoryId} /> : null}
          {error ? <Alert variant="destructive">{errorMessage(error)}</Alert> : null}
          <DeleteEntry
            disabled={isSaving}
            onDelete={() => {
              convert.reset();
              remove.mutate({ id: entry.id });
            }}
          />
          {/* Always in view, as in EntrySheet. */}
          <div className="sticky bottom-0 -mx-4 bg-popover px-4 pt-2 pb-5">
            <Button type="submit" size="xl" className="w-full" disabled={isSaving || !categoryId}>
              Save as {kind}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
