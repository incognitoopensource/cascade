import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam } from "@/lib/team-service";
import {
  addScheduleMember,
  createOverride,
  createSchedule,
  getSchedule,
} from "@/lib/schedule-service";
import { resolveOnCall } from "@/lib/oncall";
import { formatTimeInZone, zoneOffsetLabel, zonedToUtc } from "@/lib/tz";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

const WEEK = 7 * 24 * 60 * 60 * 1000;

async function base() {
  const ada = await createUser("ada@cascade.dev", "Ada Okafor");
  const miguel = await createUser("miguel@cascade.dev", "Miguel Santos");
  const priya = await createUser("priya@cascade.dev", "Priya Raman");
  const team = await createTeam(ada.id, { name: "Platform" });
  await db.membership.createMany({
    data: [
      { userId: miguel.id, teamId: team.id, role: "MEMBER" },
      { userId: priya.id, teamId: team.id, role: "VIEWER" },
    ],
  });
  return { ada, miguel, priya, team };
}

async function weeklySchedule() {
  const { ada, miguel, priya, team } = await base();
  const schedule = await createSchedule(ada.id, {
    teamId: team.id,
    name: "Platform on-call",
    timezone: "Asia/Kolkata",
    rotation: "WEEKLY",
    startDate: "2026-01-05",
    handoffTime: "09:00",
  });
  await addScheduleMember(ada.id, schedule.id, ada.id);
  await addScheduleMember(ada.id, schedule.id, miguel.id);
  await addScheduleMember(ada.id, schedule.id, priya.id);
  return { ada, miguel, priya, team, schedule };
}

describe("on-call rotations", () => {
  beforeEach(resetDb);

  it("creates a schedule and converts the handoff time from the schedule zone", async () => {
    const { ada, priya, team } = await base();

    const schedule = await createSchedule(ada.id, {
      teamId: team.id,
      name: "Edge rotation",
      timezone: "Asia/Kolkata",
      rotation: "WEEKLY",
      startDate: "2026-01-05",
      handoffTime: "09:00",
    });

    // 09:00 IST == 03:30 UTC
    expect(schedule.anchorAt.toISOString()).toBe("2026-01-05T03:30:00.000Z");
    expect(schedule.shiftLengthHours).toBe(168);

    await expect(
      createSchedule(priya.id, {
        teamId: team.id,
        name: "Viewer schedule",
        timezone: "UTC",
        rotation: "DAILY",
        startDate: "2026-01-05",
        handoffTime: "09:00",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("computes who is on call at a given time and wraps around", async () => {
    const { ada, miguel, priya, schedule } = await weeklySchedule();
    const data = await getSchedule(ada.id, schedule.id);

    const at = (iso: string) => new Date(iso);
    const first = resolveOnCall(schedule, data.schedule.members, [], at("2026-01-05T04:00:00Z"));
    expect(first?.user.id).toBe(ada.id);

    const second = resolveOnCall(schedule, data.schedule.members, [], new Date(schedule.anchorAt.getTime() + WEEK));
    expect(second?.user.id).toBe(miguel.id);

    const third = resolveOnCall(schedule, data.schedule.members, [], new Date(schedule.anchorAt.getTime() + 2 * WEEK));
    expect(third?.user.id).toBe(priya.id);

    const wrapped = resolveOnCall(schedule, data.schedule.members, [], new Date(schedule.anchorAt.getTime() + 3 * WEEK));
    expect(wrapped?.user.id).toBe(ada.id);
    expect(wrapped?.source).toBe("rotation");

    const before = resolveOnCall(schedule, data.schedule.members, [], new Date(schedule.anchorAt.getTime() - 60 * 60 * 1000));
    expect(before?.user.id).toBe(priya.id);

    expect(second?.shiftStart.toISOString()).toBe(new Date(schedule.anchorAt.getTime() + WEEK).toISOString());
    expect(second?.shiftEnd.toISOString()).toBe(new Date(schedule.anchorAt.getTime() + 2 * WEEK).toISOString());
  });

  it("handles time zones correctly for the same schedule", async () => {
    const { ada, team } = await base();
    const schedule = await createSchedule(ada.id, {
      teamId: team.id,
      name: "NY rotation",
      timezone: "America/New_York",
      rotation: "DAILY",
      startDate: "2026-01-05",
      handoffTime: "09:00",
    });

    // 09:00 EST (UTC-5) == 14:00 UTC
    expect(schedule.anchorAt.toISOString()).toBe("2026-01-05T14:00:00.000Z");
    expect(formatTimeInZone(schedule.anchorAt, "America/New_York")).toBe("09:00");
    expect(formatTimeInZone(schedule.anchorAt, "Asia/Kolkata")).toBe("19:30");
    expect(zoneOffsetLabel(schedule.anchorAt, "America/New_York")).toBe("GMT-05:00");
  });

  it("lets an override take precedence inside its window", async () => {
    const { ada, miguel, priya, team, schedule } = await weeklySchedule();

    const startsAt = zonedToUtc("2026-01-06", "09:00", "Asia/Kolkata");
    const endsAt = zonedToUtc("2026-01-07", "09:00", "Asia/Kolkata");

    await createOverride(ada.id, schedule.id, {
      userId: miguel.id,
      startDate: "2026-01-06",
      startTime: "09:00",
      endDate: "2026-01-07",
      endTime: "09:00",
      reason: "Swap",
    });

    const data = await getSchedule(ada.id, schedule.id);
    const during = resolveOnCall(schedule, data.schedule.members, data.schedule.overrides, new Date("2026-01-06T12:00:00Z"));
    expect(during?.user.id).toBe(miguel.id);
    expect(during?.source).toBe("override");
    expect(during?.shiftStart.toISOString()).toBe(startsAt.toISOString());
    expect(during?.shiftEnd.toISOString()).toBe(endsAt.toISOString());

    const after = resolveOnCall(schedule, data.schedule.members, data.schedule.overrides, new Date("2026-01-08T12:00:00Z"));
    expect(after?.user.id).toBe(ada.id);
    expect(after?.source).toBe("rotation");

    const outsider = await createUser("outsider@cascade.dev", "Out Sider");
    await expect(
      createOverride(ada.id, schedule.id, {
        userId: outsider.id,
        startDate: "2026-01-06",
        startTime: "09:00",
        endDate: "2026-01-07",
        endTime: "09:00",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      createOverride(ada.id, schedule.id, {
        userId: priya.id,
        startDate: "2026-01-07",
        startTime: "09:00",
        endDate: "2026-01-06",
        endTime: "09:00",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects invalid schedule and member input", async () => {
    const { ada, priya, team, schedule } = await weeklySchedule();

    await expect(
      createSchedule(ada.id, {
        teamId: team.id,
        name: "Bad zone",
        timezone: "Mars/Olympus",
        rotation: "DAILY",
        startDate: "2026-01-05",
        handoffTime: "09:00",
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      createSchedule(ada.id, {
        teamId: team.id,
        name: "Custom without length",
        timezone: "UTC",
        rotation: "CUSTOM",
        customDays: "",
        startDate: "2026-01-05",
        handoffTime: "09:00",
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(addScheduleMember(priya.id, schedule.id, priya.id)).rejects.toBeInstanceOf(
      ForbiddenError,
    );

    const outsider = await createUser("outsider@cascade.dev", "Out Sider");
    await expect(addScheduleMember(ada.id, schedule.id, outsider.id)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
