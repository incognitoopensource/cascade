export const SEVERITIES = ["SEV1", "SEV2", "SEV3", "SEV4", "SEV5"] as const;
export type SeverityName = (typeof SEVERITIES)[number];

export const SEVERITY_LABELS: Record<SeverityName, string> = {
  SEV1: "SEV-1",
  SEV2: "SEV-2",
  SEV3: "SEV-3",
  SEV4: "SEV-4",
  SEV5: "SEV-5",
};

const SEVERITY_TONES: Record<SeverityName, string> = {
  SEV1: "bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/25",
  SEV2: "bg-orange-500/10 text-orange-700 ring-1 ring-inset ring-orange-500/25",
  SEV3: "bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/25",
  SEV4: "bg-sky-500/10 text-sky-700 ring-1 ring-inset ring-sky-500/25",
  SEV5: "bg-mist-200 text-ink-600 ring-1 ring-inset ring-ink-600/10",
};

export function severityTone(severity: SeverityName): string {
  return SEVERITY_TONES[severity] ?? SEVERITY_TONES.SEV5;
}

export const STATUSES = ["TRIGGERED", "ACKNOWLEDGED", "RESOLVED"] as const;
export type StatusName = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<StatusName, string> = {
  TRIGGERED: "Triggered",
  ACKNOWLEDGED: "Acknowledged",
  RESOLVED: "Resolved",
};

const STATUS_TONES: Record<StatusName, string> = {
  TRIGGERED: "bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/20",
  ACKNOWLEDGED: "bg-ember-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/20",
  RESOLVED: "bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20",
};

export function statusTone(status: StatusName): string {
  return STATUS_TONES[status] ?? STATUS_TONES.RESOLVED;
}

export const URGENCIES = ["HIGH", "LOW"] as const;
export type UrgencyName = (typeof URGENCIES)[number];

export const URGENCY_LABELS: Record<UrgencyName, string> = {
  HIGH: "High",
  LOW: "Low",
};

/** Statuses treated as "open" on the feed, mirroring the documented default filter. */
export const OPEN_STATUSES: StatusName[] = ["TRIGGERED", "ACKNOWLEDGED"];
