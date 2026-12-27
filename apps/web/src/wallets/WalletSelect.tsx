import { formatPesos } from "@mone/core";
import { useId } from "react";
import { Field, FieldLabel } from "../components/ui/field";
import { NativeSelect } from "../components/ui/native-select";
import type { Wallet } from "./wallet";

type Props = { label: string; wallets: Wallet[]; value: string | undefined; onChange: (id: string) => void; disabled?: boolean };

/** Picks a Wallet by name and balance. Asks for a choice while there's no value. */
export function WalletSelect({ label, wallets, value, onChange, disabled = false }: Props) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id} className="font-semibold">
        {label}
      </FieldLabel>
      <NativeSelect id={id} value={value ?? ""} onChange={(event) => onChange(event.target.value)} disabled={disabled} required>
        {value === undefined ? (
          <option value="" disabled>
            Choose a wallet
          </option>
        ) : null}
        {wallets.map((wallet) => (
          <option key={wallet.id} value={wallet.id}>
            {wallet.name} · {formatPesos(wallet.balance)}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}
