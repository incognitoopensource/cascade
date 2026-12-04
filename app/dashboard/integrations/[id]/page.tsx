import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { testEmailAction } from "@/app/actions/integrations";
import { EndpointField } from "@/components/integrations/endpoint-field";
import { TestWebhookForm } from "@/components/integrations/test-webhook-form";
import { CopyField } from "@/components/ui/copy-field";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { AppError } from "@/lib/errors";
import { formatRelative } from "@/lib/format";
import {
  HEALTH_LABELS,
  KIND_LABELS,
  eventTone,
  healthTone,
} from "@/lib/integration-meta";
import {
  getIntegration,
  integrationHealth,
} from "@/lib/integration-service";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Integration" };

export default async function IntegrationDetailPage({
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
    data = await getIntegration(user.id, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }

  const { integration, membership } = data;
  const canEdit = membership.role !== "VIEWER";
  const health = integrationHealth(integration);
  const accepted = integration.events.filter((event) => event.status === "ACCEPTED").length;
  const rejected = integration.events.length - accepted;
  const endpointPath = `/api/integrations/${integration.id}`;
  const notice =
    query.notice === "accepted"
      ? "Signed alert accepted — a new incident was created."
      : query.notice === "email"
        ? "Email alert parsed and mapped to a new incident."
        : null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/integrations"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-600/70 hover:text-brand-600"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          All integrations
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-ink-900">{integration.name}</h1>
              <span className="rounded-full bg-mist-100 px-2.5 py-1 text-[11px] font-medium text-ink-600">
                {KIND_LABELS[integration.kind as "WEBHOOK" | "EMAIL"]}
              </span>
              <span className={`badge ${healthTone(health)}`}>{HEALTH_LABELS[health]}</span>
            </div>
            <p className="mt-1 text-[12.5px] text-ink-600/70">
              {integration.team.name} · created by {integration.createdBy.name} ·{" "}
              {accepted} accepted / {rejected} rejected
            </p>
          </div>
        </div>
      </div>

      {query.error ? <ErrorNote message={query.error} /> : null}
      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {!canEdit ? (
        <Notice>
          You have <strong>Viewer</strong> access: integrations are read-only.
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Endpoint & secret</h2>
            <p className="mb-4 mt-1 text-[12px] leading-relaxed text-ink-600/70">
              POST signed JSON here. The signature is an HMAC-SHA256 of the raw body using the
              secret, sent as <span className="font-mono">X-Cascade-Signature: v1=&lt;hex&gt;</span>.
            </p>

            <div className="space-y-4">
              <EndpointField path={endpointPath} />

              <div>
                <p className="label">Signing secret</p>
                <CopyField value={integration.secret} />
                <p className="hint">
                  Keep this private; rotate by creating a new integration. The signature is checked in
                  constant time.
                </p>
              </div>

              <div>
                <p className="label">Example delivery</p>
                <pre className="overflow-x-auto rounded-xl bg-ink-950 px-4 py-3 text-[11px] leading-relaxed text-white/80">
{`curl -X POST ${endpointPath} \\
  -H 'Content-Type: application/json' \\
  -H 'X-Cascade-Signature: v1=<HMAC_SHA256(secret, body)>' \\
  -d '{"title":"CPU saturation","severity":"critical"}'`}
                </pre>
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-mist-200 px-5 py-4">
              <h2 className="text-[15px] font-semibold text-ink-900">Event log</h2>
              <span className="text-[12px] text-ink-600/60">{integration.events.length} recent</span>
            </div>

            {integration.events.length === 0 ? (
              <p className="px-5 py-10 text-center text-[12.5px] text-ink-600/70">
                No deliveries yet. Send a test alert to see signature verification and mapping.
              </p>
            ) : (
              <ul className="divide-y divide-mist-100">
                {integration.events.map((event) => (
                  <li key={event.id} className="px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`badge ${eventTone(event.status)}`}>{event.status}</span>
                      {event.message ? (
                        <span
                          className={
                            event.status === "ACCEPTED"
                              ? "text-[11.5px] text-ink-600/70"
                              : "text-[11.5px] text-red-600/80"
                          }
                        >
                          {event.message}
                        </span>
                      ) : null}
                      {event.incident ? (
                        <Link
                          href={`/dashboard/incidents/${event.incident.id}`}
                          className="text-[11.5px] font-medium text-brand-600 hover:text-brand-500"
                        >
                          #{event.incident.number} {event.incident.title}
                        </Link>
                      ) : null}
                      <span className="ml-auto text-[11px] text-ink-600/50">
                        {formatRelative(event.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 font-mono text-[10.5px] text-ink-600/50">
                      {event.payload}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          {canEdit ? (
            <section className="card p-5">
              <h2 className="text-[15px] font-semibold text-ink-900">
                {integration.kind === "EMAIL" ? "Simulate email alert" : "Send a test alert"}
              </h2>
              <p className="mb-3 mt-1 text-[12px] leading-relaxed text-ink-600/70">
                {integration.kind === "EMAIL"
                  ? "Paste a subject and body; the mock parser maps it to an incident."
                  : "Signs the payload with the secret and runs the real ingest path."}
              </p>

              {integration.kind === "EMAIL" ? (
                <form action={testEmailAction} className="space-y-3">
                  <input type="hidden" name="integrationId" value={integration.id} />
                  <div>
                    <label htmlFor="email-subject" className="label">Subject</label>
                    <input
                      id="email-subject"
                      name="subject"
                      defaultValue="Database connection pool exhausted"
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="email-body" className="label">Body</label>
                    <textarea
                      id="email-body"
                      name="body"
                      rows={4}
                      defaultValue="Alerts fired at 95% pool usage on prod-db."
                      className="field h-auto py-2.5"
                    />
                  </div>
                  <button type="submit" className="btn btn-primary h-9 px-4 text-[12px]">
                    Parse email alert
                  </button>
                </form>
              ) : (
                <TestWebhookForm integrationId={integration.id} />
              )}
            </section>
          ) : null}

          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Health</h2>
            <dl className="mt-2.5 space-y-2 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Status</dt>
                <dd>
                  <span className={`badge ${healthTone(health)}`}>{HEALTH_LABELS[health]}</span>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Last event</dt>
                <dd className="text-ink-900">
                  {integration.events[0]
                    ? formatRelative(integration.events[0].createdAt)
                    : "never"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Accepted</dt>
                <dd className="text-ink-900">{accepted}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Rejected</dt>
                <dd className="text-ink-900">{rejected}</dd>
              </div>
            </dl>
            <p className="mt-3 rounded-lg bg-mist-50 px-3 py-2 text-[11px] leading-relaxed text-ink-600/70">
              Health is healthy after a recent accepted event, failing after a rejection, idle with
              no recent activity.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
