export const ROTATIONS = ["DAILY", "WEEKLY", "CUSTOM"] as const;
export type RotationName = (typeof ROTATIONS)[number];

export const ROTATION_LABELS: Record<RotationName, string> = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  CUSTOM: "Custom",
};

export const TIME_ZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
] as const;

export function shiftLengthHours(rotation: RotationName, customDays: number | undefined): number {
  if (rotation === "DAILY") return 24;
  if (rotation === "WEEKLY") return 168;
  return (customDays ?? 1) * 24;
}

export function rotationSummary(shiftHours: number): string {
  if (shiftHours === 24) return "Daily handoff";
  if (shiftHours === 168) return "Weekly handoff";
  return `Every ${Math.round(shiftHours / 24)} days`;
}
