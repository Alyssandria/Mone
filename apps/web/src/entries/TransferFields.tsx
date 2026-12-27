import type { ReactNode, Ref } from "react";
import type { Category } from "../categories/category";
import { SelectField } from "../components/SelectField";
import { TextField } from "../components/TextField";
import type { Wallet } from "../wallets/wallet";
import { WalletSelect } from "../wallets/WalletSelect";
import { readFee } from "./amounts";
import { Missing } from "./Missing";

/** The part of a Transfer that other entries don't have, as picked and typed so far. */
export type TransferDraft = { fromId?: string; toId?: string | undefined; fee: string; feeCategoryId?: string };

type Props = {
  wallets: Wallet[];
  categories: Category[];
  value: TransferDraft;
  /** The Category picked for the fee, or its default. */
  feeCategoryId: string | undefined;
  onChange: (draft: TransferDraft) => void;
  feeInput: Ref<HTMLInputElement>;
  feeProblem: ReactNode;
  onLeave: () => void;
};

export function TransferFields({ wallets, categories, value, feeCategoryId, onChange, feeInput, feeProblem, onLeave }: Props) {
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
      {readFee(fee) === null ? null : (
        <FeeCategoryField
          categories={categories.filter((category) => category.kind === "expense")}
          value={feeCategoryId}
          onChange={(id) => onChange({ ...value, feeCategoryId: id })}
          onLeave={onLeave}
        />
      )}
    </>
  );
}

type FeeCategoryFieldProps = {
  categories: Category[];
  value: string | undefined;
  onChange: (id: string) => void;
  onLeave: () => void;
};

function FeeCategoryField({ categories, value, onChange, onLeave }: FeeCategoryFieldProps) {
  if (categories.length === 0) {
    return (
      <Missing to="/settings/categories" link="Add a category" onFollow={onLeave}>
        A fee needs an expense category, and you have none.
      </Missing>
    );
  }
  return (
    <SelectField label="Fee category" value={value ?? ""} onChange={(event) => onChange(event.target.value)} required>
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
    </SelectField>
  );
}
