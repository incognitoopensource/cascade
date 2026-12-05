"use client";

import { useActionState, useRef } from "react";
import { createServiceAction, type ServiceFormState } from "@/app/actions/services";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function CreateServiceDialog({ teams }: { teams: Array<{ id: string; name: string }> }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<ServiceFormState, FormData>(createServiceAction, {});

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.showModal()}>
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
        </svg>
        New service
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="new-service-title"
        className="m-auto w-[min(520px,92vw)] rounded-2xl border border-mist-200 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-mist-200 px-6 py-4">
          <div>
            <h2 id="new-service-title" className="text-[16px] font-semibold text-ink-900">
              New service
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-600/70">
              Based on PagerDuty's service model — name, description and workspace.
            </p>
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
              <label htmlFor="service-name" className="label">Service name</label>
              <input
                id="service-name"
                name="name"
                placeholder="e.g. Checkout API"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="service-team" className="label">Workspace</label>
              <select id="service-team" name="teamId" className="field" defaultValue={teams[0]?.id}>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="service-description" className="label">
              Description <span className="font-normal text-ink-600/60">(optional)</span>
            </label>
            <textarea
              id="service-description"
              name="description"
              rows={3}
              placeholder="What this service does"
              className="field h-auto py-2.5"
            />
          </div>

          {state.error ? <ErrorNote message={state.error} /> : null}

          <div className="flex justify-end gap-2 border-t border-mist-200 pt-4">
            <button type="button" onClick={() => dialogRef.current?.close()} className="btn btn-ghost">
              Cancel
            </button>
            <SubmitButton pendingLabel="Creating…" className="btn btn-primary">
              Create service
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
