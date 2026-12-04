"use client";

import { useActionState, useRef } from "react";
import { sendTestAction, type NotificationFormState } from "@/app/actions/notifications";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { CHANNEL_LABELS, type ChannelName } from "@/lib/notification-meta";

const TEST_CHANNELS: ChannelName[] = ["IN_APP", "EMAIL", "SMS", "SLACK"];

export function SendTestDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<NotificationFormState, FormData>(sendTestAction, {});

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => dialogRef.current?.showModal()}>
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
        </svg>
        Send test
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="test-notification-title"
        className="m-auto w-[min(520px,92vw)] rounded-2xl border border-mist-200 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-mist-200 px-6 py-4">
          <div>
            <h2 id="test-notification-title" className="text-[16px] font-semibold text-ink-900">
              Send a test notification
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-600/70">
              Delivered locally only — no email, SMS or Slack leaves this machine.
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
            <label htmlFor="test-channel" className="label">Channel</label>
            <select id="test-channel" name="channel" className="field" defaultValue="IN_APP">
              {TEST_CHANNELS.map((channel) => (
                <option key={channel} value={channel}>
                  {CHANNEL_LABELS[channel]}
                </option>
              ))}
            </select>
            <p className="hint">
              SMS/Slack need a target in your preferences, otherwise delivery fails and retries.
            </p>
          </div>

          <div>
            <label htmlFor="test-subject" className="label">Subject</label>
            <input id="test-subject" name="subject" placeholder="Test notification" className="field" />
          </div>

          <div>
            <label htmlFor="test-body" className="label">Message</label>
            <textarea
              id="test-body"
              name="body"
              rows={3}
              placeholder="This is a local test notification."
              className="field h-auto py-2.5"
            />
          </div>

          {state.error ? <ErrorNote message={state.error} /> : null}

          <div className="flex justify-end gap-2 border-t border-mist-200 pt-4">
            <button type="button" onClick={() => dialogRef.current?.close()} className="btn btn-ghost">
              Cancel
            </button>
            <SubmitButton pendingLabel="Sending…" className="btn btn-primary">
              Send test
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
