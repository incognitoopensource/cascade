import { db } from "./db";
import { ForbiddenError, NotFoundError, ValidationError } from "./errors";
import { transitionError } from "./incident-lifecycle";
import type { StatusName } from "./incident-meta";

async function loadIncident(userId: string, incidentId: string) {
  const incident = await db.incident.findUnique({
    where: { id: incidentId },
    include: {
      team: { select: { id: true, name: true, slug: true } },
      service: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      events: {
        include: { actor: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!incident) throw new NotFoundError("Incident not found.");

  const membership = await db.membership.findUnique({
    where: { userId_teamId: { userId, teamId: incident.teamId } },
  });
  if (!membership) throw new NotFoundError("Incident not found or you do not have access.");

  if (membership.role === "VIEWER") {
    return { incident, membership, writable: false as const };
  }
  return { incident, membership, writable: true as const };
}

function assertWriter(writable: boolean) {
  if (!writable) throw new ForbiddenError("Viewers cannot change incidents.");
}

export async function getIncident(userId: string, incidentId: string) {
  return loadIncident(userId, incidentId);
}

export async function acknowledgeIncident(userId: string, incidentId: string) {
  const { incident, writable } = await loadIncident(userId, incidentId);
  assertWriter(writable);
  const error = transitionError(incident.status as StatusName, "ACKNOWLEDGED");
  if (error) throw new ValidationError(error);

  const now = new Date();
  return db.$transaction(async (tx) => {
    const updated = await tx.incident.update({
      where: { id: incident.id },
      data: {
        status: "ACKNOWLEDGED",
        acknowledgedAt: now,
        assigneeId: incident.assigneeId ?? userId,
      },
    });
    await tx.incidentEvent.create({
      data: {
        incidentId: incident.id,
        actorId: userId,
        type: "ACKNOWLEDGED",
        message: "Incident acknowledged",
      },
    });
    return updated;
  });
}

export async function resolveIncident(userId: string, incidentId: string, note?: string) {
  const { incident, writable } = await loadIncident(userId, incidentId);
  assertWriter(writable);
  const error = transitionError(incident.status as StatusName, "RESOLVED");
  if (error) throw new ValidationError(error);

  const now = new Date();
  return db.$transaction(async (tx) => {
    const updated = await tx.incident.update({
      where: { id: incident.id },
      data: { status: "RESOLVED", resolvedAt: now },
    });
    await tx.incidentEvent.create({
      data: {
        incidentId: incident.id,
        actorId: userId,
        type: "RESOLVED",
        message: note?.trim() ? `Incident resolved — ${note.trim()}` : "Incident resolved",
      },
    });
    return updated;
  });
}

export async function reopenIncident(userId: string, incidentId: string) {
  const { incident, writable } = await loadIncident(userId, incidentId);
  assertWriter(writable);
  const error = transitionError(incident.status as StatusName, "TRIGGERED");
  if (error) throw new ValidationError(error);

  return db.$transaction(async (tx) => {
    const updated = await tx.incident.update({
      where: { id: incident.id },
      data: {
        status: "TRIGGERED",
        resolvedAt: null,
        acknowledgedAt: null,
        reopenCount: { increment: 1 },
      },
    });
    await tx.incidentEvent.create({
      data: {
        incidentId: incident.id,
        actorId: userId,
        type: "REOPENED",
        message: "Incident reopened",
      },
    });
    return updated;
  });
}

export async function assignIncident(userId: string, incidentId: string, assigneeId: string) {
  const { incident, writable } = await loadIncident(userId, incidentId);
  assertWriter(writable);

  const target = await db.membership.findUnique({
    where: { userId_teamId: { userId: assigneeId, teamId: incident.teamId } },
    include: { user: { select: { id: true, name: true } } },
  });
  if (!target) throw new ValidationError("That person is not a member of this workspace.");

  return db.$transaction(async (tx) => {
    const updated = await tx.incident.update({
      where: { id: incident.id },
      data: { assigneeId },
    });
    await tx.incidentEvent.create({
      data: {
        incidentId: incident.id,
        actorId: userId,
        type: "ASSIGNED",
        message: `Assigned to ${target.user.name}`,
      },
    });
    return updated;
  });
}

export async function addIncidentNote(userId: string, incidentId: string, message: string) {
  const { incident, writable } = await loadIncident(userId, incidentId);
  assertWriter(writable);

  const text = message.trim();
  if (text.length === 0) throw new ValidationError("Write a note before adding it.");
  if (text.length > 5000) throw new ValidationError("Notes must be 5000 characters or fewer.");

  const count = await db.incidentEvent.count({
    where: { incidentId: incident.id, type: "NOTE" },
  });
  if (count >= 2000) throw new ValidationError("This incident has reached its note limit.");

  return db.incidentEvent.create({
    data: { incidentId: incident.id, actorId: userId, type: "NOTE", message: text },
  });
}
