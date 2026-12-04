"use client";

import { useActionState } from "react";
import {
  testWebhookAction,
  type IntegrationFormState,
} from "@/app/actions/integrations";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

const SAMPLE = JSON.stringify(
  {
    title: "CPU saturation on web-01",
    severity: "critical",
    description: "CPU above 95% for 5 minutes.",
  },
  null,
  2,
);

export function TestWebhookForm({ integrationId }: { integrationId: string }) {
  const [state, action] = useActionState<IntegrationFormState, FormData>(testWebhookAction, {});

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="integrationId" value={integrationId} />
      <div>
        <label htmlFor="test-payload" className="label">Alert payload (JSON)</label>
        <textarea
          id="test-payload"
          name="payload"
          rows={7}
          defaultValue={SAMPLE}
          className="field h-auto font-mono text-[11.5px]"
        />
      </div>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <SubmitButton pendingLabel="Sending…" className="btn btn-primary h-9 px-4 text-[12px]">
        Send signed alert
      </SubmitButton>
      <p className="hint">
        The server signs this body with the integration secret, then runs signature verification and
        alert → incident mapping.
      </p>
    </form>
  );
}
