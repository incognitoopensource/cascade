"use client";

import { useActionState, useState } from "react";
import { signUpAction, type AuthState } from "@/app/actions/auth";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const steps = ["Account", "Workspace", "Review"];

function slugPreview(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug || "workspace";
}

export function SignUpForm({
  inviteToken,
  initialEmail = "",
}: {
  inviteToken?: string;
  initialEmail?: string;
}) {
  const [state, action] = useActionState<AuthState, FormData>(signUpAction, {});
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({
    name: "",
    email: initialEmail,
    password: "",
    teamName: "",
  });
  const [localError, setLocalError] = useState<string | null>(null);

  function update(field: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function nextStep(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);

    if (step === 0) {
      if (values.name.trim().length < 2) return setLocalError("Tell us your name (2+ characters).");
      if (!emailPattern.test(values.email.trim())) return setLocalError("Enter a valid email address.");
      if (values.password.length < 8) return setLocalError("Password must be at least 8 characters.");
      setStep(1);
      return;
    }

    if (step === 1) {
      if (values.teamName.trim().length < 2) return setLocalError("Workspace name must be at least 2 characters.");
      setStep(2);
    }
  }

  const hiddenFields = (
    <>
      <input type="hidden" name="name" value={values.name} />
      <input type="hidden" name="email" value={values.email} />
      <input type="hidden" name="password" value={values.password} />
      <input type="hidden" name="teamName" value={values.teamName} />
      {inviteToken ? <input type="hidden" name="inviteToken" value={inviteToken} /> : null}
    </>
  );

  return (
    <div className="space-y-5">
      <ol className="flex items-center gap-2" aria-label="Signup progress">
        {steps.map((label, index) => {
          const active = index === step;
          const done = index < step;
          return (
            <li key={label} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  done
                    ? "bg-brand-600 text-white"
                    : active
                      ? "bg-brand-500 text-white ring-4 ring-brand-500/15"
                      : "bg-mist-200 text-ink-600"
                }`}
              >
                {done ? "✓" : index + 1}
              </span>
              <span className={`text-[11px] font-medium ${active ? "text-ink-900" : "text-ink-600/70"}`}>{label}</span>
              {index < steps.length - 1 ? <span className="h-px flex-1 bg-mist-200" /> : null}
            </li>
          );
        })}
      </ol>

      {inviteToken ? (
        <div className="rounded-xl border border-ember-500/30 bg-ember-500/10 px-3.5 py-2.5 text-[13px] text-amber-800">
          You were invited to a workspace. Create your account first — the invite is applied right after.
        </div>
      ) : null}

      {step < 2 ? (
        <form onSubmit={nextStep} className="space-y-4" noValidate>
          {step === 0 ? (
            <>
              <div>
                <label htmlFor="name" className="label">Your name</label>
                <input
                  id="name"
                  value={values.name}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="Alex Rivera"
                  autoComplete="name"
                  className="field"
                  autoFocus
                />
              </div>
              <div>
                <label htmlFor="signup-email" className="label">Work email</label>
                <input
                  id="signup-email"
                  type="email"
                  value={values.email}
                  onChange={(event) => update("email", event.target.value)}
                  placeholder="you@company.com"
                  autoComplete="email"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="signup-password" className="label">Password</label>
                <input
                  id="signup-password"
                  type="password"
                  value={values.password}
                  onChange={(event) => update("password", event.target.value)}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className="field"
                />
                <p className="hint">Stored locally as a scrypt hash in your SQLite file.</p>
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="teamName" className="label">Workspace name</label>
                <input
                  id="teamName"
                  value={values.teamName}
                  onChange={(event) => update("teamName", event.target.value)}
                  placeholder="Platform Reliability"
                  className="field"
                  autoFocus
                />
                <p className="hint">
                  Your workspace address will be{" "}
                  <span className="font-mono text-ink-800">cascade.local/{slugPreview(values.teamName)}</span>
                </p>
              </div>
              <div className="rounded-xl border border-mist-200 bg-mist-50 px-3.5 py-3 text-[13px] leading-relaxed text-ink-600">
                You become the workspace <strong className="text-ink-900">Admin</strong>. You can invite
                teammates right after setup — invites are local links, no email leaves this machine.
              </div>
            </>
          )}

          {localError ? <ErrorNote message={localError} /> : null}

          <div className="flex gap-2">
            {step === 1 ? (
              <button type="button" onClick={() => setStep(0)} className="btn btn-ghost flex-1">
                Back
              </button>
            ) : null}
            <button type="submit" className="btn btn-primary flex-1">
              Continue
            </button>
          </div>
        </form>
      ) : (
        <form action={action} className="space-y-4">
          {hiddenFields}
          <div className="rounded-xl border border-mist-200 bg-mist-50 p-4 text-sm">
            <dl className="space-y-2">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">Name</dt>
                <dd className="font-medium text-ink-900">{values.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">Email</dt>
                <dd className="truncate font-medium text-ink-900">{values.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-600">Workspace</dt>
                <dd className="font-medium text-ink-900">{values.teamName}</dd>
              </div>
            </dl>
          </div>

          {state.error ? <ErrorNote message={state.error} /> : null}

          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(1)} className="btn btn-ghost flex-1">
              Back
            </button>
            <SubmitButton pendingLabel="Creating…" className="btn btn-primary flex-1">
              Create account
            </SubmitButton>
          </div>
          <p className="hint text-center">
            Everything is stored in <span className="font-mono">prisma/dev.db</span> on this machine.
          </p>
        </form>
      )}
    </div>
  );
}
