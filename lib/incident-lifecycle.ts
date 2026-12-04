import type { StatusName } from "./incident-meta";

export const TRANSITIONS: Record<StatusName, StatusName[]> = {
  TRIGGERED: ["ACKNOWLEDGED", "RESOLVED"],
  ACKNOWLEDGED: ["RESOLVED"],
  RESOLVED: ["TRIGGERED"],
};

export function canTransition(from: StatusName, to: StatusName): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export function transitionError(from: StatusName, to: StatusName): string | null {
  if (canTransition(from, to)) return null;
  return `An incident that is ${from.toLowerCase()} cannot be ${to.toLowerCase()}.`;
}

export function formatDuration(from: Date | string, to: Date | string): string {
  const start = typeof from === "string" ? new Date(from) : from;
  const end = typeof to === "string" ? new Date(to) : to;
  const minutes = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));

  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) return `${hours}h${rest ? ` ${rest}m` : ""}`;
  const days = Math.floor(hours / 24);
  const leftoverHours = hours % 24;
  return `${days}d${leftoverHours ? ` ${leftoverHours}h` : ""}`;
}
