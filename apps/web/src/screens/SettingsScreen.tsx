import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@mone/core";
import { useMutation } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { TextField } from "../components/TextField";
import { Alert } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import { CutoffSettingsSection } from "../cutoffs/CutoffSettingsSection";
import { errorMessage, useSession, useSessionActions } from "../session";
import { useTRPC } from "../trpc";
import { ScreenHeader } from "./ScreenHeader";

export function SettingsScreen() {
  return (
    <>
      <ScreenHeader title="Settings" />
      <Link to="/settings/categories" className="flex items-center gap-3 rounded-2xl bg-card p-5 shadow-sm hover:bg-accent">
        <span className="flex-1">
          <span className="block text-lg font-bold">Categories</span>
          <span className="block text-muted-foreground">Names, emoji and colors for expenses and income</span>
        </span>
        <ChevronRight size={18} className="text-muted-foreground" aria-hidden />
      </Link>
      <div className="grid items-start gap-4 min-[900px]:grid-cols-2">
        <CutoffSettingsSection />
        <div className="grid gap-4">
          <Devices />
          <ChangePassword />
        </div>
      </div>
    </>
  );
}

function Devices() {
  const trpc = useTRPC();
  const { data: owner } = useSession();
  const session = useSessionActions();
  const logout = useMutation(trpc.auth.logout.mutationOptions({ onSuccess: session.forget }));
  const logoutAll = useMutation(trpc.auth.logoutAll.mutationOptions({ onSuccess: session.forget }));
  const busy = logout.isPending || logoutAll.isPending;
  const error = logout.error ?? logoutAll.error;

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-card p-5 shadow-sm">
      <h2 className="text-lg font-bold">Account</h2>
      <p className="text-muted-foreground">Signed in as {owner?.email}</p>
      <Button variant="outline" size="xl" disabled={busy} onClick={() => logout.mutate()}>
        Sign out
      </Button>
      <Button variant="outline" size="xl" disabled={busy} onClick={() => logoutAll.mutate()}>
        Sign out of all devices
      </Button>
      {error ? <Alert variant="destructive">{errorMessage(error)}</Alert> : null}
    </section>
  );
}

function ChangePassword() {
  const trpc = useTRPC();
  const { data: owner } = useSession();
  const change = useMutation(trpc.auth.changePassword.mutationOptions());
  const [mismatch, setMismatch] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const newPassword = String(form.get("new"));
    const matches = newPassword === form.get("again");
    setMismatch(!matches);
    change.reset();
    if (!matches) {
      return;
    }
    change.mutate({ currentPassword: String(form.get("current")), newPassword }, { onSuccess: () => element.reset() });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-sm">
      <h2 className="text-lg font-bold">Change password</h2>
      {/* Tells password managers which account this is for. */}
      <input type="text" name="username" autoComplete="username" value={owner?.email ?? ""} readOnly hidden />
      <TextField label="Current password" name="current" type="password" autoComplete="current-password" required />
      <TextField
        label="New password"
        name="new"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        maxLength={MAX_PASSWORD_LENGTH}
        hint={`At least ${MIN_PASSWORD_LENGTH} characters. Your other devices will be signed out.`}
        required
      />
      <TextField label="New password again" name="again" type="password" autoComplete="new-password" required />
      {mismatch ? <Alert variant="destructive">The new passwords don't match.</Alert> : null}
      {change.isError ? <Alert variant="destructive">{errorMessage(change.error)}</Alert> : null}
      {change.isSuccess ? <Alert variant="success" role="status">Password changed.</Alert> : null}
      <Button type="submit" size="xl" disabled={change.isPending}>
        Change password
      </Button>
    </form>
  );
}
