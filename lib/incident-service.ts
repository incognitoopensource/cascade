import { db } from "./db";
import { ForbiddenError, NotFoundError } from "./errors";
import { OPEN_STATUSES, type StatusName } from "./incident-meta";
import type { IncidentSeverity, IncidentStatus } from "@prisma/client";
import { createIncidentSchema, parseOrThrow } from "./validation";

export interface IncidentFilters {
  statuses?: IncidentStatus[];
  severity?: IncidentSeverity;
  q?: string;
  teamSlug?: string;
  limit?: number;
}

async function memberTeamIds(userId: string): Promise<string[]> {
  const memberships = await db.membership.findMany({
    where: { userId },
    select: { teamId: true },
  });
  return memberships.map((membership) => membership.teamId);
}

export async function listIncidents(userId: string, filters: IncidentFilters = {}) {
  const teamIds = await memberTeamIds(userId);
  if (teamIds.length === 0) return [];

  let scope = teamIds;
  if (filters.teamSlug) {
    const team = await db.team.findUnique({ where: { slug: filters.teamSlug } });
    if (!team || !teamIds.includes(team.id)) {
      throw new NotFoundError("Workspace not found or you do not have access.");
    }
    scope = [team.id];
  }

  const statuses = (filters.statuses ?? OPEN_STATUSES) as IncidentStatus[];
  const query = filters.q?.trim();

  return db.incident.findMany({
    where: {
      teamId: { in: scope },
      ...(statuses.length > 0 ? { status: { in: statuses } } : {}),
      ...(filters.severity ? { severity: filters.severity } : {}),
      ...(query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      team: { select: { name: true, slug: true } },
      createdBy: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }],
    take: filters.limit ?? 100,
  });
}

export type IncidentCounts = Record<StatusName, number>;

export async function incidentCounts(userId: string): Promise<IncidentCounts> {
  const counts: IncidentCounts = { TRIGGERED: 0, ACKNOWLEDGED: 0, RESOLVED: 0 };
  const teamIds = await memberTeamIds(userId);
  if (teamIds.length === 0) return counts;

  const rows = await db.incident.groupBy({
    by: ["status"],
    where: { teamId: { in: teamIds } },
    _count: { _all: true },
  });

  for (const row of rows) {
    counts[row.status as StatusName] = row._count._all;
  }
  return counts;
}

export async function createIncident(userId: string, input: unknown) {
  const data = parseOrThrow(createIncidentSchema, input);

  const membership = await db.membership.findUnique({
    where: { userId_teamId: { userId, teamId: data.teamId } },
  });
  if (!membership) {
    throw new NotFoundError("Workspace not found or you do not have access.");
  }
  if (membership.role === "VIEWER") {
    throw new ForbiddenError("Viewers cannot create incidents.");
  }

  if (data.serviceId) {
    const service = await db.service.findUnique({ where: { id: data.serviceId } });
    if (!service || service.teamId !== data.teamId) {
      throw new NotFoundError("That service does not belong to this workspace.");
    }
  }

  const last = await db.incident.aggregate({
    where: { teamId: data.teamId },
    _max: { number: true },
  });

  return db.$transaction(async (tx) => {
    const incident = await tx.incident.create({
      data: {
        teamId: data.teamId,
        number: (last._max.number ?? 0) + 1,
        title: data.title,
        description: data.description?.trim() ? data.description.trim() : null,
        severity: data.severity,
        urgency: data.urgency,
        serviceId: data.serviceId ?? null,
        createdById: userId,
      },
      include: { team: { select: { name: true, slug: true } } },
    });

    await tx.incidentEvent.create({
      data: {
        incidentId: incident.id,
        actorId: userId,
        type: "CREATED",
        message: "Incident declared",
      },
    });

    return incident;
  });
}

export async function writableTeams(userId: string) {
  const teams = await db.team.findMany({
    where: { memberships: { some: { userId, role: { not: "VIEWER" } } } },
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });
  return teams;
}
