import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand";
import { SubscribeForm } from "@/components/status/subscribe-form";
import { formatRelative } from "@/lib/format";
import {
  SEVERITY_LABELS,
  STATUS_LABELS,
  severityTone,
  statusTone,
  type SeverityName,
  type StatusName,
} from "@/lib/incident-meta";
import { SERVICE_STATE_LABELS, uptimeTone, type ServiceState } from "@/lib/status";
import { buildStatusViewForServices, getPublicStatusPage } from "@/lib/status-page-service";

export const metadata = { title: "System status" };

// Health is derived from live incidents; render on demand.
export const dynamic = "force-dynamic";

const stateHero: Record<ServiceState, { wrap: string; dot: string }> = {
  operational: {
    wrap: "border-emerald-400/30 bg-emerald-500/10 text-emerald-100",
    dot: "bg-emerald-400",
  },
  degraded: {
    wrap: "border-amber-400/30 bg-amber-500/10 text-amber-100",
    dot: "bg-amber-400",
  },
  major_outage: {
    wrap: "border-red-400/30 bg-red-500/10 text-red-100",
    dot: "bg-red-400",
  },
};

const stateBadge: Record<ServiceState, string> = {
  operational: "bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20",
  degraded: "bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/20",
  major_outage: "bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/20",
};

function timeLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export default async function PublicStatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let page;
  try {
    page = await getPublicStatusPage(slug);
  } catch {
    notFound();
  }

  const view = await buildStatusViewForServices(page.services.map((entry) => entry.serviceId));
  const active = view.timeline.filter((incident) => incident.status !== "RESOLVED");
  const recent = view.timeline.filter((incident) => incident.status === "RESOLVED").slice(0, 8);
  const hero = stateHero[view.overall];

  return (
    <div className="min-h-screen bg-mist-50">
      <header className="bg-ink-950 px-5 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo tone="light" href="/status" />
            <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">
              Status
            </span>
          </div>
          <Link href="/status" className="text-[12px] font-medium text-white/40 hover:text-white">
            All status pages
          </Link>
        </div>
      </header>

      <div className="bg-ink-950 px-5 pb-12 pt-4 text-white">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-3xl font-bold tracking-tight">{page.name}</h1>
          <p className="mt-1.5 text-[13px] text-white/50">
            {page.team.name} · live service health · generated {timeLabel(view.generatedAt)}
          </p>

          <div className={`mt-5 flex items-center gap-3 rounded-2xl border px-5 py-4 ${hero.wrap}`}>
            <span className={`h-3 w-3 rounded-full ${hero.dot}`} />
            <div>
              <p className="text-[15px] font-semibold">{SERVICE_STATE_LABELS[view.overall]}</p>
              <p className="text-[12px] opacity-70">
                {view.overall === "operational"
                  ? "All services on this page are operating normally."
                  : `${view.services.filter((service) => service.state !== "operational").length} of ${view.services.length} services are affected.`}
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-4xl space-y-6 px-5 py-8">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-mist-200 px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink-900">Services</h2>
            <div className="flex items-center gap-4 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-600/50">
              <span>24h</span>
              <span>7d</span>
              <span>30d</span>
            </div>
          </div>

          {view.services.length === 0 ? (
            <p className="px-5 py-8 text-center text-[12.5px] text-ink-600/70">
              No services are published on this page yet.
            </p>
          ) : (
            <ul className="divide-y divide-mist-100">
              {view.services.map((service) => (
                <li key={service.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink-900">
                      <span className="truncate">{service.name}</span>
                      <span className={`badge ${stateBadge[service.state]}`}>
                        {SERVICE_STATE_LABELS[service.state]}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-ink-600/60">
                      {service.team}
                      {service.description ? ` · ${service.description}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-right">
                    {[service.uptime.h24, service.uptime.d7, service.uptime.d30].map((value, index) => (
                      <span
                        key={index}
                        className={`w-[62px] font-mono text-[12px] font-semibold ${uptimeTone(value)}`}
                        title={`${["24 hours", "7 days", "30 days"][index]} uptime`}
                      >
                        {value.toFixed(2)}%
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-[15px] font-semibold text-ink-900">Active incidents</h2>
          {active.length === 0 ? (
            <p className="mt-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12.5px] text-emerald-800">
              No active incidents right now.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {active.map((incident) => (
                <li key={incident.id} className="rounded-xl border border-mist-200 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${statusTone(incident.status as StatusName)}`}>
                      {STATUS_LABELS[incident.status as StatusName]}
                    </span>
                    <span className={`badge ${severityTone(incident.severity as SeverityName)}`}>
                      {SEVERITY_LABELS[incident.severity as SeverityName]}
                    </span>
                    <span className="font-mono text-[11px] text-ink-600/50">#{incident.number}</span>
                    <span className="text-[11px] text-ink-600/50">
                      {incident.service?.name ?? incident.team.name}
                    </span>
                    <span className="ml-auto text-[11px] text-ink-600/50">
                      opened {formatRelative(incident.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] font-medium text-ink-900">{incident.title}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-[15px] font-semibold text-ink-900">Incident history</h2>
          {recent.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-ink-600/70">No resolved incidents in this window.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {recent.map((incident) => (
                <li key={incident.id} className="flex items-start gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium text-ink-900">{incident.title}</p>
                    <p className="text-[11px] text-ink-600/50">
                      {incident.service?.name ?? incident.team.name} · resolved{" "}
                      {incident.resolvedAt ? formatRelative(incident.resolvedAt) : "earlier"}
                    </p>
                  </div>
                  <span className={`badge ${severityTone(incident.severity as SeverityName)}`}>
                    {SEVERITY_LABELS[incident.severity as SeverityName]}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-[15px] font-semibold text-ink-900">Get updates</h2>
          <p className="mb-4 mt-1 text-[12.5px] text-ink-600/70">
            Subscribe to updates for this status page. Stored locally — nothing is emailed from this
            demo.
          </p>
          <SubscribeForm pageId={page.id} />
          <p className="mt-3 text-[11px] text-ink-600/50">
            {page.subscriptions.length} local subscriber{page.subscriptions.length === 1 ? "" : "s"}
          </p>
        </section>

        <footer className="pb-6 text-center text-[11px] text-ink-600/40">
          Cascade status page · local demo · data from SQLite, no external calls.
        </footer>
      </main>
    </div>
  );
}
