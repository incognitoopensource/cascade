import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam } from "@/lib/team-service";
import { createIncident } from "@/lib/incident-service";
import { resolveIncident } from "@/lib/incident-lifecycle-service";
import { computeUptime, overallState, serviceState } from "@/lib/status";
import { buildStatusPage, subscribeToStatus } from "@/lib/status-service";
import { ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

const hours = (n: number) => n * 60 * 60 * 1000;

async function base() {
  const ada = await createUser("ada@cascade.dev", "Ada Okafor");
  const team = await createTeam(ada.id, { name: "Platform" });
  const api = await db.service.create({
    data: { teamId: team.id, name: "Public API", description: "Public endpoints" },
  });
  const billing = await db.service.create({
    data: { teamId: team.id, name: "Billing Worker" },
  });
  return { ada, team, api, billing };
}

describe("public status page", () => {
  beforeEach(resetDb);

  it("computes uptime from incident downtime within the window", () => {
    const now = new Date("2026-12-04T12:00:00Z");
    const resolved = {
      createdAt: new Date(now.getTime() - hours(2)),
      resolvedAt: now,
      status: "RESOLVED",
      severity: "SEV2",
    };

    expect(computeUptime([resolved], 24, now)).toBe(91.67);
    expect(computeUptime([], 24, now)).toBe(100);

    const open = {
      createdAt: new Date(now.getTime() - hours(1)),
      resolvedAt: null,
      status: "TRIGGERED",
      severity: "SEV1",
    };
    expect(computeUptime([open], 24, now)).toBe(95.83);
  });

  it("derives service and overall state from open severities", () => {
    expect(serviceState([])).toBe("operational");
    expect(serviceState([{ severity: "SEV3" }])).toBe("degraded");
    expect(serviceState([{ severity: "SEV1" }])).toBe("major_outage");
    expect(serviceState([{ severity: "SEV4" }, { severity: "SEV2" }])).toBe("major_outage");

    expect(overallState(["operational", "degraded"])).toBe("degraded");
    expect(overallState(["degraded", "major_outage"])).toBe("major_outage");
    expect(overallState(["operational"])).toBe("operational");
  });

  it("builds per-service state, uptime and the public timeline", async () => {
    const { ada, team, api, billing } = await base();

    const apiIncident = await createIncident(ada.id, {
      teamId: team.id,
      title: "API latency spike",
      severity: "SEV1",
      urgency: "HIGH",
      serviceId: api.id,
    });
    await db.incident.update({
      where: { id: apiIncident.id },
      data: { createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) },
    });

    const old = await createIncident(ada.id, {
      teamId: team.id,
      title: "Billing delay",
      severity: "SEV3",
      urgency: "LOW",
      serviceId: billing.id,
    });
    await resolveIncident(ada.id, old.id);
    await db.incident.update({
      where: { id: old.id },
      data: {
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        resolvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + hours(2)),
      },
    });

    const page = await buildStatusPage();

    const apiService = page.services.find((service) => service.name === "Public API")!;
    const billingService = page.services.find((service) => service.name === "Billing Worker")!;

    expect(apiService.state).toBe("major_outage");
    expect(apiService.openIncidents).toBe(1);
    expect(apiService.uptime.h24).toBeLessThan(100);

    expect(billingService.state).toBe("operational");
    expect(billingService.uptime.h24).toBe(100);
    expect(billingService.uptime.d30).toBeLessThan(100);

    expect(page.overall).toBe("major_outage");
    expect(page.timeline.map((incident) => incident.title)).toContain("API latency spike");
    expect(page.timeline.map((incident) => incident.title)).toContain("Billing delay");
  });

  it("creates subscriptions, de-duplicates them and validates input", async () => {
    const { api } = await base();

    const first = await subscribeToStatus("oncall@cascade.dev");
    expect(first.alreadySubscribed).toBe(false);
    expect(first.subscription.token.length).toBeGreaterThan(10);

    const again = await subscribeToStatus("oncall@cascade.dev");
    expect(again.alreadySubscribed).toBe(true);
    expect(again.subscription.id).toBe(first.subscription.id);

    const scoped = await subscribeToStatus("payments@cascade.dev", api.id);
    expect(scoped.subscription.serviceId).toBe(api.id);

    await expect(subscribeToStatus("not-an-email")).rejects.toBeInstanceOf(ValidationError);
    await expect(
      subscribeToStatus("someone@cascade.dev", "missing-service"),
    ).rejects.toBeInstanceOf(ValidationError);

    const page = await buildStatusPage();
    expect(page.subscriptions).toBe(2);
  });

  it("loads public page data without any session context", async () => {
    const { ada, team } = await base();
    await createIncident(ada.id, {
      teamId: team.id,
      title: "Public outage",
      severity: "SEV1",
      urgency: "HIGH",
    });

    const page = await buildStatusPage();
    expect(page.services.length).toBeGreaterThan(0);
    expect(page.generatedAt).toBeInstanceOf(Date);
    expect(Array.isArray(page.timeline)).toBe(true);
    expect(page.subscribersAll).toBeTypeOf("number");
  });
});
