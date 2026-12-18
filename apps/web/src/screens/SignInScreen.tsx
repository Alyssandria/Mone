import { useMutation } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { errorMessage, useSessionActions } from "../session";
import { useTRPC } from "../trpc";
import { Button, Field, Notice } from "../ui/form";

export function SignInScreen() {
  const trpc = useTRPC();
  const session = useSessionActions();
  const login = useMutation(trpc.auth.login.mutationOptions({ onSuccess: session.refresh }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ email: String(form.get("email")), password: String(form.get("password")) });
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-5 py-10">
      <div>
        <p className="text-xl font-extrabold tracking-tight">mone</p>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Sign in</h1>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Email" name="email" type="email" autoComplete="username" required autoFocus />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {login.isError ? <Notice tone="crit">{errorMessage(login.error)}</Notice> : null}
        <Button type="submit" disabled={login.isPending}>
          {login.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </main>
  );
}
