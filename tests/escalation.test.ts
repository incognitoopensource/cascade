import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam } from "@/lib/team-service";
import { createSchedule } from "@/lib/schedule-service";
import {
  addRule,
  createPolicy,
  deleteRule,
  getPolicy,
  ruleTargetName,
} from "@/lib/escalation-service";
import { nextEscalation, planEscalation, totalAttempts } from "@/lib/escalation";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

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
  const schedule = await createSchedule(ada.id, {
    teamId: team.id,
    name: "Platform on-call",
    timezone: "UTC",
    rotation: "WEEKLY",
    startDate: "2026-01-05",
    handoffTime: "09:00",
  });
  return { ada, miguel, priya, team, schedule };
}

const specs = [
  { position: 1, delayMinutes: 5, targetName: "Level One" },
  { position: 2, delayMinutes: 10, targetName: "Level Two" },
  { position: 3, delayMinutes: 15, targetName: "Level Three" },
];

describe("escalation policies", () => {
  beforeEach(resetDb);

  it("creates a policy and keeps levels ordered with timeouts", async () => {
    const { ada, miguel, priya, team, schedule } = await base();

    const policy = await createPolicy(ada.id, {
      teamId: team.id,
      name: "Platform escalation",
      repeatCount: "1",
    });
    expect(policy.repeatCount).toBe(1);

    await addRule(ada.id, policy.id, { delayMinutes: 30, target: `schedule:${schedule.id}` });
    await addRule(ada.id, policy.id, { delayMinutes: 5, target: `user:${miguel.id}` });
    await addRule(ada.id, policy.id, { delayMinutes: 10, target: `user:${ada.id}` });

    const data = await getPolicy(ada.id, policy.id);
    const rules = data.policy.rules;
    expect(rules).toHaveLength(3);
    expect(rules.map((rule) => rule.position)).toEqual([1, 2, 3]);
    expect(ruleTargetName(rules[0])).toBe("Platform on-call");
    expect(ruleTargetName(rules[1])).toBe("Miguel Santos");
    // First level is immediate; the submitted wait belongs to the previous level.
    expect(rules[0].delayMinutes).toBe(5);
    expect(rules[1].delayMinutes).toBe(10);
    expect(rules[2].delayMinutes).toBe(0);

    await expect(
      createPolicy(priya.id, { teamId: team.id, name: "Viewer policy", repeatCount: "0" }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await deleteRule(ada.id, rules[2].id);
    const after = await getPolicy(ada.id, policy.id);
    expect(after.policy.rules.map((rule) => rule.position)).toEqual([1, 2]);
  });

  it("finds the next target after each delay", () => {
    const steps = planEscalation(specs, 0);
    expect(steps.map((step) => step.notifyOffsetMinutes)).toEqual([0, 5, 15]);

    expect(nextEscalation(steps, 0)?.targetName).toBe("Level Two");
    expect(nextEscalation(steps, 6)?.targetName).toBe("Level Three");
    expect(nextEscalation(steps, 15)).toBeNull();
  });

  it("plans every repeat attempt and stops after the maximum", () => {
    const steps = planEscalation(specs, 2);
    expect(steps).toHaveLength(totalAttempts(3, 2));
    expect(steps.map((step) => step.notifyOffsetMinutes)).toEqual([0, 5, 15, 30, 35, 45, 60, 65, 75]);
    expect(steps.at(-1)?.cycle).toBe(2);
    expect(nextEscalation(steps, 75)).toBeNull();
    expect(nextEscalation(steps, 74)?.notifyOffsetMinutes).toBe(75);
  });

  it("stops escalating once the incident is acknowledged", () => {
    const atSeven = planEscalation(specs, 0, { acknowledgedAfterMinutes: 12 });
    expect(atSeven.map((step) => step.notifyOffsetMinutes)).toEqual([0, 5]);

    const atTrigger = planEscalation(specs, 0, { acknowledgedAfterMinutes: 0 });
    expect(atTrigger.map((step) => step.notifyOffsetMinutes)).toEqual([0]);

    const repeats = planEscalation(specs, 2, { acknowledgedAfterMinutes: 20 });
    expect(repeats.map((step) => step.notifyOffsetMinutes)).toEqual([0, 5, 15]);
  });

  it("rejects invalid policies, delays, targets and viewer edits", async () => {
    const { ada, miguel, priya, team, schedule } = await base();

    await expect(
      createPolicy(ada.id, { teamId: team.id, name: "Too many repeats", repeatCount: "10" }),
    ).rejects.toBeInstanceOf(ValidationError);

    const policy = await createPolicy(ada.id, {
      teamId: team.id,
      name: "Valid policy",
      repeatCount: "0",
    });

    expect(planEscalation([], 0)).toEqual([]);
    expect(totalAttempts(0, 0)).toBe(0);

    await addRule(ada.id, policy.id, { delayMinutes: 0, target: `schedule:${schedule.id}` });

    await expect(
      addRule(ada.id, policy.id, { delayMinutes: -5, target: `user:${miguel.id}` }),
    ).rejects.toBeInstanceOf(ValidationError);

    const outsider = await createUser("outsider@cascade.dev", "Out Sider");
    await expect(
      addRule(ada.id, policy.id, { delayMinutes: 5, target: `user:${outsider.id}` }),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      addRule(ada.id, policy.id, { delayMinutes: 5, target: "bogus:xyz" }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      addRule(priya.id, policy.id, { delayMinutes: 5, target: `user:${miguel.id}` }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
