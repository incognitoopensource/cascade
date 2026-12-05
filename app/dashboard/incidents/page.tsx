import Link from "next/link";
import { redirect } from "next/navigation";
import { IncidentCard } from "@/components/incidents/incident-card";
import { NewIncidentDialog } from "@/components/incidents/new-incident-dialog";
import { Notice } from "@/components/ui/notice";
import { currentUser } from "@/lib/session";
import { incidentCounts, listIncidents, writableTeams } from "@/lib/incident-service";
import { listServices } from "@/lib/service-service";
import { listTeamsForUser } from "@/lib/team-service";
import {
  OPEN_STATUSES,
  SEVERITIES,
  SEVERITY_LABELS,
  STATUS_LABELS,
  type SeverityName,
  type StatusName,
} from "@/lib/incident-meta";

export const metadata = { title: "Incidents" };

const STATUS_VIEWS: Array<{ key: string; label: string; statuses: StatusName[] }> = [
  { key: "open", label: "Open", statuses: OPEN_STATUSES },
  { key: "triggered", label: "Triggered", statuses: ["TRIGGERED"] },
  { key: "acknowledged", label: "Acknowledged", statuses: ["ACKNOWLEDGED"] },
  { key: "resolved", label: "Resolved", statuses: ["RESOLVED"] },
  { key: "all", label: "All statuses", statuses: [] },
];

export default async function IncidentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; severity?: string; q?: string; team?: string; notice?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const statusKey = STATUS_VIEWS.some((view) => view.key === params.status) ? params.status! : "open";
  const view = STATUS_VIEWS.find((candidate) => candidate.key === statusKey)!;

  const severity = SEVERITIES.includes(params.severity as SeverityName)
    ? (params.severity as SeverityName)
    : undefined;

  const teams = await listTeamsForUser(user.id);
  const teamSlug = teams.some((team) => team.slug === params.team) ? params.team : undefined;
  const query = params.q?.trim() || undefined;

  const [incidents, counts, writable, allServices] = await Promise.all([
    listIncidents(user.id, { statuses: view.statuses, severity, q: query, teamSlug }),
    incidentCounts(user.id),
    writableTeams(user.id),
    listServices(user.id),
  ]);

  const writableTeamIds = new Set(writable.map((team) => team.id));
  const services = allServices
    .filter((service) => writableTeamIds.has(service.teamId))
    .map((service) => ({ id: service.id, name: service.name, teamId: service.teamId }));

  const base = { status: statusKey, severity, team: teamSlug, q: query };
  function href(overrides: Partial<typeof base>) {
    const merged = { ...base, ...overrides };
    const search = new URLSearchParams();
    if (merged.status && merged.status !== "open") search.set("status", merged.status);
    if (merged.severity) search.set("severity", merged.severity);
    if (merged.team) search.set("team", merged.team);
    if (merged.q) search.set("q", merged.q);
    const suffix = search.toString();
    return suffix ? `/dashboard/incidents?${suffix}` : "/dashboard/incidents";
  }

  const filtered = Boolean(severity || teamSlug || query || statusKey !== "open");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Incident feed
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink-900">Incidents</h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Open incidents across your workspaces. Defaults to triggered and acknowledged.
          </p>
        </div>
        {writable.length > 0 ? (
          <NewIncidentDialog teams={writable} services={services} />
        ) : (
          <span className="rounded-full border border-mist-200 bg-white px-3 py-1.5 text-[12px] font-medium text-ink-600/70">
            Viewers can read but not declare incidents
          </span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {(["TRIGGERED", "ACKNOWLEDGED", "RESOLVED"] as const).map((status) => {
          const tone =
            status === "TRIGGERED"
              ? "text-red-700 bg-red-500/10"
              : status === "ACKNOWLEDGED"
                ? "text-amber-700 bg-ember-500/10"
                : "text-emerald-700 bg-emerald-500/10";
          return (
            <div key={status} className="card px-5 py-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-600/60">
                  {STATUS_LABELS[status]}
                </p>
                <span className={`h-2 w-2 rounded-full ${tone}`} />
              </div>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900">{counts[status]}</p>
              <Link
                href={href({ status: status.toLowerCase() })}
                className="mt-0.5 inline-block text-[12px] font-medium text-brand-600 hover:text-brand-500"
              >
                View {status.toLowerCase()} →
              </Link>
            </div>
          );
        })}
      </div>

      {params.notice === "created" ? (
        <Notice tone="success">Incident declared and added to the feed.</Notice>
      ) : null}

      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_VIEWS.map((candidate) => (
            <Link
              key={candidate.key}
              href={href({ status: candidate.key })}
              aria-current={candidate.key === statusKey ? "true" : undefined}
              className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                candidate.key === statusKey
                  ? "bg-ink-900 text-white"
                  : "bg-mist-100 text-ink-600 hover:bg-mist-200"
              }`}
            >
              {candidate.label}
              {candidate.key === "open" ? ` (${counts.TRIGGERED + counts.ACKNOWLEDGED})` : null}
            </Link>
          ))}
          {filtered ? (
            <Link
              href="/dashboard/incidents"
              className="ml-auto text-[12px] font-medium text-ink-600/70 hover:text-ink-900"
            >
              Clear all filters
            </Link>
          ) : null}
        </div>

        <form action="/dashboard/incidents" className="flex flex-wrap items-center gap-2">
          {statusKey !== "open" ? <input type="hidden" name="status" value={statusKey} /> : null}
          <label className="sr-only" htmlFor="filter-q">Search incidents</label>
          <input
            id="filter-q"
            name="q"
            defaultValue={query ?? ""}
            placeholder="Search title or description…"
            className="filter-control min-w-[220px] flex-1 sm:max-w-[300px]"
          />
          <label className="sr-only" htmlFor="filter-severity">Severity</label>
          <select
            id="filter-severity"
            name="severity"
            defaultValue={severity ?? ""}
            className="filter-control w-[130px]"
          >
            <option value="">All severities</option>
            {SEVERITIES.map((option) => (
              <option key={option} value={option}>
                {SEVERITY_LABELS[option]}
              </option>
            ))}
          </select>
          {teams.length > 1 ? (
            <>
              <label className="sr-only" htmlFor="filter-team">Workspace</label>
              <select
                id="filter-team"
                name="team"
                defaultValue={teamSlug ?? ""}
                className="filter-control w-[140px]"
              >
                <option value="">All workspaces</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.slug}>
                    {team.name}
                  </option>
                ))}
              </select>
            </>
          ) : null}
          <button type="submit" className="btn btn-ghost h-9 px-4 text-[12px]">
            Apply
          </button>
        </form>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-ink-900">
          {incidents.length} {incidents.length === 1 ? "incident" : "incidents"}
        </h2>
        <span className="text-[12px] text-ink-600/60">
          {view.label}
          {severity ? ` · ${SEVERITY_LABELS[severity]}` : ""}
          {teamSlug ? ` · ${teams.find((team) => team.slug === teamSlug)?.name}` : ""}
        </span>
      </div>

      {incidents.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mist-100 text-ink-600/50">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M12 3l9 16H3l9-16z" strokeLinejoin="round" />
              <path d="M12 9v4M12 16.5v.01" strokeLinecap="round" />
            </svg>
          </span>
          <h3 className="mt-4 text-sm font-semibold text-ink-900">No incidents match these filters</h3>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-600">
            {filtered
              ? "Try widening the status, severity or search term."
              : "When monitoring fires or someone declares an incident, it lands here."}
          </p>
          {filtered ? (
            <Link href="/dashboard/incidents" className="btn btn-ghost mt-5">
              Clear filters
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {incidents.map((incident) => (
            <IncidentCard key={incident.id} incident={incident} />
          ))}
        </div>
      )}
    </div>
  );
}
