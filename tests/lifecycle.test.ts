import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam } from "@/lib/team-service";
import { createIncident } from "@/lib/incident-service";
import {
  acknowledgeIncident,
  addIncidentNote,
  assignIncident,
  getIncident,
  reopenIncident,
  resolveIncident,
} from "@/lib/incident-lifecycle-service";
import { formatDuration } from "@/lib/incident-lifecycle";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

async function base() {
  const ada = await createUser("ada@cascade.dev", "Ada Okafor");
  const miguel = await createUser("miguel@cascade.dev", "Miguel Santos");
  const priya = await createUser("priya@cascade.dev", "Priya Raman");
  const team = await createTeam(ada.id, { name: "Platform" });
  await db.membership.createMany({
    data: [
      { userId: miguel.id, teamId: team.id, role: "RESPONDER" },
      { userId: priya.id, teamId: team.id, role: "VIEWER" },
    ],
  });
  const incident = await createIncident(ada.id, {
    teamId: team.id,
    title: "Elevated error rate",
    description: "5xx rate above 2%",
    severity: "SEV2",
    urgency: "HIGH",
  });
  return { ada, miguel, priya, team, incident };
}

describe("incident lifecycle", () => {
  beforeEach(resetDb);

  it("acknowledges an incident and claims ownership", async () => {
    const { ada, miguel, priya, incident } = await base();

    const updated = await acknowledgeIncident(miguel.id, incident.id);
    expect(updated.status).toBe("ACKNOWLEDGED");
    expect(updated.acknowledgedAt).toBeInstanceOf(Date);
    expect(updated.assigneeId).toBe(miguel.id);

    const data = await getIncident(ada.id, incident.id);
    expect(data.incident.events.some((event) => event.type === "ACKNOWLEDGED")).toBe(true);
    expect(data.incident.events.some((event) => event.type === "CREATED")).toBe(true);

    await expect(acknowledgeIncident(priya.id, incident.id)).rejects.toBeInstanceOf(ForbiddenError);

    const outsider = await createUser("outsider@cascade.dev", "Out Sider");
    await expect(acknowledgeIncident(outsider.id, incident.id)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("resolves an incident and records the resolution time", async () => {
    const { ada, incident } = await base();

    await acknowledgeIncident(ada.id, incident.id);
    const resolved = await resolveIncident(ada.id, incident.id);
    expect(resolved.status).toBe("RESOLVED");
    expect(resolved.resolvedAt).toBeInstanceOf(Date);
    expect(formatDuration(incident.createdAt, resolved.resolvedAt!)).toMatch(/min|h/);

    const data = await getIncident(ada.id, incident.id);
    expect(data.incident.events.filter((event) => event.type === "RESOLVED")).toHaveLength(1);

    await expect(resolveIncident(ada.id, incident.id)).rejects.toBeInstanceOf(ValidationError);
  });

  it("reopens a resolved incident and resets the resolved timestamp", async () => {
    const { ada, incident } = await base();

    await resolveIncident(ada.id, incident.id);
    const reopened = await reopenIncident(ada.id, incident.id);

    expect(reopened.status).toBe("TRIGGERED");
    expect(reopened.resolvedAt).toBeNull();
    expect(reopened.acknowledgedAt).toBeNull();
    expect(reopened.reopenCount).toBe(1);

    const data = await getIncident(ada.id, incident.id);
    expect(data.incident.events.some((event) => event.type === "REOPENED")).toBe(true);
  });

  it("assigns an incident to a workspace member and rejects outsiders", async () => {
    const { ada, miguel, team, incident } = await base();

    const assigned = await assignIncident(ada.id, incident.id, miguel.id);
    expect(assigned.assigneeId).toBe(miguel.id);

    const data = await getIncident(ada.id, incident.id);
    const event = data.incident.events.find((entry) => entry.type === "ASSIGNED");
    expect(event?.message).toContain("Miguel Santos");

    const outsider = await createUser("outsider@cascade.dev", "Out Sider");
    await expect(assignIncident(ada.id, incident.id, outsider.id)).rejects.toBeInstanceOf(
      ValidationError,
    );
    void team;
  });

  it("rejects invalid transitions and empty notes", async () => {
    const { ada, incident } = await base();

    await expect(addIncidentNote(ada.id, incident.id, "   ")).rejects.toBeInstanceOf(
      ValidationError,
    );

    await resolveIncident(ada.id, incident.id);
    await expect(acknowledgeIncident(ada.id, incident.id)).rejects.toBeInstanceOf(
      ValidationError,
    );

    const note = await addIncidentNote(ada.id, incident.id, "Checking the 5xx dashboards.");
    expect(note.type).toBe("NOTE");

    const data = await getIncident(ada.id, incident.id);
    expect(data.incident.events.some((entry) => entry.type === "NOTE")).toBe(true);
  });
});
