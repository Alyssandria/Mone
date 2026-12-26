import { useId, type ComponentProps } from "react";
import { Field, FieldDescription, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";

/** A labeled text input with an optional hint, tied together for screen readers. */
export function TextField({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<"input">) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <Field>
      <FieldLabel htmlFor={id} className="font-semibold">
        {label}
      </FieldLabel>
      <Input id={id} aria-describedby={hint ? hintId : undefined} {...input} />
      {hint ? <FieldDescription id={hintId}>{hint}</FieldDescription> : null}
    </Field>
  );
}
