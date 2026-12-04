"use client";

import { useActionState, useRef, useState } from "react";
import { createScheduleAction, type ScheduleFormState } from "@/app/actions/schedules";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { ROTATIONS, ROTATION_LABELS, TIME_ZONES } from "@/lib/schedule-meta";

export function CreateScheduleDialog({ teams }: { teams: Array<{ id: string; name: string }> }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<ScheduleFormState, FormData>(createScheduleAction, {});
  const [rotation, setRotation] = useState("WEEKLY");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.showModal()}>
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
        </svg>
        New schedule
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="new-schedule-title"
        className="m-auto w-[min(560px,92vw)] rounded-2xl border border-mist-200 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-mist-200 px-6 py-4">
          <div>
            <h2 id="new-schedule-title" className="text-[16px] font-semibold text-ink-900">
              New on-call schedule
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-600/70">
              Add people after creating the rotation.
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
              <label htmlFor="schedule-name" className="label">Schedule name</label>
              <input id="schedule-name" name="name" placeholder="Core platform on-call" className="field" />
            </div>
            <div>
              <label htmlFor="schedule-team" className="label">Workspace</label>
              <select id="schedule-team" name="teamId" className="field" defaultValue={teams[0]?.id}>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="schedule-rotation" className="label">Rotation</label>
              <select
                id="schedule-rotation"
                name="rotation"
                className="field"
                value={rotation}
                onChange={(event) => setRotation(event.target.value)}
              >
                {ROTATIONS.map((option) => (
                  <option key={option} value={option}>
                    {ROTATION_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="schedule-timezone" className="label">Time zone</label>
              <select id="schedule-timezone" name="timezone" className="field" defaultValue="Asia/Kolkata">
                {TIME_ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {rotation === "CUSTOM" ? (
            <div>
              <label htmlFor="schedule-custom-days" className="label">Shift length (days)</label>
              <input
                id="schedule-custom-days"
                name="customDays"
                type="number"
                min={1}
                max={30}
                defaultValue={3}
                className="field"
              />
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="schedule-start" className="label">First shift starts</label>
              <input id="schedule-start" name="startDate" type="date" defaultValue={today} className="field" />
            </div>
            <div>
              <label htmlFor="schedule-handoff" className="label">Handoff time</label>
              <input
                id="schedule-handoff"
                name="handoffTime"
                type="time"
                defaultValue="09:00"
                className="field"
              />
            </div>
          </div>

          {state.error ? <ErrorNote message={state.error} /> : null}

          <div className="flex justify-end gap-2 border-t border-mist-200 pt-4">
            <button type="button" onClick={() => dialogRef.current?.close()} className="btn btn-ghost">
              Cancel
            </button>
            <SubmitButton pendingLabel="Creating…" className="btn btn-primary">
              Create schedule
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
