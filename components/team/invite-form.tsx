"use client";

import { useActionState, useEffect, useState } from "react";
import { inviteAction, type TeamFormState } from "@/app/actions/team";
import { CopyField } from "@/components/ui/copy-field";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { ROLES, ROLE_LABELS } from "@/lib/roles";

export function InviteForm({ teamId, slug }: { teamId: string; slug: string }) {
  const [state, action] = useActionState<TeamFormState, FormData>(inviteAction, {});
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  return (
    <div className="space-y-4">
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_150px_auto] sm:items-end">
        <input type="hidden" name="teamId" value={teamId} />
        <input type="hidden" name="slug" value={slug} />
        <div>
          <label htmlFor="invite-email" className="label">Teammate email</label>
          <input
            id="invite-email"
            name="email"
            type="email"
            placeholder="teammate@company.com"
            className="field"
          />
        </div>
        <div>
          <label htmlFor="invite-role" className="label">Role</label>
          <select id="invite-role" name="role" defaultValue="MEMBER" className="field">
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton pendingLabel="Inviting…" className="btn btn-primary">
          Invite
        </SubmitButton>
      </form>

      {state.error ? <ErrorNote message={state.error} /> : null}

      {state.inviteLink ? (
        <div className="space-y-2">
          <Notice tone="success">
            Invite created for {state.email}. Share this local link — no email is sent.
          </Notice>
          <CopyField label="Invite link" value={`${origin}${state.inviteLink}`} />
        </div>
      ) : null}
    </div>
  );
}
