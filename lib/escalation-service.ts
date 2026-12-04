import { db } from "./db";
import { ForbiddenError, NotFoundError, ValidationError } from "./errors";
import { addRuleSchema, createPolicySchema, parseOrThrow } from "./validation";

async function requireTeamMembership(userId: string, teamId: string) {
  const membership = await db.membership.findUnique({
    where: { userId_teamId: { userId, teamId } },
  });
  if (!membership) throw new NotFoundError("Workspace not found or you do not have access.");
  return membership;
}

const ruleInclude = {
  schedule: { select: { id: true, name: true } },
  user: { select: { id: true, name: true } },
} as const;

async function loadPolicyForUser(userId: string, policyId: string) {
  const policy = await db.escalationPolicy.findUnique({
    where: { id: policyId },
    include: {
      team: { select: { id: true, name: true, slug: true } },
      rules: { include: ruleInclude, orderBy: { position: "asc" } },
    },
  });
  if (!policy) throw new NotFoundError("Escalation policy not found.");
  const membership = await requireTeamMembership(userId, policy.teamId);
  return { policy, membership };
}

export function ruleTargetName(rule: {
  schedule?: { name: string } | null;
  user?: { name: string } | null;
}): string {
  return rule.schedule?.name ?? rule.user?.name ?? "Unassigned target";
}

export function ruleTargetKind(rule: { scheduleId: string | null; userId: string | null }): "SCHEDULE" | "USER" {
  return rule.scheduleId ? "SCHEDULE" : "USER";
}

export async function createPolicy(userId: string, input: unknown) {
  const data = parseOrThrow(createPolicySchema, input);
  const membership = await requireTeamMembership(userId, data.teamId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot create policies.");

  return db.escalationPolicy.create({
    data: {
      teamId: data.teamId,
      name: data.name,
      description: data.description?.trim() ? data.description.trim() : null,
      repeatCount: data.repeatCount,
    },
  });
}

export async function listPolicies(userId: string) {
  return db.escalationPolicy.findMany({
    where: { team: { memberships: { some: { userId } } } },
    include: {
      team: { select: { name: true, slug: true } },
      rules: { include: ruleInclude, orderBy: { position: "asc" } },
    },
    orderBy: [{ team: { name: "asc" } }, { name: "asc" }],
  });
}

export async function getPolicy(userId: string, policyId: string) {
  return loadPolicyForUser(userId, policyId);
}

export async function addRule(userId: string, policyId: string, input: unknown) {
  const { policy, membership } = await loadPolicyForUser(userId, policyId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot edit policies.");

  const data = parseOrThrow(addRuleSchema, { ...(input as object), policyId });
  const [kind, targetId] = data.target.split(":");

  if (!targetId) throw new ValidationError("Choose a schedule or a user.");

  let scheduleId: string | null = null;
  let ruleUserId: string | null = null;

  if (kind === "schedule") {
    const schedule = await db.schedule.findUnique({
      where: { id: targetId },
      select: { id: true, teamId: true },
    });
    if (!schedule || schedule.teamId !== policy.teamId) {
      throw new ValidationError("That schedule does not belong to this workspace.");
    }
    scheduleId = schedule.id;
  } else if (kind === "user") {
    await requireTeamMembership(targetId, policy.teamId);
    ruleUserId = targetId;
  } else {
    throw new ValidationError("Choose a schedule or a user.");
  }

  const count = await db.escalationRule.count({ where: { policyId } });
  const position = count + 1;
  const previous = await db.escalationRule.findFirst({
    where: { policyId },
    orderBy: { position: "desc" },
  });

  return db.$transaction(async (tx) => {
    // The submitted wait is how long the previous level has before this one is paged.
    if (previous) {
      await tx.escalationRule.update({
        where: { id: previous.id },
        data: { delayMinutes: data.delayMinutes },
      });
    }

    return tx.escalationRule.create({
      data: {
        policyId,
        position,
        delayMinutes: 0,
        targetType: kind === "schedule" ? "SCHEDULE" : "USER",
        scheduleId,
        userId: ruleUserId,
      },
    });
  });
}

export async function deleteRule(userId: string, ruleId: string) {
  const rule = await db.escalationRule.findUnique({
    where: { id: ruleId },
    include: { policy: { select: { id: true, teamId: true } } },
  });
  if (!rule) throw new NotFoundError("Escalation rule not found.");

  const membership = await requireTeamMembership(userId, rule.policy.teamId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot edit policies.");

  await db.escalationRule.delete({ where: { id: rule.id } });

  const remaining = await db.escalationRule.findMany({
    where: { policyId: rule.policyId },
    orderBy: { position: "asc" },
  });
  await db.$transaction(
    remaining.map((entry, index) =>
      db.escalationRule.update({ where: { id: entry.id }, data: { position: index + 1 } }),
    ),
  );
}

export async function policyTargets(teamId: string) {
  const [team, schedules, members] = await Promise.all([
    db.team.findUnique({ where: { id: teamId }, select: { id: true } }),
    db.schedule.findMany({ where: { teamId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.membership.findMany({
      where: { teamId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
  ]);
  void team;
  return { schedules, members };
}
