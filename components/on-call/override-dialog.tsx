"use client";

import { useActionState, useRef } from "react";
import { createOverrideAction, type ScheduleFormState } from "@/app/actions/schedules";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function OverrideDialog({
  scheduleId,
  members,
}: {
  scheduleId: string;
  members: Array<{ id: string; name: string }>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<ScheduleFormState, FormData>(createOverrideAction, {});
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <button type="button" className="btn btn-ghost h-8 px-2.5 text-[11.5px]" onClick={() => dialogRef.current?.showModal()}>
        Schedule an override
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="override-title"
        className="m-auto w-[min(520px,92vw)] rounded-2xl border border-mist-200 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-mist-200 px-6 py-4">
          <div>
            <h2 id="override-title" className="text-[16px] font-semibold text-ink-900">
              Schedule an override
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-600/70">One-time cover, in the schedule time zone.</p>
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
          <input type="hidden" name="scheduleId" value={scheduleId} />

          <div>
            <label htmlFor="override-user" className="label">Who takes the shift?</label>
            <select id="override-user" name="userId" className="field" defaultValue={members[0]?.id}>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="override-start-date" className="label">Starts on</label>
              <input id="override-start-date" name="startDate" type="date" defaultValue={today} className="field" />
            </div>
            <div>
              <label htmlFor="override-start-time" className="label">Start time</label>
              <input id="override-start-time" name="startTime" type="time" defaultValue="09:00" className="field" />
            </div>
            <div>
              <label htmlFor="override-end-date" className="label">Ends on</label>
              <input id="override-end-date" name="endDate" type="date" defaultValue={today} className="field" />
            </div>
            <div>
              <label htmlFor="override-end-time" className="label">End time</label>
              <input id="override-end-time" name="endTime" type="time" defaultValue="17:00" className="field" />
            </div>
          </div>

          <div>
            <label htmlFor="override-reason" className="label">
              Reason <span className="font-normal text-ink-600/60">(optional)</span>
            </label>
            <input id="override-reason" name="reason" placeholder="Vacation cover" className="field" />
          </div>

          {state.error ? <ErrorNote message={state.error} /> : null}

          <div className="flex justify-end gap-2 border-t border-mist-200 pt-4">
            <button type="button" onClick={() => dialogRef.current?.close()} className="btn btn-ghost">
              Cancel
            </button>
            <SubmitButton pendingLabel="Saving…" className="btn btn-primary">
              Create override
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
