"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signInAction, type AuthState } from "@/app/actions/auth";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignInForm({ next }: { next?: string }) {
  const [state, action] = useActionState<AuthState, FormData>(signInAction, {});
  const [step, setStep] = useState<"email" | "password">("email");
  const [email, setEmail] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  function continueWithEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!emailPattern.test(email.trim())) {
      setLocalError("Enter a valid email address.");
      return;
    }
    setLocalError(null);
    setStep("password");
  }

  if (step === "email") {
    return (
      <form onSubmit={continueWithEmail} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="label">
            Work email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            className="field"
          />
          <p className="hint">
            We&apos;ll check whether this workspace uses a local password or a demo account.
          </p>
        </div>

        {localError ? <ErrorNote message={localError} /> : null}
        {state.error && step === "email" ? <ErrorNote message={state.error} /> : null}

        <button type="submit" className="btn btn-primary w-full">
          Continue
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </form>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="email" value={email} />
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <div className="rounded-xl border border-mist-200 bg-mist-50 px-3.5 py-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="truncate font-medium text-ink-800">{email}</span>
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setLocalError(null);
            }}
            className="shrink-0 text-xs font-semibold text-brand-600 hover:text-brand-500"
          >
            Change
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="label">
            Password
          </label>
          <Link href="/forgot-password" className="mb-1.5 text-xs font-medium text-brand-600 hover:text-brand-500">
            Forgot password?
          </Link>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          placeholder="Your local password"
          className="field"
        />
      </div>

      {state.error ? <ErrorNote message={state.error} /> : null}

      <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
    </form>
  );
}
