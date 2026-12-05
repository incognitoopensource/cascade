"use client";

import { useActionState, useRef, useState } from "react";
import { createIncidentAction, type IncidentFormState } from "@/app/actions/incidents";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { SEVERITIES, SEVERITY_LABELS, URGENCIES, URGENCY_LABELS } from "@/lib/incident-meta";

export function NewIncidentDialog({
  teams,
  services,
}: {
  teams: Array<{ id: string; name: string }>;
  services: Array<{ id: string; name: string; teamId: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<IncidentFormState, FormData>(createIncidentAction, {});
  const [teamId, setTeamId] = useState(teams[0]?.id ?? "");
  const [serviceId, setServiceId] = useState("");
  const teamServices = services.filter((service) => service.teamId === teamId);

  return (
    <>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => dialogRef.current?.showModal()}
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
        </svg>
        New incident
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="new-incident-title"
        className="m-auto w-[min(560px,92vw)] rounded-2xl border border-mist-200 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-mist-200 px-6 py-4">
          <div>
            <h2 id="new-incident-title" className="text-[16px] font-semibold text-ink-900">
              Declare an incident
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-600/70">
              New incidents start as <strong>Triggered</strong>.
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
          <div>
            <label htmlFor="incident-title" className="label">Title</label>
            <input
              id="incident-title"
              name="title"
              required
              placeholder="e.g. Elevated checkout error rate"
              className="field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor="incident-team" className="label">Workspace</label>
              <select
                id="incident-team"
                name="teamId"
                className="field"
                value={teamId}
                onChange={(event) => {
                  setTeamId(event.target.value);
                  setServiceId("");
                }}
              >
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="incident-severity" className="label">Severity</label>
              <select id="incident-severity" name="severity" className="field" defaultValue="SEV3">
                {SEVERITIES.map((severity) => (
                  <option key={severity} value={severity}>
                    {SEVERITY_LABELS[severity]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="incident-urgency" className="label">Urgency</label>
              <select id="incident-urgency" name="urgency" className="field" defaultValue="HIGH">
                {URGENCIES.map((urgency) => (
                  <option key={urgency} value={urgency}>
                    {URGENCY_LABELS[urgency]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="incident-service" className="label">
              Service <span className="font-normal text-ink-600/60">(optional)</span>
            </label>
            <select
              id="incident-service"
              name="serviceId"
              className="field"
              value={serviceId}
              onChange={(event) => setServiceId(event.target.value)}
              disabled={teamServices.length === 0}
            >
              <option value="">
                {teamServices.length === 0 ? "No services in this workspace" : "No service"}
              </option>
              {teamServices.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
            <p className="hint">Links the incident to a service on your status pages.</p>
          </div>

          <div>
            <label htmlFor="incident-description" className="label">
              Description <span className="font-normal text-ink-600/60">(optional)</span>
            </label>
            <textarea
              id="incident-description"
              name="description"
              rows={3}
              placeholder="What is happening, where, and since when?"
              className="field h-auto py-2.5"
            />
          </div>

          {state.error ? <ErrorNote message={state.error} /> : null}

          <div className="flex justify-end gap-2 border-t border-mist-200 pt-4">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="btn btn-ghost"
            >
              Cancel
            </button>
            <SubmitButton pendingLabel="Declaring…" className="btn btn-primary">
              Declare incident
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
