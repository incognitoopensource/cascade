export const ROLES = ["ADMIN", "MEMBER", "RESPONDER", "VIEWER"] as const;

export type RoleName = (typeof ROLES)[number];

export const ROLE_LABELS: Record<RoleName, string> = {
  ADMIN: "Admin",
  MEMBER: "Member",
  RESPONDER: "Responder",
  VIEWER: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  ADMIN: "Manages the workspace, members, roles and settings.",
  MEMBER: "Creates and edits incidents, notes and schedules.",
  RESPONDER: "Acknowledges and resolves incidents they are paged for.",
  VIEWER: "Read-only access to incidents and schedules.",
};

const ROLE_TONES: Record<RoleName, string> = {
  ADMIN: "bg-brand-500/10 text-brand-700 ring-1 ring-inset ring-brand-500/20",
  MEMBER: "bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20",
  RESPONDER: "bg-ember-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/20",
  VIEWER: "bg-mist-200 text-ink-600 ring-1 ring-inset ring-ink-600/10",
};

export function roleTone(role: RoleName): string {
  return ROLE_TONES[role] ?? ROLE_TONES.VIEWER;
}
