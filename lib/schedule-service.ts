import { db } from "./db";
import { ForbiddenError, NotFoundError, ValidationError } from "./errors";
import { createScheduleSchema, overrideSchema, parseOrThrow } from "./validation";
import { shiftLengthHours } from "./schedule-meta";
import { zonedToUtc } from "./tz";

async function requireTeamMembership(userId: string, teamId: string) {
  const membership = await db.membership.findUnique({
    where: { userId_teamId: { userId, teamId } },
  });
  if (!membership) throw new NotFoundError("Workspace not found or you do not have access.");
  return membership;
}

async function loadScheduleForUser(userId: string, scheduleId: string) {
  const schedule = await db.schedule.findUnique({
    where: { id: scheduleId },
    include: {
      team: { select: { id: true, name: true, slug: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { position: "asc" },
      },
      overrides: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { startsAt: "asc" },
      },
    },
  });
  if (!schedule) throw new NotFoundError("Schedule not found.");
  const membership = await requireTeamMembership(userId, schedule.teamId);
  return { schedule, membership };
}

export async function createSchedule(userId: string, input: unknown) {
  const data = parseOrThrow(createScheduleSchema, input);
  const membership = await requireTeamMembership(userId, data.teamId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot create schedules.");

  let anchorAt: Date;
  try {
    anchorAt = zonedToUtc(data.startDate, data.handoffTime, data.timezone);
  } catch (error) {
    throw new ValidationError(error instanceof Error ? error.message : "Invalid start time.");
  }

  return db.schedule.create({
    data: {
      teamId: data.teamId,
      name: data.name,
      timezone: data.timezone,
      shiftLengthHours: shiftLengthHours(data.rotation, Number(data.customDays) || undefined),
      anchorAt,
    },
  });
}

export async function listSchedules(userId: string) {
  return db.schedule.findMany({
    where: { team: { memberships: { some: { userId } } } },
    include: {
      team: { select: { name: true, slug: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { position: "asc" },
      },
      overrides: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { startsAt: "asc" },
      },
    },
    orderBy: [{ team: { name: "asc" } }, { name: "asc" }],
  });
}

export async function getSchedule(userId: string, scheduleId: string) {
  return loadScheduleForUser(userId, scheduleId);
}

export async function addScheduleMember(userId: string, scheduleId: string, memberUserId: string) {
  const { schedule, membership } = await loadScheduleForUser(userId, scheduleId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot edit schedules.");

  const target = await requireTeamMembership(memberUserId, schedule.teamId);
  void target;

  const existing = await db.scheduleMember.findUnique({
    where: { scheduleId_userId: { scheduleId, userId: memberUserId } },
  });
  if (existing) throw new ValidationError("That person is already on this rotation.");

  const count = await db.scheduleMember.count({ where: { scheduleId } });
  return db.scheduleMember.create({
    data: { scheduleId, userId: memberUserId, position: count + 1 },
  });
}

export async function removeScheduleMember(userId: string, scheduleId: string, memberUserId: string) {
  const { schedule, membership } = await loadScheduleForUser(userId, scheduleId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot edit schedules.");

  const member = await db.scheduleMember.findUnique({
    where: { scheduleId_userId: { scheduleId, userId: memberUserId } },
  });
  if (!member) throw new NotFoundError("That person is not on this rotation.");
  await db.scheduleMember.delete({ where: { id: member.id } });

  // Keep positions contiguous so rotation order stays stable.
  const remaining = await db.scheduleMember.findMany({
    where: { scheduleId },
    orderBy: { position: "asc" },
  });
  await db.$transaction(
    remaining.map((entry, index) =>
      db.scheduleMember.update({ where: { id: entry.id }, data: { position: index + 1 } }),
    ),
  );
}

export async function createOverride(userId: string, scheduleId: string, input: unknown) {
  const { schedule, membership } = await loadScheduleForUser(userId, scheduleId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot create overrides.");

  const data = parseOrThrow(overrideSchema, input);
  await requireTeamMembership(data.userId, schedule.teamId);

  let startsAt: Date;
  let endsAt: Date;
  try {
    startsAt = zonedToUtc(data.startDate, data.startTime, schedule.timezone);
    endsAt = zonedToUtc(data.endDate, data.endTime, schedule.timezone);
  } catch (error) {
    throw new ValidationError(error instanceof Error ? error.message : "Invalid override window.");
  }

  if (endsAt.getTime() <= startsAt.getTime()) {
    throw new ValidationError("The override must end after it starts.");
  }

  return db.override.create({
    data: {
      scheduleId,
      userId: data.userId,
      createdById: userId,
      startsAt,
      endsAt,
      reason: data.reason?.trim() ? data.reason.trim() : null,
    },
  });
}

export async function deleteOverride(userId: string, overrideId: string) {
  const override = await db.override.findUnique({
    where: { id: overrideId },
    include: { schedule: { select: { id: true, teamId: true } } },
  });
  if (!override) throw new NotFoundError("Override not found.");

  const membership = await requireTeamMembership(userId, override.schedule.teamId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot delete overrides.");

  await db.override.delete({ where: { id: override.id } });
}

export async function teamMembers(teamId: string) {
  return db.membership.findMany({
    where: { teamId },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { user: { name: "asc" } },
  });
}
