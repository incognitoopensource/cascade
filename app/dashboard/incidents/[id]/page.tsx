import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  acknowledgeAction,
  assignAction,
  noteAction,
  reopenAction,
  resolveAction,
} from "@/app/actions/lifecycle";
import { Avatar } from "@/components/ui/avatar";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { AppError } from "@/lib/errors";
import { formatDuration } from "@/lib/incident-lifecycle";
import { getIncident } from "@/lib/incident-lifecycle-service";
import { teamMembers } from "@/lib/schedule-service";
import {
  SEVERITY_LABELS,
  STATUS_LABELS,
  severityTone,
  statusTone,
  type SeverityName,
  type StatusName,
} from "@/lib/incident-meta";
import { formatRelative } from "@/lib/format";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Incident" };

const noticeText: Record<string, string> = {
  acknowledged: "Incident acknowledged.",
  resolved: "Incident resolved.",
  reopened: "Incident reopened.",
  assigned: "Incident reassigned.",
  note: "Note added.",
};

const eventStyle: Record<string, { dot: string; label: string }> = {
  CREATED: { dot: "bg-brand-500", label: "Declared" },
  ACKNOWLEDGED: { dot: "bg-ember-500", label: "Acknowledged" },
  RESOLVED: { dot: "bg-emerald-500", label: "Resolved" },
  REOPENED: { dot: "bg-red-500", label: "Reopened" },
  ASSIGNED: { dot: "bg-sky-500", label: "Assigned" },
  NOTE: { dot: "bg-ink-600", label: "Note" },
};

function formatLocal(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export default async function IncidentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const query = await searchParams;

  let data;
  try {
    data = await getIncident(user.id, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }

  const { incident, writable } = data;
  const status = incident.status as StatusName;
  const severity = incident.severity as SeverityName;
  const members = await teamMembers(incident.teamId);
  const resolved = status === "RESOLVED" && incident.resolvedAt;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/incidents"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-600/70 hover:text-brand-600"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          All incidents
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[12px] font-semibold text-ink-600/50">
                #{incident.number}
              </span>
              <span className={`badge ${statusTone(status)}`}>{STATUS_LABELS[status]}</span>
              <span className={`badge ${severityTone(severity)}`}>{SEVERITY_LABELS[severity]}</span>
              <span className="text-[11px] text-ink-600/50">
                {incident.urgency === "HIGH" ? "High urgency" : "Low urgency"}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink-900">
              {incident.title}
            </h1>
            <p className="mt-1 text-[12.5px] text-ink-600/70">
              {incident.team.name} · declared by {incident.createdBy.name} ·{" "}
              {formatRelative(incident.createdAt)}
              {incident.reopenCount > 0 ? ` · reopened ${incident.reopenCount}×` : ""}
            </p>
          </div>

          {writable ? (
            <div className="flex flex-wrap items-center gap-2">
              {status === "TRIGGERED" ? (
                <form action={acknowledgeAction}>
                  <input type="hidden" name="incidentId" value={incident.id} />
                  <button type="submit" className="btn btn-primary">
                    Acknowledge
                  </button>
                </form>
              ) : null}
              {status !== "RESOLVED" ? (
                <form action={resolveAction}>
                  <input type="hidden" name="incidentId" value={incident.id} />
                  <button type="submit" className="btn btn-ghost">
                    Resolve
                  </button>
                </form>
              ) : (
                <form action={reopenAction}>
                  <input type="hidden" name="incidentId" value={incident.id} />
                  <button type="submit" className="btn btn-ghost">
                    Reopen
                  </button>
                </form>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {query.error ? <ErrorNote message={query.error} /> : null}
      {query.notice && noticeText[query.notice] ? (
        <Notice tone="success">{noticeText[query.notice]}</Notice>
      ) : null}
      {!writable ? (
        <Notice>
          You have <strong>Viewer</strong> access: this incident is read-only. Notes, assignment and
          status changes require a responder role.
        </Notice>
      ) : null}

      {resolved ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <p className="text-[13px] font-semibold text-emerald-900">
            Resolved in {formatDuration(incident.createdAt, incident.resolvedAt!)}
          </p>
          <p className="mt-0.5 text-[12px] text-emerald-800/80">
            Declared {formatLocal(incident.createdAt)} · resolved {formatLocal(incident.resolvedAt!)}
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-700">
              {incident.description ?? "No description was added when this incident was declared."}
            </p>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-mist-200 px-5 py-4">
              <h2 className="text-[15px] font-semibold text-ink-900">Timeline</h2>
              <span className="text-[12px] text-ink-600/60">
                {incident.events.filter((event) => event.type === "NOTE").length}{" "}
                {incident.events.filter((event) => event.type === "NOTE").length === 1 ? "note" : "notes"}
              </span>
            </div>

            <ol className="space-y-0 px-5 py-4">
              {incident.events.map((event, index) => {
                const style = eventStyle[event.type] ?? eventStyle.NOTE;
                const isNote = event.type === "NOTE";
                return (
                  <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
                    {index < incident.events.length - 1 ? (
                      <span className="absolute left-[7px] top-4 h-full w-px bg-mist-200" aria-hidden="true" />
                    ) : null}
                    <span className={`relative z-10 mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full ring-4 ring-white ${style.dot}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <p className="text-[12.5px] font-semibold text-ink-900">{style.label}</p>
                        <p className="text-[11px] text-ink-600/50">
                          {event.actor?.name ?? "System"} · {formatRelative(event.createdAt)} ·{" "}
                          <span title={event.createdAt.toISOString()}>{formatLocal(event.createdAt)}</span>
                        </p>
                      </div>

                      {isNote ? (
                        <p className="mt-1.5 whitespace-pre-wrap rounded-xl bg-mist-50 px-3 py-2 text-[12.5px] leading-relaxed text-ink-700">
                          {event.message}
                        </p>
                      ) : event.message ? (
                        <p className="mt-0.5 text-[12px] text-ink-600/80">{event.message}</p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
              {incident.events.length === 0 ? (
                <li className="text-[12.5px] text-ink-600/60">No activity recorded yet.</li>
              ) : null}
            </ol>

            {writable ? (
              <form action={noteAction} className="border-t border-mist-200 bg-mist-50/60 px-5 py-4">
                <input type="hidden" name="incidentId" value={incident.id} />
                <label htmlFor="note-message" className="label">Add a note</label>
                <textarea
                  id="note-message"
                  name="message"
                  rows={2}
                  placeholder="What did you find? Add links or context."
                  className="field h-auto py-2.5"
                />
                <div className="mt-2 flex justify-end">
                  <button type="submit" className="btn btn-primary h-9 px-4 text-[12px]">
                    Add note
                  </button>
                </div>
              </form>
            ) : null}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Assignment</h2>
            <div className="mt-2 flex items-center gap-2.5">
              {incident.assignee ? (
                <>
                  <Avatar name={incident.assignee.name} size={30} />
                  <p className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink-900">
                    {incident.assignee.name}
                  </p>
                </>
              ) : (
                <p className="text-[12.5px] text-ink-600/70">Unassigned — acknowledging claims it.</p>
              )}
            </div>

            {writable ? (
              <form action={assignAction} className="mt-3 flex gap-2">
                <input type="hidden" name="incidentId" value={incident.id} />
                <select
                  name="assigneeId"
                  className="filter-control flex-1"
                  defaultValue={incident.assigneeId ?? members[0]?.userId}
                  aria-label="Assign to"
                >
                  {members.map((member) => (
                    <option key={member.userId} value={member.userId}>
                      {member.user.name}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-ghost h-9 px-3 text-[12px]">
                  Assign
                </button>
              </form>
            ) : null}
          </section>

          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Details</h2>
            <dl className="mt-2.5 space-y-2 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Workspace</dt>
                <dd className="font-medium text-ink-900">{incident.team.name}</dd>
              </div>
              {incident.service ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-600/70">Service</dt>
                  <dd className="font-medium text-ink-900">{incident.service.name}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Severity</dt>
                <dd className="font-medium text-ink-900">{SEVERITY_LABELS[severity]}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Urgency</dt>
                <dd className="font-medium text-ink-900">
                  {incident.urgency === "HIGH" ? "High" : "Low"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Declared</dt>
                <dd className="text-ink-900">{formatLocal(incident.createdAt)}</dd>
              </div>
              {incident.acknowledgedAt ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-600/70">Acknowledged</dt>
                  <dd className="text-ink-900">{formatLocal(incident.acknowledgedAt)}</dd>
                </div>
              ) : null}
              {incident.resolvedAt ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-600/70">Resolved</dt>
                  <dd className="text-ink-900">{formatLocal(incident.resolvedAt)}</dd>
                </div>
              ) : null}
              {incident.reopenCount > 0 ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-600/70">Reopened</dt>
                  <dd className="text-ink-900">{incident.reopenCount}×</dd>
                </div>
              ) : null}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
