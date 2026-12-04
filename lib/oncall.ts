import { dateKeyInZone, zonedToUtc } from "./tz";

export interface OnCallUser {
  id: string;
  name: string;
  email: string;
}

export interface OnCallMember {
  position: number;
  user: OnCallUser;
}

export interface OnCallOverride {
  startsAt: Date;
  endsAt: Date;
  user: OnCallUser;
}

export interface OnCallScheduleShape {
  shiftLengthHours: number;
  anchorAt: Date;
  timezone: string;
}

export interface OnCallResult {
  user: OnCallUser;
  shiftStart: Date;
  shiftEnd: Date;
  source: "rotation" | "override";
}

/**
 * Who is on call at an instant: an active override wins; otherwise the member
 * at the rotation index derived from the anchor and shift length.
 */
export function resolveOnCall(
  schedule: OnCallScheduleShape,
  members: OnCallMember[],
  overrides: OnCallOverride[],
  at: Date,
): OnCallResult | null {
  const active = [...overrides]
    .filter((override) => override.startsAt.getTime() <= at.getTime() && at.getTime() < override.endsAt.getTime())
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())[0];

  if (active) {
    return {
      user: active.user,
      shiftStart: active.startsAt,
      shiftEnd: active.endsAt,
      source: "override",
    };
  }

  if (members.length === 0) return null;

  const ordered = [...members].sort((a, b) => a.position - b.position);
  const shiftMs = schedule.shiftLengthHours * 60 * 60 * 1000;
  const index = Math.floor((at.getTime() - schedule.anchorAt.getTime()) / shiftMs);
  const memberIndex = ((index % ordered.length) + ordered.length) % ordered.length;

  return {
    user: ordered[memberIndex].user,
    shiftStart: new Date(schedule.anchorAt.getTime() + index * shiftMs),
    shiftEnd: new Date(schedule.anchorAt.getTime() + (index + 1) * shiftMs),
    source: "rotation",
  };
}

export interface CalendarDay {
  key: string;
  dayNumber: number;
  weekday: string;
  isToday: boolean;
  onCallName: string | null;
  isOverride: boolean;
}

/** Day-by-day calendar for the next `days` days, computed in the schedule zone. */
export function buildCalendar(
  schedule: OnCallScheduleShape,
  members: OnCallMember[],
  overrides: OnCallOverride[],
  options: { days: number; now?: Date },
): CalendarDay[] {
  const now = options.now ?? new Date();
  const todayKey = dateKeyInZone(now, schedule.timezone);
  const start = zonedToUtc(todayKey, "12:00", schedule.timezone);
  const weekdayFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: schedule.timezone,
    weekday: "short",
  });

  const calendar: CalendarDay[] = [];
  for (let offset = 0; offset < options.days; offset += 1) {
    const instant = new Date(start.getTime() + offset * 24 * 60 * 60 * 1000);
    const key = dateKeyInZone(instant, schedule.timezone);
    const result = resolveOnCall(schedule, members, overrides, instant);
    calendar.push({
      key,
      dayNumber: Number(key.slice(8)),
      weekday: weekdayFormat.format(instant),
      isToday: key === todayKey,
      onCallName: result?.user.name ?? null,
      isOverride: result?.source === "override",
    });
  }
  return calendar;
}
