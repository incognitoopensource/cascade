import { db } from "./db";
import { ForbiddenError, NotFoundError, ValidationError } from "./errors";
import { slugify } from "./team-service";
import {
  computeUptime,
  overallState,
  serviceState,
} from "./status";

export const STATUS_PAGE_VISIBILITIES = ["INTERNAL", "EXTERNAL"] as const;
export type StatusPageVisibility = (typeof STATUS_PAGE_VISIBILITIES)[number];

async function requireTeamMembership(userId: string, teamId: string) {
  const membership = await db.membership.findUnique({
    where: { userId_teamId: { userId, teamId } },
  });
  if (!membership) throw new NotFoundError("Workspace not found or you do not have access.");
  return membership;
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  let suffix = 2;
  while (await db.statusPage.findUnique({ where: { slug: candidate } })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export async function createStatusPage(
  userId: string,
  input: { teamId: string; name: string; visibility: string },
) {
  const name = input.name.trim();
  if (name.length < 2) throw new ValidationError("Name must be at least 2 characters.");
  const visibility = input.visibility.toUpperCase();
  if (!STATUS_PAGE_VISIBILITIES.includes(visibility as StatusPageVisibility)) {
    throw new ValidationError("Choose internal or external visibility.");
  }

  const membership = await requireTeamMembership(userId, input.teamId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot create status pages.");

  return db.statusPage.create({
    data: {
      teamId: input.teamId,
      name,
      slug: await uniqueSlug(name),
      visibility,
      published: false,
    },
  });
}

export async function listStatusPages(userId: string) {
  return db.statusPage.findMany({
    where: { team: { memberships: { some: { userId } } } },
    include: {
      team: { select: { name: true, slug: true } },
      services: {
        include: { service: { select: { id: true, name: true } } },
      },
      _count: { select: { subscriptions: true } },
    },
    orderBy: [{ team: { name: "asc" } }, { name: "asc" }],
  });
}

export async function getStatusPageForUser(userId: string, pageId: string) {
  const page = await db.statusPage.findUnique({
    where: { id: pageId },
    include: {
      team: { select: { id: true, name: true, slug: true } },
      services: { include: { service: true }, orderBy: { service: { name: "asc" } } },
      subscriptions: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!page) throw new NotFoundError("Status page not found.");
  const membership = await requireTeamMembership(userId, page.teamId);
  return { page, membership };
}

export async function updateStatusPage(
  userId: string,
  pageId: string,
  input: {
    name?: string;
    visibility?: string;
    published?: boolean;
    serviceIds?: string[];
  },
) {
  const { page, membership } = await getStatusPageForUser(userId, pageId);
  if (membership.role === "VIEWER") throw new ForbiddenError("Viewers cannot edit status pages.");

  const data: { name?: string; visibility?: string; published?: boolean } = {};
  if (input.name !== undefined) {
    const name = input.name.trim();
    if (name.length < 2) throw new ValidationError("Name must be at least 2 characters.");
    data.name = name;
  }
  if (input.visibility !== undefined) {
    const visibility = input.visibility.toUpperCase();
    if (!STATUS_PAGE_VISIBILITIES.includes(visibility as StatusPageVisibility)) {
      throw new ValidationError("Choose internal or external visibility.");
    }
    data.visibility = visibility;
  }
  if (input.published !== undefined) data.published = input.published;

  if (input.serviceIds) {
    const services = await db.service.findMany({
      where: { id: { in: input.serviceIds } },
      select: { id: true, teamId: true },
    });
    if (services.length !== input.serviceIds.length) {
      throw new ValidationError("One of the selected services does not exist.");
    }
    if (services.some((service) => service.teamId !== page.teamId)) {
      throw new ValidationError("Services must belong to the page's workspace.");
    }
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.statusPage.update({ where: { id: page.id }, data });
    if (input.serviceIds) {
      await tx.statusPageService.deleteMany({ where: { pageId: page.id } });
      if (input.serviceIds.length > 0) {
        await tx.statusPageService.createMany({
          data: input.serviceIds.map((serviceId) => ({ pageId: page.id, serviceId })),
        });
      }
    }
    return updated;
  });
}

export async function getPublicStatusPage(slug: string) {
  const page = await db.statusPage.findFirst({
    where: { slug, published: true, visibility: "EXTERNAL" },
    include: {
      team: { select: { name: true } },
      services: { include: { service: true } },
      subscriptions: { select: { id: true } },
    },
  });
  if (!page) throw new NotFoundError("Status page not found.");
  return page;
}

export async function listPublishedExternalPages() {
  return db.statusPage.findMany({
    where: { published: true, visibility: "EXTERNAL" },
    include: {
      team: { select: { name: true } },
      services: { include: { service: { select: { id: true, name: true } } } },
    },
    orderBy: { name: "asc" },
  });
}

export async function buildStatusViewForServices(serviceIds: string[], now = new Date()) {
  const services = await db.service.findMany({
    where: { id: { in: serviceIds } },
    include: {
      team: { select: { name: true } },
      incidents: {
        select: {
          id: true,
          title: true,
          number: true,
          severity: true,
          status: true,
          createdAt: true,
          resolvedAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const mapped = services.map((service) => {
    const open = service.incidents.filter((incident) => incident.status !== "RESOLVED");
    const windows = service.incidents.filter(
      (incident) => incident.createdAt.getTime() > now.getTime() - 30 * 24 * 60 * 60 * 1000,
    );
    return {
      id: service.id,
      name: service.name,
      description: service.description,
      team: service.team.name,
      state: serviceState(open),
      openIncidents: open.length,
      uptime: {
        h24: computeUptime(windows, 24, now),
        d7: computeUptime(windows, 24 * 7, now),
        d30: computeUptime(windows, 24 * 30, now),
      },
    };
  });

  const timeline = await db.incident.findMany({
    where: { serviceId: { in: serviceIds } },
    include: {
      service: { select: { id: true, name: true } },
      team: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  return {
    services: mapped,
    overall: overallState(mapped.map((service) => service.state)),
    timeline,
    generatedAt: now,
  };
}

export async function teamServices(teamId: string) {
  return db.service.findMany({
    where: { teamId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
