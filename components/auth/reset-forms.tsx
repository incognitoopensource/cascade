"use client";

import { useActionState, useEffect, useState } from "react";
import { requestResetAction, resetPasswordAction, type AuthState } from "@/app/actions/auth";
import { CopyField } from "@/components/ui/copy-field";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function ResetRequestForm() {
  const [state, action] = useActionState<AuthState, FormData>(requestResetAction, {});
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <div>
          <label htmlFor="reset-email" className="label">Work email</label>
          <input
            id="reset-email"
            name="email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            className="field"
            autoFocus
          />
        </div>
        {state.error ? <ErrorNote message={state.error} /> : null}
        <SubmitButton pendingLabel="Generating link…">Generate reset link</SubmitButton>
      </form>

      {state.resetLink ? (
        <div className="space-y-3">
          <Notice tone="success">
            Reset link generated. No email is sent in this local demo — open the link below (it expires
            in one hour).
          </Notice>
          <CopyField label="Reset link" value={`${origin}${state.resetLink}`} />
        </div>
      ) : (
        <p className="hint">
          In this local demo the reset link is shown here and written to the server log instead of
          being emailed.
        </p>
      )}
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState<AuthState, FormData>(resetPasswordAction, {});

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="new-password" className="label">New password</label>
        <input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          className="field"
          autoFocus
        />
      </div>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <SubmitButton pendingLabel="Saving…">Set new password</SubmitButton>
      <p className="hint">Setting a new password signs out every other session for this account.</p>
    </form>
  );
}
