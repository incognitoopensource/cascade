import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateIntegrationDialog } from "@/components/integrations/create-integration-dialog";
import { currentUser } from "@/lib/session";
import { writableTeams } from "@/lib/incident-service";
import {
  integrationHealth,
  listIntegrations,
} from "@/lib/integration-service";
import { HEALTH_LABELS, KIND_LABELS, healthTone } from "@/lib/integration-meta";
import { formatRelative } from "@/lib/format";

export const metadata = { title: "Integrations" };

export default async function IntegrationsPage() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const [integrations, teams] = await Promise.all([
    listIntegrations(user.id),
    writableTeams(user.id),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Inbound alerts
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink-900">Integrations</h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Signed webhook endpoints and email alerts that map to incidents in a workspace.
          </p>
        </div>
        {teams.length > 0 ? (
          <CreateIntegrationDialog teams={teams} />
        ) : (
          <span className="rounded-full border border-mist-200 bg-white px-3 py-1.5 text-[12px] font-medium text-ink-600/70">
            Viewers can read integrations but not create them
          </span>
        )}
      </div>

      {integrations.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mist-100 text-ink-600/50">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M8 12h8M12 8v8" strokeLinecap="round" />
              <circle cx="12" cy="12" r="9" />
            </svg>
          </span>
          <h3 className="mt-4 text-sm font-semibold text-ink-900">No integrations yet</h3>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-600">
            Create a webhook integration to receive signed alerts from a monitoring tool, or an email
            integration to paste alert emails.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {integrations.map((integration) => {
            const health = integrationHealth(integration);
            const last = integration.events[0];
            return (
              <Link
                key={integration.id}
                href={`/dashboard/integrations/${integration.id}`}
                className="card group p-5 transition hover:border-brand-300 hover:shadow-[0_18px_40px_-24px_rgba(79,70,229,0.45)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-ink-900 group-hover:text-brand-600">
                      {integration.name}
                    </h2>
                    <p className="mt-0.5 text-[12px] text-ink-600/60">
                      {integration.team.name} · {KIND_LABELS[integration.kind as "WEBHOOK" | "EMAIL"]}
                    </p>
                  </div>
                  <span className={`badge ${healthTone(health)}`}>{HEALTH_LABELS[health]}</span>
                </div>

                <p className="mt-3 truncate rounded-lg bg-mist-50 px-2.5 py-1.5 font-mono text-[11px] text-ink-600/70">
                  POST /api/integrations/{integration.id}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-mist-200 pt-3 text-[11.5px] text-ink-600/60">
                  <span>
                    {last ? `Last event: ${last.status.toLowerCase()} ${formatRelative(last.createdAt)}` : "No events yet"}
                  </span>
                  <span className="font-medium text-brand-600">Open →</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
