import { defaultFeeCategory } from "@mone/core";
import { useId, type ReactNode, type Ref } from "react";
import type { Category } from "../categories/category";
import { TextField } from "../components/TextField";
import { Field, FieldLabel } from "../components/ui/field";
import { NativeSelect } from "../components/ui/native-select";
import type { Wallet } from "../wallets/wallet";
import { WalletSelect } from "../wallets/WalletSelect";

/** The part of a Transfer that other entries don't have, as picked and typed so far. */
export type TransferDraft = { fromId?: string; toId?: string | undefined; fee: string; feeCategoryId?: string };

type Props = {
  wallets: Wallet[];
  categories: Category[];
  value: TransferDraft;
  onChange: (draft: TransferDraft) => void;
  feeInput: Ref<HTMLInputElement>;
  feeProblem: ReactNode;
};

export function TransferFields({ wallets, categories, value, onChange, feeInput, feeProblem }: Props) {
  const { fromId, toId, fee } = value;

  function pickFrom(id: string) {
    // Picking the other side's Wallet turns the Transfer around.
    onChange({ ...value, fromId: id, toId: id === toId ? fromId : toId });
  }

  return (
    <>
      <WalletSelect label="From" wallets={wallets} value={fromId} onChange={pickFrom} />
      <WalletSelect
        label="To"
        wallets={wallets.filter((wallet) => wallet.id !== fromId)}
        value={toId}
        onChange={(id) => onChange({ ...value, toId: id })}
      />
      <TextField
        ref={feeInput}
        label="Fee (optional)"
        hint="Recorded as an expense from the same wallet."
        value={fee}
        onChange={(event) => onChange({ ...value, fee: event.target.value })}
        inputMode="decimal"
        placeholder="₱0.00"
        autoComplete="off"
      />
      {feeProblem}
      {fee.trim() ? (
        <FeeCategoryField
          categories={categories.filter((category) => category.kind === "expense")}
          value={value.feeCategoryId ?? defaultFeeCategory(categories)?.id}
          onChange={(id) => onChange({ ...value, feeCategoryId: id })}
        />
      ) : null}
    </>
  );
}

type FeeCategoryFieldProps = { categories: Category[]; value: string | undefined; onChange: (id: string) => void };

function FeeCategoryField({ categories, value, onChange }: FeeCategoryFieldProps) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id} className="font-semibold">
        Fee category
      </FieldLabel>
      <NativeSelect id={id} value={value ?? ""} onChange={(event) => onChange(event.target.value)} required>
        {value === undefined ? (
          <option value="" disabled>
            Choose a category
          </option>
        ) : null}
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.emoji} {category.name}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}
