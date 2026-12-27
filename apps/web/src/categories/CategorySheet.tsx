import { MAX_CATEGORY_NAME_LENGTH, isEmoji, type CategoryColor, type CategoryKind } from "@mone/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { errorMessage } from "../session";
import { useTRPC } from "../trpc";
import { ColorPicker } from "./ColorPicker";
import type { Category } from "./category";

/** Adds a Category of the given kind, or edits and archives the one given. */
export function CategorySheet({ kind, category, onClose }: { kind: CategoryKind; category?: Category; onClose: () => void }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const onSuccess = async () => {
    await queryClient.invalidateQueries(trpc.categories.pathFilter());
    onClose();
  };
  const create = useMutation(trpc.categories.create.mutationOptions({ onSuccess }));
  const update = useMutation(trpc.categories.update.mutationOptions({ onSuccess }));
  const save = category ? update : create;
  const [color, setColor] = useState<CategoryColor>(category?.color ?? "blue");
  const [badEmoji, setBadEmoji] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const emoji = String(form.get("emoji")).trim();
    setBadEmoji(!isEmoji(emoji));
    if (!isEmoji(emoji)) {
      return;
    }
    const details = { name: String(form.get("name")), emoji, color };
    if (category) {
      update.mutate({ id: category.id, ...details });
    } else {
      create.mutate({ kind, ...details });
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <SheetContent side="bottom">
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg font-bold">
            {category ? "Edit" : "Add"} {kind} category
          </SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4 pb-8">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <TextField
              label="Name"
              name="name"
              defaultValue={category?.name}
              maxLength={MAX_CATEGORY_NAME_LENGTH}
              pattern=".*\S.*"
              title="Enter a name"
              autoComplete="off"
              required
            />
            <TextField
              label="Emoji"
              name="emoji"
              defaultValue={category?.emoji}
              autoComplete="off"
              hint="One emoji. On a laptop, press Windows + . or Control + Command + Space."
              required
            />
            <ColorPicker value={color} onChange={setColor} />
            {badEmoji ? <Alert variant="destructive">Enter one emoji, such as ☕.</Alert> : null}
            {save.isError ? <Alert variant="destructive">{errorMessage(save.error)}</Alert> : null}
            <Button type="submit" size="xl" disabled={save.isPending}>
              {category ? "Save changes" : "Add category"}
            </Button>
          </form>
          {category ? <ArchiveCategory category={category} onArchived={onSuccess} /> : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Archives without asking first: nothing is lost, and it can be restored from the same screen. */
function ArchiveCategory({ category, onArchived }: { category: Category; onArchived: () => Promise<void> }) {
  const trpc = useTRPC();
  const archive = useMutation(trpc.categories.archive.mutationOptions({ onSuccess: onArchived }));

  return (
    <div className="flex flex-col gap-2">
      {archive.isError ? <Alert variant="destructive">{errorMessage(archive.error)}</Alert> : null}
      <Button variant="outline" size="xl" disabled={archive.isPending} onClick={() => archive.mutate({ id: category.id })}>
        Archive category
      </Button>
      <p className="text-sm text-muted-foreground">Entries already in it keep it. You can restore it any time.</p>
    </div>
  );
}
