import { useId, type ComponentProps } from "react";
import { Field, FieldDescription, FieldLabel } from "./ui/field";
import { NativeSelect } from "./ui/native-select";

/** A labeled select with an optional hint, tied together for screen readers. */
export function SelectField({ label, hint, ...select }: { label: string; hint?: string } & ComponentProps<"select">) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <Field>
      <FieldLabel htmlFor={id} className="font-semibold">
        {label}
      </FieldLabel>
      <NativeSelect id={id} aria-describedby={hint ? hintId : undefined} {...select} />
      {hint ? <FieldDescription id={hintId}>{hint}</FieldDescription> : null}
    </Field>
  );
}
