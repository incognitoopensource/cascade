import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { formatRelative } from "@/lib/format";
import {
  SEVERITY_LABELS,
  STATUS_LABELS,
  severityTone,
  statusTone,
  type SeverityName,
  type StatusName,
} from "@/lib/incident-meta";

export function IncidentCard({
  incident,
}: {
  incident: {
    id: string;
    number: number;
    title: string;
    description: string | null;
    status: string;
    severity: string;
    urgency: string;
    createdAt: Date;
    team: { name: string; slug: string };
    createdBy: { name: string };
  };
}) {
  const status = incident.status as StatusName;
  const severity = incident.severity as SeverityName;

  return (
    <article className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[12px] font-semibold text-ink-600/60">
            #{incident.number}
          </span>
          <span className={`badge ${statusTone(status)}`}>{STATUS_LABELS[status]}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`badge ${severityTone(severity)}`}>{SEVERITY_LABELS[severity]}</span>
          <span className="text-[11px] text-ink-600/50">{incident.urgency === "HIGH" ? "High urgency" : "Low urgency"}</span>
        </div>
      </div>

      <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-ink-900">
        <Link href={`/dashboard/incidents/${incident.id}`} className="hover:text-brand-600">
          {incident.title}
        </Link>
      </h3>
      {incident.description ? (
        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-600/80">
          {incident.description}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-mist-200 pt-3 text-[11.5px] text-ink-600/60">
        <span className="inline-flex items-center gap-1.5">
          <Avatar name={incident.createdBy.name} size={18} />
          {incident.createdBy.name}
        </span>
        <span aria-hidden="true">·</span>
        <span>{incident.team.name}</span>
        <span aria-hidden="true">·</span>
        <span title={incident.createdAt.toISOString()}>{formatRelative(incident.createdAt)}</span>
      </div>
    </article>
  );
}
