"use client";

import { useActionState } from "react";
import { createTeamAction, type TeamFormState } from "@/app/actions/team";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function CreateTeamForm() {
  const [state, action] = useActionState<TeamFormState, FormData>(createTeamAction, {});

  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="team-name" className="label">Workspace name</label>
        <input id="team-name" name="name" placeholder="e.g. Core Platform" className="field" />
      </div>
      <div>
        <label htmlFor="team-description" className="label">
          Description <span className="font-normal text-ink-600/60">(optional)</span>
        </label>
        <input
          id="team-description"
          name="description"
          placeholder="What this team owns"
          className="field"
        />
      </div>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <SubmitButton pendingLabel="Creating…">Create workspace</SubmitButton>
    </form>
  );
}
