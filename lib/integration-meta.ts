export const INTEGRATION_KINDS = ["WEBHOOK", "EMAIL"] as const;
export type IntegrationKind = (typeof INTEGRATION_KINDS)[number];

export const KIND_LABELS: Record<IntegrationKind, string> = {
  WEBHOOK: "Webhook",
  EMAIL: "Email",
};

export const HEALTH_LABELS: Record<string, string> = {
  healthy: "Healthy",
  failing: "Failing",
  idle: "Idle",
};

const HEALTH_TONES: Record<string, string> = {
  healthy: "bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20",
  failing: "bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/20",
  idle: "bg-mist-200 text-ink-600 ring-1 ring-inset ring-ink-600/10",
};

export function healthTone(health: string): string {
  return HEALTH_TONES[health] ?? HEALTH_TONES.idle;
}

const EVENT_TONES: Record<string, string> = {
  ACCEPTED: "bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20",
  REJECTED: "bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/20",
  FAILED: "bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/20",
};

export function eventTone(status: string): string {
  return EVENT_TONES[status] ?? EVENT_TONES.REJECTED;
}
