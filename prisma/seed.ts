import { PrismaClient, type Role } from "@prisma/client";
import { hashPassword } from "../lib/password";
import { hashToken } from "../lib/auth-service";
import { zonedToUtc } from "../lib/tz";

const db = new PrismaClient();

const DEMO_PASSWORD = "demo1234";

async function main() {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const people = [
    { email: "ada@cascade.dev", name: "Ada Okafor" },
    { email: "miguel@cascade.dev", name: "Miguel Santos" },
    { email: "priya@cascade.dev", name: "Priya Raman" },
    { email: "jonas@cascade.dev", name: "Jonas Weber" },
    { email: "lena@cascade.dev", name: "Lena Fischer" },
    { email: "sam@cascade.dev", name: "Sam Ortiz" },
  ];

  const users: Record<string, string> = {};
  for (const person of people) {
    const user = await db.user.upsert({
      where: { email: person.email },
      update: { name: person.name },
      create: { ...person, passwordHash },
    });
    users[person.email] = user.id;
  }

  const platform = await db.team.upsert({
    where: { slug: "platform" },
    update: {},
    create: {
      name: "Platform",
      slug: "platform",
      description: "Core infrastructure, APIs and the public edge.",
    },
  });

  const payments = await db.team.upsert({
    where: { slug: "payments" },
    update: {},
    create: {
      name: "Payments",
      slug: "payments",
      description: "Checkout, billing and settlement pipelines.",
    },
  });

  const memberships: Array<{ email: string; teamId: string; role: Role }> = [
    { email: "ada@cascade.dev", teamId: platform.id, role: "ADMIN" },
    { email: "miguel@cascade.dev", teamId: platform.id, role: "RESPONDER" },
    { email: "priya@cascade.dev", teamId: platform.id, role: "VIEWER" },
    { email: "jonas@cascade.dev", teamId: payments.id, role: "ADMIN" },
    { email: "lena@cascade.dev", teamId: payments.id, role: "MEMBER" },
    { email: "ada@cascade.dev", teamId: payments.id, role: "VIEWER" },
  ];

  for (const m of memberships) {
    await db.membership.upsert({
      where: { userId_teamId: { userId: users[m.email], teamId: m.teamId } },
      update: { role: m.role },
      create: { userId: users[m.email], teamId: m.teamId, role: m.role },
    });
  }

  const demoInviteToken = "demo-invite-sam";
  await db.invite.upsert({
    where: { tokenHash: hashToken(demoInviteToken) },
    update: {},
    create: {
      email: "sam@cascade.dev",
      role: "MEMBER",
      teamId: platform.id,
      invitedById: users["ada@cascade.dev"],
      tokenHash: hashToken(demoInviteToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const incidentSeeds: Array<{
    team: typeof platform;
    title: string;
    description: string;
    severity: "SEV1" | "SEV2" | "SEV3" | "SEV4" | "SEV5";
    status: "TRIGGERED" | "ACKNOWLEDGED" | "RESOLVED";
    urgency: "HIGH" | "LOW";
    hoursAgo: number;
    by: string;
  }> = [
    {
      team: platform,
      title: "Public API latency above 2s at the edge",
      description: "p99 latency crossed 2.1s for five minutes on the public edge; error budget burn is accelerating.",
      severity: "SEV1",
      status: "TRIGGERED",
      urgency: "HIGH",
      hoursAgo: 0.4,
      by: "ada@cascade.dev",
    },
    {
      team: platform,
      title: "Auth service token refresh failures",
      description: "Refresh endpoint returning 500s for roughly 4% of calls after the last deploy.",
      severity: "SEV2",
      status: "ACKNOWLEDGED",
      urgency: "HIGH",
      hoursAgo: 1.8,
      by: "miguel@cascade.dev",
    },
    {
      team: platform,
      title: "CDN cache hit-ratio drop in eu-west",
      description: "Hit ratio fell from 94% to 71% after a purging job ran twice.",
      severity: "SEV2",
      status: "TRIGGERED",
      urgency: "HIGH",
      hoursAgo: 3.5,
      by: "ada@cascade.dev",
    },
    {
      team: platform,
      title: "CI queue backlog above 30 minutes",
      description: "Runner pool saturated; average wait 34 minutes for medium jobs.",
      severity: "SEV4",
      status: "TRIGGERED",
      urgency: "LOW",
      hoursAgo: 6,
      by: "ada@cascade.dev",
    },
    {
      team: platform,
      title: "Terraform plan drift on staging cluster",
      description: "Manual console change bypassed IaC; drift detected in the nightly plan.",
      severity: "SEV3",
      status: "RESOLVED",
      urgency: "LOW",
      hoursAgo: 27,
      by: "miguel@cascade.dev",
    },
    {
      team: platform,
      title: "Nightly build flake in payments-mock",
      description: "Intermittent timeout in the mock service harness; retried green.",
      severity: "SEV5",
      status: "RESOLVED",
      urgency: "LOW",
      hoursAgo: 52,
      by: "ada@cascade.dev",
    },
    {
      team: payments,
      title: "Card authorization timeouts at processor",
      description: "Processor p99 authorization time is 8s; a subset of checkouts is failing.",
      severity: "SEV1",
      status: "ACKNOWLEDGED",
      urgency: "HIGH",
      hoursAgo: 0.9,
      by: "jonas@cascade.dev",
    },
    {
      team: payments,
      title: "Ledger reconciliation mismatch",
      description: "Daily reconciliation flags a 0.3% mismatch between ledger and processor settlement.",
      severity: "SEV2",
      status: "TRIGGERED",
      urgency: "HIGH",
      hoursAgo: 2.6,
      by: "lena@cascade.dev",
    },
    {
      team: payments,
      title: "Processor webhook retries spiking",
      description: "Webhook retry volume up 6x after a partner configuration change.",
      severity: "SEV3",
      status: "TRIGGERED",
      urgency: "HIGH",
      hoursAgo: 5.2,
      by: "jonas@cascade.dev",
    },
    {
      team: payments,
      title: "Invoice PDF rendering delays",
      description: "PDF generation queue peaked at 12 minutes; customer reports only.",
      severity: "SEV3",
      status: "RESOLVED",
      urgency: "LOW",
      hoursAgo: 30,
      by: "lena@cascade.dev",
    },
    {
      team: payments,
      title: "Sandbox API key rotation reminder",
      description: "Scheduled rotation is due for the sandbox integration keys.",
      severity: "SEV5",
      status: "TRIGGERED",
      urgency: "LOW",
      hoursAgo: 11,
      by: "jonas@cascade.dev",
    },
  ];

  const existingIncidents = await db.incident.count();
  if (existingIncidents === 0) {
    const counters: Record<string, number> = {};
    for (const seed of incidentSeeds) {
      const teamKey = seed.team.slug;
      counters[teamKey] = (counters[teamKey] ?? 0) + 1;
      await db.incident.create({
        data: {
          teamId: seed.team.id,
          number: counters[teamKey],
          title: seed.title,
          description: seed.description,
          severity: seed.severity,
          status: seed.status,
          urgency: seed.urgency,
          createdById: users[seed.by],
          createdAt: new Date(Date.now() - seed.hoursAgo * 60 * 60 * 1000),
        },
      });
    }
  }

  const existingSchedules = await db.schedule.count();
  if (existingSchedules === 0) {
    const platformAnchor = zonedToUtc("2026-01-05", "09:00", "Asia/Kolkata");
    const platformSchedule = await db.schedule.create({
      data: {
        teamId: platform.id,
        name: "Platform on-call",
        timezone: "Asia/Kolkata",
        shiftLengthHours: 168,
        anchorAt: platformAnchor,
        members: {
          create: [
            { userId: users["ada@cascade.dev"], position: 1 },
            { userId: users["miguel@cascade.dev"], position: 2 },
            { userId: users["priya@cascade.dev"], position: 3 },
          ],
        },
      },
    });

    await db.override.create({
      data: {
        scheduleId: platformSchedule.id,
        userId: users["priya@cascade.dev"],
        createdById: users["ada@cascade.dev"],
        startsAt: new Date(platformAnchor.getTime() + 7 * 24 * 60 * 60 * 1000),
        endsAt: new Date(platformAnchor.getTime() + 8 * 24 * 60 * 60 * 1000),
        reason: "Priya covers Miguel's week while he travels",
      },
    });

    const paymentsAnchor = zonedToUtc("2026-01-05", "09:00", "America/Los_Angeles");
    const paymentsSchedule = await db.schedule.create({
      data: {
        teamId: payments.id,
        name: "Payments rotation",
        timezone: "America/Los_Angeles",
        shiftLengthHours: 168,
        anchorAt: paymentsAnchor,
        members: {
          create: [
            { userId: users["jonas@cascade.dev"], position: 1 },
            { userId: users["lena@cascade.dev"], position: 2 },
            { userId: users["ada@cascade.dev"], position: 3 },
          ],
        },
      },
    });

    await db.override.create({
      data: {
        scheduleId: paymentsSchedule.id,
        userId: users["jonas@cascade.dev"],
        createdById: users["jonas@cascade.dev"],
        startsAt: new Date(paymentsAnchor.getTime() + 7 * 24 * 60 * 60 * 1000),
        endsAt: new Date(paymentsAnchor.getTime() + 9 * 24 * 60 * 60 * 1000),
        reason: "Shift swap",
      },
    });
  }

  const existingEvents = await db.incidentEvent.count();
  if (existingEvents === 0) {
    const incidentRows = await db.incident.findMany({ orderBy: { createdAt: "asc" } });
    for (const incident of incidentRows) {
      const owner =
        incident.teamId === platform.id ? users["ada@cascade.dev"] : users["jonas@cascade.dev"];
      await db.incidentEvent.create({
        data: {
          incidentId: incident.id,
          actorId: incident.createdById,
          type: "CREATED",
          message: "Incident declared",
          createdAt: incident.createdAt,
        },
      });

      if (incident.status === "ACKNOWLEDGED" || incident.status === "RESOLVED") {
        const ackAt = new Date(Math.min(incident.createdAt.getTime() + 10 * 60 * 1000, Date.now() - 60 * 1000));
        await db.incident.update({
          where: { id: incident.id },
          data: { assigneeId: owner, acknowledgedAt: ackAt },
        });
        await db.incidentEvent.create({
          data: {
            incidentId: incident.id,
            actorId: owner,
            type: "ACKNOWLEDGED",
            message: "Incident acknowledged",
            createdAt: ackAt,
          },
        });
      }

      if (incident.status === "RESOLVED") {
        const resolveAt = new Date(Math.min(incident.createdAt.getTime() + 90 * 60 * 1000, Date.now() - 30 * 1000));
        await db.incident.update({ where: { id: incident.id }, data: { resolvedAt: resolveAt } });
        await db.incidentEvent.create({
          data: {
            incidentId: incident.id,
            actorId: owner,
            type: "RESOLVED",
            message: "Incident resolved",
            createdAt: resolveAt,
          },
        });
      }
    }
  }

  const existingPolicies = await db.escalationPolicy.count();
  if (existingPolicies === 0) {
    const platformSchedule = await db.schedule.findFirst({
      where: { teamId: platform.id, name: "Platform on-call" },
    });
    const paymentsSchedule = await db.schedule.findFirst({
      where: { teamId: payments.id, name: "Payments rotation" },
    });

    if (platformSchedule && paymentsSchedule) {
      await db.escalationPolicy.create({
        data: {
          teamId: platform.id,
          name: "Platform escalation",
          description: "Primary platform responders, then engineering leads.",
          repeatCount: 0,
          rules: {
            create: [
              {
                position: 1,
                delayMinutes: 5,
                targetType: "SCHEDULE",
                scheduleId: platformSchedule.id,
              },
              {
                position: 2,
                delayMinutes: 10,
                targetType: "USER",
                userId: users["miguel@cascade.dev"],
              },
              {
                position: 3,
                delayMinutes: 0,
                targetType: "USER",
                userId: users["ada@cascade.dev"],
              },
            ],
          },
        },
      });

      await db.escalationPolicy.create({
        data: {
          teamId: payments.id,
          name: "Payments escalation",
          description: "Payments rotation, then the payments lead; repeats once.",
          repeatCount: 1,
          rules: {
            create: [
              {
                position: 1,
                delayMinutes: 10,
                targetType: "SCHEDULE",
                scheduleId: paymentsSchedule.id,
              },
              {
                position: 2,
                delayMinutes: 0,
                targetType: "USER",
                userId: users["jonas@cascade.dev"],
              },
            ],
          },
        },
      });
    }
  }

  const existingIntegrations = await db.integration.count();
  if (existingIntegrations === 0) {
    await db.integration.create({
      data: {
        teamId: platform.id,
        name: "Monitoring webhook",
        kind: "WEBHOOK",
        secret: "cascade-demo-secret-monitoring",
        createdById: users["ada@cascade.dev"],
      },
    });

    await db.integration.create({
      data: {
        teamId: payments.id,
        name: "Alert email",
        kind: "EMAIL",
        secret: "cascade-demo-secret-email",
        createdById: users["jonas@cascade.dev"],
      },
    });
  }

  const existingServices = await db.service.count();
  if (existingServices === 0) {
    const platformServices = [
      { name: "Public API", description: "Public REST and GraphQL endpoints." },
      { name: "Edge CDN", description: "Caching and edge delivery." },
      { name: "Auth Service", description: "Sign-in, sessions and tokens." },
    ];
    const paymentsServices = [
      { name: "Checkout API", description: "Card authorization and checkout." },
      { name: "Billing Worker", description: "Ledger, invoices and settlement." },
    ];

    for (const service of platformServices) {
      await db.service.create({ data: { teamId: platform.id, ...service } });
    }
    for (const service of paymentsServices) {
      await db.service.create({ data: { teamId: payments.id, ...service } });
    }
  }

  // Link incidents to services on every run so reseeds keep the mapping.
  const serviceTitles: Record<string, string> = {
    "Public API latency above 2s at the edge": "Public API",
    "CDN cache hit-ratio drop in eu-west": "Edge CDN",
    "Card authorization timeouts at processor": "Checkout API",
    "Invoice PDF rendering delays": "Billing Worker",
  };

  for (const [title, serviceName] of Object.entries(serviceTitles)) {
    const incident = await db.incident.findFirst({ where: { title } });
    if (!incident) continue;
    const service = await db.service.findFirst({
      where: { teamId: incident.teamId, name: serviceName },
    });
    if (service && incident.serviceId !== service.id) {
      await db.incident.update({
        where: { id: incident.id },
        data: { serviceId: service.id },
      });
    }
  }

  const existingSubscriptions = await db.statusSubscription.count();
  if (existingSubscriptions === 0) {
    const billing = await db.service.findFirst({
      where: { teamId: payments.id, name: "Billing Worker" },
    });
    await db.statusSubscription.create({
      data: { email: "oncall@cascade.dev", token: "seed-status-sub-all" },
    });
    if (billing) {
      await db.statusSubscription.create({
        data: {
          email: "payments-lead@cascade.dev",
          serviceId: billing.id,
          token: "seed-status-sub-billing",
        },
      });
    }
  }

  const existingStatusPages = await db.statusPage.count();
  if (existingStatusPages === 0) {
    const platformServices = await db.service.findMany({ where: { teamId: platform.id } });
    const paymentsServices = await db.service.findMany({ where: { teamId: payments.id } });

    await db.statusPage.create({
      data: {
        teamId: platform.id,
        name: "Cascade Platform Status",
        slug: "platform",
        visibility: "EXTERNAL",
        published: true,
        services: { create: platformServices.map((service) => ({ serviceId: service.id })) },
      },
    });

    await db.statusPage.create({
      data: {
        teamId: payments.id,
        name: "Cascade Payments Status",
        slug: "payments",
        visibility: "EXTERNAL",
        published: true,
        services: { create: paymentsServices.map((service) => ({ serviceId: service.id })) },
      },
    });

    await db.statusPage.create({
      data: {
        teamId: platform.id,
        name: "Platform internal",
        slug: "platform-internal",
        visibility: "INTERNAL",
        published: true,
        services: { create: platformServices.map((service) => ({ serviceId: service.id })) },
      },
    });
  }

  const existingNotifications = await db.notification.count();
  if (existingNotifications === 0) {
    const platformIncident = await db.incident.findFirst({
      where: { teamId: platform.id, status: "TRIGGERED" },
      orderBy: { createdAt: "desc" },
    });
    const paymentsIncident = await db.incident.findFirst({
      where: { teamId: payments.id },
      orderBy: { createdAt: "desc" },
    });

    if (platformIncident) {
      await db.notification.createMany({
        data: [
          {
            userId: users["ada@cascade.dev"],
            teamId: platform.id,
            incidentId: platformIncident.id,
            channel: "EMAIL",
            subject: `Declared #${platformIncident.number}: ${platformIncident.title}`,
            body: "You are assigned a triggered incident. Open Cascade to acknowledge.",
            status: "SENT",
            attempts: 1,
            sentAt: new Date(Date.now() - 20 * 60 * 1000),
            createdAt: new Date(Date.now() - 21 * 60 * 1000),
          },
          {
            userId: users["ada@cascade.dev"],
            teamId: platform.id,
            incidentId: platformIncident.id,
            channel: "IN_APP",
            subject: "Incident acknowledged by Miguel Santos",
            body: `${platformIncident.title} is being worked on.`,
            status: "SENT",
            attempts: 1,
            sentAt: new Date(Date.now() - 12 * 60 * 1000),
            createdAt: new Date(Date.now() - 12 * 60 * 1000),
          },
          {
            userId: users["ada@cascade.dev"],
            teamId: platform.id,
            channel: "SMS",
            subject: "Paging: Platform on-call",
            body: "High urgency incident needs an acknowledgement.",
            status: "FAILED",
            attempts: 3,
            maxAttempts: 3,
            lastError: "No phone number configured for SMS.",
            createdAt: new Date(Date.now() - 30 * 60 * 1000),
          },
        ],
      });
    }

    if (paymentsIncident) {
      await db.notification.create({
        data: {
          userId: users["jonas@cascade.dev"],
          teamId: payments.id,
          incidentId: paymentsIncident.id,
          channel: "EMAIL",
          subject: `Payments: ${paymentsIncident.title}`,
          body: "A high-urgency incident is assigned to your rotation.",
          status: "SENT",
          attempts: 1,
          sentAt: new Date(Date.now() - 8 * 60 * 1000),
          createdAt: new Date(Date.now() - 9 * 60 * 1000),
        },
      });
    }

    await db.notificationPreference.upsert({
      where: { userId_channel: { userId: users["ada@cascade.dev"], channel: "SMS" } },
      update: { enabled: true, target: "+1 555 0100" },
      create: {
        userId: users["ada@cascade.dev"],
        channel: "SMS",
        enabled: true,
        target: "+1 555 0100",
      },
    });
  }

  console.log("Seeded Cascade demo data.");
  console.log(`  Users: ${people.length}, teams: 2 (platform, payments), incidents seeded`);
  console.log(`  Password for every demo user: ${DEMO_PASSWORD}`);
  console.log("  Pending invite: /invites/" + demoInviteToken + " for sam@cascade.dev");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
