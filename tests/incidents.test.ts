import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam } from "@/lib/team-service";
import {
  createIncident,
  incidentCounts,
  listIncidents,
  writableTeams,
} from "@/lib/incident-service";
import { createService } from "@/lib/service-service";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

async function seedTeam(email: string, name: string, teamName: string) {
  const user = await createUser(email, name);
  const team = await createTeam(user.id, { name: teamName });
  return { user, team };
}

describe("incident feed", () => {
  beforeEach(resetDb);

  it("lists only incidents from the caller's workspaces", async () => {
    const ada = await seedTeam("ada@cascade.dev", "Ada Okafor", "Platform");
    const jonas = await seedTeam("jonas@cascade.dev", "Jonas Weber", "Payments");

    await createIncident(ada.user.id, {
      teamId: ada.team.id,
      title: "API latency spike",
      severity: "SEV1",
      urgency: "HIGH",
    });
    await createIncident(jonas.user.id, {
      teamId: jonas.team.id,
      title: "Ledger mismatch",
      severity: "SEV2",
      urgency: "HIGH",
    });

    const adaFeed = await listIncidents(ada.user.id);
    expect(adaFeed.map((incident) => incident.title)).toEqual(["API latency spike"]);

    const jonasFeed = await listIncidents(jonas.user.id);
    expect(jonasFeed.map((incident) => incident.title)).toEqual(["Ledger mismatch"]);
  });

  it("filters by severity and hides resolved incidents by default", async () => {
    const ada = await seedTeam("ada@cascade.dev", "Ada Okafor", "Platform");

    await createIncident(ada.user.id, {
      teamId: ada.team.id,
      title: "Critical edge outage",
      severity: "SEV1",
      urgency: "HIGH",
    });
    const minor = await createIncident(ada.user.id, {
      teamId: ada.team.id,
      title: "Minor cache drop",
      severity: "SEV4",
      urgency: "LOW",
    });
    await db.incident.update({ where: { id: minor.id }, data: { status: "RESOLVED" } });

    const sev1 = await listIncidents(ada.user.id, { severity: "SEV1" });
    expect(sev1).toHaveLength(1);
    expect(sev1[0].title).toBe("Critical edge outage");

    const openFeed = await listIncidents(ada.user.id);
    expect(openFeed.map((incident) => incident.title)).toEqual(["Critical edge outage"]);

    const resolvedOnly = await listIncidents(ada.user.id, { statuses: ["RESOLVED"] });
    expect(resolvedOnly.map((incident) => incident.title)).toEqual(["Minor cache drop"]);
  });

  it("searches titles and descriptions case-insensitively", async () => {
    const ada = await seedTeam("ada@cascade.dev", "Ada Okafor", "Platform");

    await createIncident(ada.user.id, {
      teamId: ada.team.id,
      title: "Checkout errors on mobile",
      description: "Spike in 5xx responses from the payment sheet",
      severity: "SEV2",
      urgency: "HIGH",
    });
    await createIncident(ada.user.id, {
      teamId: ada.team.id,
      title: "Nightly build flake",
      severity: "SEV5",
      urgency: "LOW",
    });

    const byTitle = await listIncidents(ada.user.id, { q: "CHECKOUT" });
    expect(byTitle).toHaveLength(1);

    const byDescription = await listIncidents(ada.user.id, { q: "payment sheet" });
    expect(byDescription.map((incident) => incident.title)).toEqual(["Checkout errors on mobile"]);

    const none = await listIncidents(ada.user.id, { q: "no-such-incident" });
    expect(none).toHaveLength(0);
  });

  it("creates incidents with per-team numbering and rejects viewers", async () => {
    const ada = await seedTeam("ada@cascade.dev", "Ada Okafor", "Platform");
    const priya = await createUser("priya@cascade.dev", "Priya Raman");
    await db.membership.create({
      data: { userId: priya.id, teamId: ada.team.id, role: "VIEWER" },
    });

    const first = await createIncident(ada.user.id, {
      teamId: ada.team.id,
      title: "First declared incident",
      severity: "SEV3",
      urgency: "HIGH",
    });
    const second = await createIncident(ada.user.id, {
      teamId: ada.team.id,
      title: "Second declared incident",
      severity: "SEV3",
      urgency: "LOW",
    });

    expect(first.number).toBe(1);
    expect(second.number).toBe(2);
    expect(first.status).toBe("TRIGGERED");
    expect((await incidentCounts(ada.user.id)).TRIGGERED).toBe(2);

    const teamsForViewer = await writableTeams(priya.id);
    expect(teamsForViewer).toHaveLength(0);

    await expect(
      createIncident(priya.id, {
        teamId: ada.team.id,
        title: "Viewer incident",
        severity: "SEV3",
        urgency: "HIGH",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      createIncident(ada.user.id, {
        teamId: ada.team.id,
        title: "AB",
        severity: "SEV9",
        urgency: "HIGH",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("links incidents to a service in the same workspace only", async () => {
    const ada = await seedTeam("ada@cascade.dev", "Ada Okafor", "Platform");
    const api = await createService(ada.user.id, {
      teamId: ada.team.id,
      name: "Public API",
    });

    const incident = await createIncident(ada.user.id, {
      teamId: ada.team.id,
      title: "API latency spike",
      severity: "SEV1",
      urgency: "HIGH",
      serviceId: api.id,
    });
    expect(incident.serviceId).toBe(api.id);

    const jonas = await seedTeam("jonas@cascade.dev", "Jonas Weber", "Payments");
    const checkout = await createService(jonas.user.id, {
      teamId: jonas.team.id,
      name: "Checkout API",
    });

    await expect(
      createIncident(ada.user.id, {
        teamId: ada.team.id,
        title: "Cross-workspace service",
        severity: "SEV2",
        urgency: "HIGH",
        serviceId: checkout.id,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("returns an empty feed for a workspace with no incidents", async () => {
    const ada = await seedTeam("ada@cascade.dev", "Ada Okafor", "Platform");

    const feed = await listIncidents(ada.user.id);
    expect(feed).toEqual([]);

    const counts = await incidentCounts(ada.user.id);
    expect(counts).toEqual({ TRIGGERED: 0, ACKNOWLEDGED: 0, RESOLVED: 0 });
  });
});
