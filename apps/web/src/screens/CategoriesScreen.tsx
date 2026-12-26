import type { CategoryKind } from "@mone/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { CategoryIcon } from "../categories/CategoryIcon";
import { CategorySheet } from "../categories/CategorySheet";
import type { Category } from "../categories/category";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { ScreenHeader } from "./ScreenHeader";

type OpenSheet = { kind: CategoryKind; category?: Category };

export function CategoriesScreen() {
  const trpc = useTRPC();
  const list = useQuery(trpc.categories.list.queryOptions());
  const [sheet, setSheet] = useState<OpenSheet>();

  return (
    <>
      <div>
        <Link to="/settings" className="-ml-1 inline-flex items-center gap-0.5 pt-3 font-semibold text-primary">
          <ChevronLeft size={18} aria-hidden /> Settings
        </Link>
        <ScreenHeader title="Categories" />
      </div>
      {list.isPending ? <p className="p-6 text-center text-muted-foreground">Loading your categories…</p> : null}
      {list.isError ? (
        <>
          <Alert variant="destructive">{errorMessage(list.error)}</Alert>
          <Button variant="outline" size="xl" onClick={() => list.refetch()}>
            Try again
          </Button>
        </>
      ) : null}
      {list.data ? (
        <>
          <div className="grid items-start gap-4 min-[900px]:grid-cols-2">
            <Kind kind="expense" title="Expenses" categories={list.data.categories} onOpen={setSheet} />
            <Kind kind="income" title="Income" categories={list.data.categories} onOpen={setSheet} />
          </div>
          {list.data.archived.length > 0 ? <Archived categories={list.data.archived} /> : null}
        </>
      ) : null}
      {sheet ? <CategorySheet {...sheet} onClose={() => setSheet(undefined)} /> : null}
    </>
  );
}

type KindProps = { kind: CategoryKind; title: string; categories: Category[]; onOpen: (sheet: OpenSheet) => void };

function Kind({ kind, title, categories, onOpen }: KindProps) {
  return (
    <section aria-label={title} className="overflow-hidden rounded-2xl bg-card shadow-sm">
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
        <h2 className="text-lg font-bold">{title}</h2>
        <Button variant="link" className="px-0 text-base font-semibold" aria-label={`Add ${kind} category`} onClick={() => onOpen({ kind })}>
          <Plus className="size-4.5" aria-hidden /> Add
        </Button>
      </div>
      <ul className="divide-y divide-border">
        {categories
          .filter((category) => category.kind === kind)
          .map((category) => (
            <li key={category.id}>
              <button
                type="button"
                onClick={() => onOpen({ kind, category })}
                className="flex w-full items-center gap-3 px-5 py-2.5 text-left hover:bg-background"
              >
                <CategoryIcon category={category} />
                <span className="min-w-0 flex-1 truncate font-semibold">{category.name}</span>
                <ChevronRight size={18} className="text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
      </ul>
    </section>
  );
}

function Archived({ categories }: { categories: Category[] }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const restore = useMutation(
    trpc.categories.restore.mutationOptions({ onSuccess: () => queryClient.invalidateQueries(trpc.categories.pathFilter()) }),
  );

  return (
    <details className="rounded-2xl bg-card px-5 py-4 shadow-sm">
      <summary className="cursor-pointer font-semibold text-muted-foreground">Archived ({categories.length})</summary>
      <ul className="mt-2 divide-y divide-border">
        {categories.map((category) => (
          <li key={category.id} className="flex items-center gap-3 py-2.5">
            <CategoryIcon category={category} />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{category.name}</span>
              <span className="block text-sm text-muted-foreground">{category.kind === "expense" ? "Expense" : "Income"}</span>
            </span>
            <Button
              variant="link"
              className="text-base font-semibold"
              aria-label={`Restore ${category.name}`}
              disabled={restore.isPending}
              onClick={() => restore.mutate({ id: category.id })}
            >
              Restore
            </Button>
          </li>
        ))}
      </ul>
      {restore.isError ? <Alert variant="destructive">{errorMessage(restore.error)}</Alert> : null}
    </details>
  );
}
