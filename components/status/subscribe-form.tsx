"use client";

import { useActionState } from "react";
import { subscribeAction, type SubscribeState } from "@/app/actions/status";
import { ErrorNote } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function SubscribeForm({
  services,
}: {
  services: Array<{ id: string; name: string }>;
}) {
  const [state, action] = useActionState<SubscribeState, FormData>(subscribeAction, {});

  if (state.ok) {
    return (
      <div className="rounded-xl border border-emerald-300/40 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900">
        {state.already
          ? `${state.email} is already subscribed.`
          : `Subscribed ${state.email}. Updates stay on this machine — no email is sent.`}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <div>
          <label htmlFor="status-email" className="label">Email</label>
          <input
            id="status-email"
            name="email"
            type="email"
            placeholder="you@company.com"
            className="field"
          />
        </div>
        <div>
          <label htmlFor="status-service" className="label">Updates for</label>
          <select id="status-service" name="serviceId" className="field" defaultValue="">
            <option value="">All services</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {state.error ? <ErrorNote message={state.error} /> : null}
      <SubmitButton pendingLabel="Subscribing…" className="btn btn-primary w-full sm:w-auto">
        Subscribe to updates
      </SubmitButton>
      <p className="text-[11.5px] text-ink-600/60">
        Local demo: the subscription is stored in SQLite and no email is sent.
      </p>
    </form>
  );
}
