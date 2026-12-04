import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam } from "@/lib/team-service";
import {
  computeSignature,
  createIntegration,
  getIntegration,
  ingestTestEmail,
  ingestTestWebhook,
  ingestWebhook,
  integrationHealth,
} from "@/lib/integration-service";
import { parseAlertPayload, parseEmailAlert } from "@/lib/alert-parser";
import { ForbiddenError, ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

async function base() {
  const ada = await createUser("ada@cascade.dev", "Ada Okafor");
  const priya = await createUser("priya@cascade.dev", "Priya Raman");
  const team = await createTeam(ada.id, { name: "Platform" });
  await db.membership.create({ data: { userId: priya.id, teamId: team.id, role: "VIEWER" } });
  const integration = await createIntegration(ada.id, {
    teamId: team.id,
    name: "Monitoring webhook",
    kind: "WEBHOOK",
  });
  return { ada, priya, team, integration };
}

describe("integrations (webhooks & email)", () => {
  beforeEach(resetDb);

  it("accepts a signed webhook and maps the alert to an incident", async () => {
    const { ada, team, integration } = await base();
    const body = JSON.stringify({
      title: "CPU saturation on web-01",
      severity: "critical",
      description: "CPU above 95% for five minutes.",
    });

    const result = await ingestWebhook({
      integrationId: integration.id,
      rawBody: body,
      signature: `v1=${computeSignature(integration.secret, body)}`,
    });

    expect(result.status).toBe("accepted");

    const incident = await db.incident.findFirstOrThrow({ where: { teamId: team.id } });
    expect(incident.title).toBe("CPU saturation on web-01");
    expect(incident.severity).toBe("SEV1");
    expect(incident.urgency).toBe("HIGH");
    expect(incident.createdById).toBe(ada.id);

    const data = await getIntegration(ada.id, integration.id);
    expect(data.integration.events[0].status).toBe("ACCEPTED");
    expect(data.integration.events[0].incidentId).toBe(incident.id);
    expect(data.integration.lastEventAt).toBeInstanceOf(Date);
  });

  it("rejects an invalid signature without creating an incident", async () => {
    const { ada, integration } = await base();
    const body = JSON.stringify({ title: "Should not pass", severity: "warning" });

    const result = await ingestWebhook({
      integrationId: integration.id,
      rawBody: body,
      signature: `v1=${"0".repeat(64)}`,
    });

    expect(result.status).toBe("rejected");
    if (result.status === "rejected") expect(result.reason).toBe("signature");

    expect(await db.incident.count()).toBe(0);
    const data = await getIntegration(ada.id, integration.id);
    expect(data.integration.events[0].status).toBe("REJECTED");
    expect(data.integration.events[0].message).toBe("Invalid signature.");
  });

  it("parses alert JSON and email alerts into incident fields", () => {
    expect(parseAlertPayload(JSON.stringify({ title: "Disk full", severity: "warning" }))).toMatchObject({
      title: "Disk full",
      severity: "SEV3",
      urgency: "LOW",
    });

    expect(
      parseAlertPayload(JSON.stringify({ summary: "API error", severity: "error", urgency: "high" })),
    ).toMatchObject({ title: "API error", severity: "SEV2", urgency: "HIGH" });

    expect(parseAlertPayload(JSON.stringify({ title: "Info", severity: "SEV-5" })).severity).toBe("SEV5");

    expect(() => parseAlertPayload("not json")).toThrow(ValidationError);
    expect(() => parseAlertPayload(JSON.stringify({ severity: "critical" }))).toThrow(ValidationError);

    const email = parseEmailAlert("Database pool exhausted", "Alerts fired at 95% usage.");
    expect(email.title).toBe("Database pool exhausted");
    expect(email.description).toContain("95%");
    expect(email.severity).toBe("SEV3");
  });

  it("derives integration health from accepted and rejected events", async () => {
    const { ada, integration } = await base();

    let data = await getIntegration(ada.id, integration.id);
    expect(integrationHealth(data.integration)).toBe("idle");

    const body = JSON.stringify({ title: "Healthy alert", severity: "info" });
    await ingestWebhook({
      integrationId: integration.id,
      rawBody: body,
      signature: `v1=${computeSignature(integration.secret, body)}`,
    });

    data = await getIntegration(ada.id, integration.id);
    expect(integrationHealth(data.integration)).toBe("healthy");

    await ingestWebhook({
      integrationId: integration.id,
      rawBody: body,
      signature: "v1=deadbeef",
    });

    data = await getIntegration(ada.id, integration.id);
    expect(integrationHealth(data.integration)).toBe("failing");
  });

  it("rejects invalid payloads, viewer writes and supports email mapping", async () => {
    const { ada, priya, integration } = await base();

    const result = await ingestWebhook({
      integrationId: integration.id,
      rawBody: "{not valid json",
      signature: `v1=${computeSignature(integration.secret, "{not valid json")}`,
    });
    expect(result.status).toBe("rejected");
    if (result.status === "rejected") expect(result.reason).toBe("payload");
    expect(await db.incident.count()).toBe(0);

    await expect(
      createIntegration(priya.id, { teamId: integration.teamId, name: "Viewer hook", kind: "WEBHOOK" }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      ingestTestWebhook(priya.id, integration.id, JSON.stringify({ title: "Nope" })),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const emailIntegration = await createIntegration(ada.id, {
      teamId: integration.teamId,
      name: "Alert email",
      kind: "EMAIL",
    });
    const incident = await ingestTestEmail(
      ada.id,
      emailIntegration.id,
      "Database pool exhausted",
      "Pool usage above 95%.",
    );
    expect(incident.title).toBe("Database pool exhausted");
    expect(incident.severity).toBe("SEV3");
  });
});
