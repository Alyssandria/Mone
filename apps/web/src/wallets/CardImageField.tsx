import { useId, useState } from "react";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { Field, FieldDescription, FieldLabel } from "../components/ui/field";
import { Input } from "../components/ui/input";
import { CARD_IMAGE_TYPES, readCardImage } from "./cardImage";

/** Picks a small picture for a card, or removes the one it has. */
export function CardImageField({ value, onChange }: { value: string | null; onChange: (image: string | null) => void }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const [failed, setFailed] = useState(false);

  async function pick(file: File) {
    setFailed(false);
    try {
      onChange(await readCardImage(file));
    } catch {
      setFailed(true);
    }
  }

  return (
    <Field>
      <FieldLabel htmlFor={id} className="font-semibold">
        Picture (optional)
      </FieldLabel>
      <Input
        id={id}
        type="file"
        accept={CARD_IMAGE_TYPES}
        aria-describedby={hintId}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Cleared so the same file can be picked again after removing it.
          event.target.value = "";
          if (file) {
            void pick(file);
          }
        }}
      />
      <FieldDescription id={hintId}>Such as a logo. It's shrunk to fit the corner of the card.</FieldDescription>
      {failed ? <Alert variant="destructive">Mone couldn't use that file. Pick a PNG, JPEG or WebP picture.</Alert> : null}
      {value ? (
        <Button variant="outline" size="xl" onClick={() => onChange(null)}>
          Remove picture
        </Button>
      ) : null}
    </Field>
  );
}
