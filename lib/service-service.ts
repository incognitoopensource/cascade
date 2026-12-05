import { db } from "./db";
import { ForbiddenError, NotFoundError, ValidationError } from "./errors";
import { createServiceSchema, parseOrThrow } from "./validation";

async function requireTeamMembership(userId: string, teamId: string) {
  const membership = await db.membership.findUnique({
    where: { userId_teamId: { userId, teamId } },
  });
  if (!membership) throw new NotFoundError("Workspace not found or you do not have access.");
  return membership;
}

export async function createService(userId: string, input: unknown) {
  const data = parseOrThrow(createServiceSchema, input);
  const membership = await requireTeamMembership(userId, data.teamId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot create services.");

  const existing = await db.service.findFirst({
    where: { teamId: data.teamId, name: data.name },
  });
  if (existing) throw new ValidationError("A service with that name already exists in this workspace.", "name");

  return db.service.create({
    data: {
      teamId: data.teamId,
      name: data.name,
      description: data.description?.trim() ? data.description.trim() : null,
    },
  });
}

export async function listServices(userId: string) {
  return db.service.findMany({
    where: { team: { memberships: { some: { userId } } } },
    include: {
      team: { select: { id: true, name: true, slug: true } },
      _count: { select: { incidents: true } },
    },
    orderBy: [{ team: { name: "asc" } }, { name: "asc" }],
  });
}

export async function getService(userId: string, serviceId: string) {
  const service = await db.service.findUnique({
    where: { id: serviceId },
    include: { team: { select: { id: true, name: true, slug: true } } },
  });
  if (!service) throw new NotFoundError("Service not found.");
  const membership = await requireTeamMembership(userId, service.teamId);
  return { service, membership };
}
