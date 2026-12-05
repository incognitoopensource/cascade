import { randomBytes } from "node:crypto";
import { db } from "./db";
import { ValidationError } from "./errors";
import { z } from "zod";
import { emailSchema, parseOrThrow } from "./validation";
import {
  computeUptime,
  overallState,
  serviceState,
  type ServiceState,
} from "./status";

const subscriptionSchema = z.object({
  email: emailSchema,
  serviceId: z.string().min(1).optional(),
  pageId: z.string().min(1).optional(),
});

export interface StatusService {
  id: string;
  name: string;
  description: string | null;
  team: string;
  state: ServiceState;
  uptime: { h24: number; d7: number; d30: number };
  openIncidents: number;
}

export async function buildStatusPage(now = new Date()) {
  const services = await db.service.findMany({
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
    orderBy: [{ team: { name: "asc" } }, { name: "asc" }],
  });

  const mapped: StatusService[] = services.map((service) => {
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
    include: {
      service: { select: { id: true, name: true } },
      team: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  const [subscriptions, subscribersAll] = await Promise.all([
    db.statusSubscription.count(),
    db.statusSubscription.count({ where: { serviceId: null } }),
  ]);

  return {
    services: mapped,
    overall: overallState(mapped.map((service) => service.state)),
    timeline,
    subscriptions,
    subscribersAll,
    generatedAt: now,
  };
}

export async function subscribeToStatus(email: string, serviceId?: string, pageId?: string) {
  const data = parseOrThrow(subscriptionSchema, { email, serviceId, pageId });

  if (data.serviceId) {
    const service = await db.service.findUnique({ where: { id: data.serviceId } });
    if (!service) throw new ValidationError("That service does not exist.");
  }
  if (data.pageId) {
    const page = await db.statusPage.findUnique({ where: { id: data.pageId } });
    if (!page) throw new ValidationError("That status page does not exist.");
  }

  const existing = await db.statusSubscription.findFirst({
    where: {
      email: data.email,
      serviceId: data.serviceId ?? null,
      pageId: data.pageId ?? null,
    },
  });
  if (existing) return { subscription: existing, alreadySubscribed: true };

  const subscription = await db.statusSubscription.create({
    data: {
      email: data.email,
      serviceId: data.serviceId ?? null,
      pageId: data.pageId ?? null,
      token: randomBytes(16).toString("hex"),
    },
  });

  return { subscription, alreadySubscribed: false };
}

export async function listSubscriptions() {
  return db.statusSubscription.findMany({
    include: { service: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}
