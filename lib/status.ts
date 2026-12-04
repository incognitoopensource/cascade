export type ServiceState = "operational" | "degraded" | "major_outage";

export const SERVICE_STATE_LABELS: Record<ServiceState, string> = {
  operational: "Operational",
  degraded: "Degraded performance",
  major_outage: "Major outage",
};

export interface IncidentWindow {
  createdAt: Date;
  resolvedAt: Date | null;
  status: string;
  severity: string;
}

const SEVERITY_RANK: Record<string, number> = { SEV1: 1, SEV2: 2, SEV3: 3, SEV4: 4, SEV5: 5 };

/** Severity of the worst open incident decides the service state. */
export function serviceState(openIncidents: Array<{ severity: string }>): ServiceState {
  if (openIncidents.length === 0) return "operational";
  const worst = Math.min(...openIncidents.map((incident) => SEVERITY_RANK[incident.severity] ?? 4));
  return worst <= 2 ? "major_outage" : "degraded";
}

export function overallState(states: ServiceState[]): ServiceState {
  if (states.includes("major_outage")) return "major_outage";
  if (states.includes("degraded")) return "degraded";
  return "operational";
}

/** Uptime percentage over a trailing window, from incident downtime overlap. */
export function computeUptime(
  incidents: IncidentWindow[],
  windowHours: number,
  now: Date = new Date(),
): number {
  const windowMs = windowHours * 60 * 60 * 1000;
  const windowStart = now.getTime() - windowMs;
  const end = now.getTime();

  let downtime = 0;
  for (const incident of incidents) {
    const start = Math.max(incident.createdAt.getTime(), windowStart);
    const finish = Math.min((incident.resolvedAt ?? now).getTime(), end);
    if (finish > start) downtime += finish - start;
  }

  const ratio = Math.min(1, downtime / windowMs);
  return Math.round((1 - ratio) * 10000) / 100;
}

export function uptimeTone(percent: number): string {
  if (percent >= 99.9) return "text-emerald-700";
  if (percent >= 99) return "text-amber-700";
  return "text-red-700";
}
