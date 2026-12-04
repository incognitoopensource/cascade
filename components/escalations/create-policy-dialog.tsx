"use client";

import { useActionState, useRef } from "react";
import { createPolicyAction, type PolicyFormState } from "@/app/actions/escalations";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function CreatePolicyDialog({ teams }: { teams: Array<{ id: string; name: string }> }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<PolicyFormState, FormData>(createPolicyAction, {});

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.showModal()}>
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
        </svg>
        New policy
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="new-policy-title"
        className="m-auto w-[min(540px,92vw)] rounded-2xl border border-mist-200 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-mist-200 px-6 py-4">
          <div>
            <h2 id="new-policy-title" className="text-[16px] font-semibold text-ink-900">
              New escalation policy
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-600/70">Add levels after creating it.</p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
            className="rounded-lg p-1.5 text-ink-600/60 hover:bg-mist-100 hover:text-ink-900"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        <form action={action} className="space-y-4 px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="policy-name" className="label">Policy name</label>
              <input id="policy-name" name="name" placeholder="Core platform escalation" className="field" />
            </div>
            <div>
              <label htmlFor="policy-team" className="label">Workspace</label>
              <select id="policy-team" name="teamId" className="field" defaultValue={teams[0]?.id}>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="policy-description" className="label">
              Description <span className="font-normal text-ink-600/60">(optional)</span>
            </label>
            <input
              id="policy-description"
              name="description"
              placeholder="What this policy covers"
              className="field"
            />
          </div>

          <div>
            <label htmlFor="policy-repeat" className="label">If no one acknowledges, repeat</label>
            <select id="policy-repeat" name="repeatCount" className="field" defaultValue="0">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
                <option key={count} value={count}>
                  {count === 0 ? "Do not repeat" : `${count} more ${count === 1 ? "time" : "times"}`}
                </option>
              ))}
            </select>
            <p className="hint">A policy can repeat up to nine times.</p>
          </div>

          {state.error ? <ErrorNote message={state.error} /> : null}

          <div className="flex justify-end gap-2 border-t border-mist-200 pt-4">
            <button type="button" onClick={() => dialogRef.current?.close()} className="btn btn-ghost">
              Cancel
            </button>
            <SubmitButton pendingLabel="Creating…" className="btn btn-primary">
              Create policy
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
