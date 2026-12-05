import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam } from "@/lib/team-service";
import { createService } from "@/lib/service-service";
import {
  buildStatusViewForServices,
  createStatusPage,
  getPublicStatusPage,
  getStatusPageForUser,
  updateStatusPage,
} from "@/lib/status-page-service";
import { subscribeToStatus } from "@/lib/status-service";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

async function base() {
  const ada = await createUser("ada@cascade.dev", "Ada Okafor");
  const priya = await createUser("priya@cascade.dev", "Priya Raman");
  const team = await createTeam(ada.id, { name: "Platform" });
  await db.membership.create({ data: { userId: priya.id, teamId: team.id, role: "VIEWER" } });
  const api = await createService(ada.id, { teamId: team.id, name: "Public API" });
  const cdn = await createService(ada.id, { teamId: team.id, name: "Edge CDN" });
  return { ada, priya, team, api, cdn };
}

describe("status pages", () => {
  beforeEach(resetDb);

  it("creates an internal/external page with a unique slug", async () => {
    const { ada, priya, team } = await base();

    const page = await createStatusPage(ada.id, {
      teamId: team.id,
      name: "Cascade Platform Status",
      visibility: "EXTERNAL",
    });
    expect(page.slug).toBe("cascade-platform-status");
    expect(page.visibility).toBe("EXTERNAL");
    expect(page.published).toBe(false);

    const second = await createStatusPage(ada.id, {
      teamId: team.id,
      name: "Cascade Platform Status",
      visibility: "INTERNAL",
    });
    expect(second.slug).toBe("cascade-platform-status-2");

    await expect(
      createStatusPage(priya.id, { teamId: team.id, name: "Viewer page", visibility: "EXTERNAL" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("only allows services from the page's workspace", async () => {
    const { ada, team, api } = await base();
    const jonas = await createUser("jonas@cascade.dev", "Jonas Weber");
    const other = await createTeam(jonas.id, { name: "Payments" });
    const checkout = await createService(jonas.id, { teamId: other.id, name: "Checkout API" });

    const page = await createStatusPage(ada.id, {
      teamId: team.id,
      name: "Platform status",
      visibility: "EXTERNAL",
    });

    await expect(
      updateStatusPage(ada.id, page.id, { serviceIds: [api.id, checkout.id] }),
    ).rejects.toBeInstanceOf(ValidationError);

    await updateStatusPage(ada.id, page.id, { serviceIds: [api.id] });
    const data = await getStatusPageForUser(ada.id, page.id);
    expect(data.page.services.map((entry) => entry.serviceId)).toEqual([api.id]);

    await updateStatusPage(ada.id, page.id, { serviceIds: [] });
    const cleared = await getStatusPageForUser(ada.id, page.id);
    expect(cleared.page.services).toHaveLength(0);
  });

  it("serves published external pages publicly and hides drafts/internal pages", async () => {
    const { ada, team, api } = await base();

    const external = await createStatusPage(ada.id, {
      teamId: team.id,
      name: "Public status",
      visibility: "EXTERNAL",
    });
    await updateStatusPage(ada.id, external.id, { serviceIds: [api.id] });

    await expect(getPublicStatusPage(external.slug)).rejects.toBeInstanceOf(NotFoundError);

    await updateStatusPage(ada.id, external.id, { published: true });
    const page = await getPublicStatusPage(external.slug);
    expect(page.name).toBe("Public status");
    expect(page.services).toHaveLength(1);

    const internal = await createStatusPage(ada.id, {
      teamId: team.id,
      name: "Internal status",
      visibility: "INTERNAL",
    });
    await updateStatusPage(ada.id, internal.id, { published: true });
    await expect(getPublicStatusPage(internal.slug)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("builds scoped health and incident views for a page", async () => {
    const { ada, team, api, cdn } = await base();
    const { createIncident } = await import("@/lib/incident-service");

    await createIncident(ada.id, {
      teamId: team.id,
      title: "API latency",
      severity: "SEV1",
      urgency: "HIGH",
      serviceId: api.id,
    });

    const view = await buildStatusViewForServices([api.id]);
    expect(view.services).toHaveLength(1);
    expect(view.services[0].state).toBe("major_outage");
    expect(view.overall).toBe("major_outage");
    expect(view.timeline.map((incident) => incident.title)).toEqual(["API latency"]);

    const empty = await buildStatusViewForServices([cdn.id]);
    expect(empty.services[0].state).toBe("operational");
    expect(empty.timeline).toHaveLength(0);
  });

  it("scopes subscriptions to a page and de-duplicates them", async () => {
    const { ada, team } = await base();
    const page = await createStatusPage(ada.id, {
      teamId: team.id,
      name: "Subscribed status",
      visibility: "EXTERNAL",
    });

    const first = await subscribeToStatus("oncall@cascade.dev", undefined, page.id);
    expect(first.alreadySubscribed).toBe(false);

    const again = await subscribeToStatus("oncall@cascade.dev", undefined, page.id);
    expect(again.alreadySubscribed).toBe(true);

    const other = await subscribeToStatus("other@cascade.dev", undefined, page.id);
    expect(other.subscription.pageId).toBe(page.id);

    const data = await getStatusPageForUser(ada.id, page.id);
    expect(data.page.subscriptions).toHaveLength(2);

    await expect(
      subscribeToStatus("someone@cascade.dev", undefined, "missing-page"),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
