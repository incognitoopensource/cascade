import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { AppError, ForbiddenError, NotFoundError } from "./errors";
import { createIntegrationSchema, parseOrThrow } from "./validation";
import { parseAlertPayload, parseEmailAlert } from "./alert-parser";
import { createIncident } from "./incident-service";

async function requireTeamMembership(userId: string, teamId: string) {
  const membership = await db.membership.findUnique({
    where: { userId_teamId: { userId, teamId } },
  });
  if (!membership) throw new NotFoundError("Workspace not found or you do not have access.");
  return membership;
}

async function loadIntegrationForUser(userId: string, integrationId: string) {
  const integration = await db.integration.findUnique({
    where: { id: integrationId },
    include: {
      team: { select: { id: true, name: true, slug: true } },
      createdBy: { select: { id: true, name: true } },
      events: {
        include: { incident: { select: { id: true, number: true, title: true } } },
        orderBy: { createdAt: "desc" },
        take: 25,
      },
    },
  });
  if (!integration) throw new NotFoundError("Integration not found.");
  const membership = await requireTeamMembership(userId, integration.teamId);
  return { integration, membership };
}

export function computeSignature(secret: string, rawBody: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

/** Accepts `v1=<hex>` entries (comma separated) or a bare hex signature. */
export function verifySignature(secret: string, rawBody: string, header: string | null): boolean {
  if (!header) return false;
  const expected = computeSignature(secret, rawBody);
  const candidates = header
    .split(",")
    .map((part) => part.trim())
    .map((part) => (part.startsWith("v1=") ? part.slice(3) : part))
    .filter(Boolean);

  return candidates.some((candidate) => {
    if (candidate.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(candidate, "utf8"), Buffer.from(expected, "utf8"));
  });
}

export async function createIntegration(userId: string, input: unknown) {
  const data = parseOrThrow(createIntegrationSchema, input);
  const membership = await requireTeamMembership(userId, data.teamId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot create integrations.");

  return db.integration.create({
    data: {
      teamId: data.teamId,
      name: data.name,
      kind: data.kind,
      secret: randomBytes(32).toString("hex"),
      createdById: userId,
    },
  });
}

export async function listIntegrations(userId: string) {
  return db.integration.findMany({
    where: { team: { memberships: { some: { userId } } } },
    include: {
      team: { select: { name: true, slug: true } },
      events: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: [{ team: { name: "asc" } }, { name: "asc" }],
  });
}

export async function getIntegration(userId: string, integrationId: string) {
  return loadIntegrationForUser(userId, integrationId);
}

export type IntegrationHealth = "healthy" | "failing" | "idle";

export function integrationHealth(integration: {
  lastEventAt: Date | null;
  events: Array<{ status: string }>;
}): IntegrationHealth {
  const last = integration.events[0];
  if (!last) return "idle";
  if (last.status !== "ACCEPTED") return "failing";
  if (
    integration.lastEventAt &&
    integration.lastEventAt.getTime() > Date.now() - 24 * 60 * 60 * 1000
  ) {
    return "healthy";
  }
  return "idle";
}

async function recordEvent(input: {
  integrationId: string;
  status: "ACCEPTED" | "REJECTED" | "FAILED";
  message: string | null;
  payload: string;
  incidentId?: string | null;
}) {
  return db.integrationEvent.create({
    data: {
      integrationId: input.integrationId,
      status: input.status,
      message: input.message,
      payload: input.payload.slice(0, 4000),
      incidentId: input.incidentId ?? null,
    },
  });
}

export type IngestResult =
  | { status: "accepted"; incidentNumber: number; incidentId: string }
  | { status: "rejected"; reason: "signature" | "payload"; message: string };

export async function ingestWebhook(input: {
  integrationId: string;
  rawBody: string;
  signature: string | null;
}): Promise<IngestResult> {
  const integration = await db.integration.findUnique({
    where: { id: input.integrationId },
    include: { createdBy: { select: { id: true } } },
  });
  if (!integration) throw new NotFoundError("Integration not found.");

  const now = new Date();

  if (!verifySignature(integration.secret, input.rawBody, input.signature)) {
    await recordEvent({
      integrationId: integration.id,
      status: "REJECTED",
      message: "Invalid signature.",
      payload: input.rawBody,
    });
    await db.integration.update({ where: { id: integration.id }, data: { lastEventAt: now } });
    return { status: "rejected", reason: "signature", message: "Invalid signature." };
  }

  let alert;
  try {
    alert = parseAlertPayload(input.rawBody);
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Invalid payload.";
    await recordEvent({
      integrationId: integration.id,
      status: "REJECTED",
      message,
      payload: input.rawBody,
    });
    await db.integration.update({ where: { id: integration.id }, data: { lastEventAt: now } });
    return { status: "rejected", reason: "payload", message };
  }

  const incident = await createIncident(integration.createdById, {
    teamId: integration.teamId,
    title: alert.title,
    description: alert.description ?? "",
    severity: alert.severity,
    urgency: alert.urgency,
  });

  await recordEvent({
    integrationId: integration.id,
    status: "ACCEPTED",
    message: `Mapped to incident #${incident.number}`,
    payload: input.rawBody,
    incidentId: incident.id,
  });
  await db.integration.update({ where: { id: integration.id }, data: { lastEventAt: now } });

  return { status: "accepted", incidentNumber: incident.number, incidentId: incident.id };
}

export async function ingestTestWebhook(
  userId: string,
  integrationId: string,
  rawPayload: string,
) {
  const { integration, membership } = await loadIntegrationForUser(userId, integrationId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot send test alerts.");

  const signature = computeSignature(integration.secret, rawPayload);
  return ingestWebhook({ integrationId, rawBody: rawPayload, signature: `v1=${signature}` });
}

export async function ingestTestEmail(
  userId: string,
  integrationId: string,
  subject: string,
  body: string,
) {
  const { integration, membership } = await loadIntegrationForUser(userId, integrationId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot send test emails.");

  const alert = parseEmailAlert(subject, body);
  const incident = await createIncident(integration.createdById, {
    teamId: integration.teamId,
    title: alert.title,
    description: alert.description ?? "",
    severity: alert.severity,
    urgency: alert.urgency,
  });

  await recordEvent({
    integrationId,
    status: "ACCEPTED",
    message: `Email alert mapped to incident #${incident.number}`,
    payload: JSON.stringify({ subject, body: body.slice(0, 2000) }),
    incidentId: incident.id,
  });
  await db.integration.update({ where: { id: integrationId }, data: { lastEventAt: new Date() } });

  return incident;
}
