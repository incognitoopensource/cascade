import { PrismaClient, type Role } from "@prisma/client";
import { hashPassword } from "../lib/password";
import { hashToken } from "../lib/auth-service";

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

  console.log("Seeded Cascade demo data.");
  console.log(`  Users: ${people.length}, teams: 2 (platform, payments)`);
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
