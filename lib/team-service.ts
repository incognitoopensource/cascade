import { randomBytes } from "node:crypto";
import type { Team } from "@prisma/client";
import { db } from "./db";
import { hashToken } from "./auth-service";
import { ConflictError, ForbiddenError, NotFoundError } from "./errors";
import { ROLES, type RoleName } from "./roles";
import { createTeamSchema, inviteSchema, parseOrThrow, roleSchema } from "./validation";

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "workspace";
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  let suffix = 2;
  while (await db.team.findUnique({ where: { slug: candidate } })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export async function createTeam(userId: string, input: unknown): Promise<Team> {
  const data = parseOrThrow(createTeamSchema, input);
  const slug = await uniqueSlug(data.name);
  return db.team.create({
    data: {
      name: data.name,
      slug,
      description: data.description?.trim() ? data.description.trim() : null,
      memberships: { create: { userId, role: "ADMIN" } },
    },
  });
}

export async function listTeamsForUser(userId: string) {
  return db.team.findMany({
    where: { memberships: { some: { userId } } },
    include: {
      memberships: { where: { userId }, select: { role: true } },
      _count: { select: { memberships: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function getMembership(userId: string, teamId: string) {
  return db.membership.findUnique({
    where: { userId_teamId: { userId, teamId } },
  });
}

export async function getTeamForUser(userId: string, slug: string) {
  const team = await db.team.findUnique({
    where: { slug },
    include: {
      memberships: {
        include: { user: { select: { id: true, name: true, email: true, createdAt: true } } },
        orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      },
      invites: {
        where: { acceptedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!team) throw new NotFoundError("Workspace not found.");

  const membership = team.memberships.find((m) => m.userId === userId);
  if (!membership) throw new NotFoundError("Workspace not found or you do not have access.");

  return { team, membership };
}

async function requireAdmin(userId: string, teamId: string) {
  const membership = await getMembership(userId, teamId);
  if (!membership) throw new NotFoundError("Workspace not found or you do not have access.");
  if (membership.role !== "ADMIN") {
    throw new ForbiddenError("Only workspace admins can do that.");
  }
  return membership;
}

export async function inviteMember(
  actorId: string,
  teamId: string,
  input: unknown,
): Promise<{ token: string; email: string; role: RoleName }> {
  await requireAdmin(actorId, teamId);
  const data = parseOrThrow(inviteSchema, input);

  const existingUser = await db.user.findUnique({ where: { email: data.email } });
  if (existingUser) {
    const existingMembership = await db.membership.findUnique({
      where: { userId_teamId: { userId: existingUser.id, teamId } },
    });
    if (existingMembership) {
      throw new ConflictError("That person is already a member of this workspace.", "email");
    }
  }

  const pending = await db.invite.findFirst({
    where: { teamId, email: data.email, acceptedAt: null, expiresAt: { gt: new Date() } },
  });
  if (pending) {
    throw new ConflictError("An invite is already pending for that email.", "email");
  }

  const token = randomBytes(24).toString("base64url");
  await db.invite.create({
    data: {
      teamId,
      email: data.email,
      role: data.role,
      invitedById: actorId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    },
  });

  return { token, email: data.email, role: data.role };
}

export async function getInviteByToken(token: string) {
  const invite = await db.invite.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      team: { select: { name: true, slug: true } },
      invitedBy: { select: { name: true } },
    },
  });
  if (!invite) throw new NotFoundError("This invite link is invalid.");
  if (invite.acceptedAt) throw new ConflictError("This invite has already been used.");
  if (invite.expiresAt.getTime() <= Date.now()) {
    throw new ConflictError("This invite has expired. Ask an admin for a new one.");
  }
  return invite;
}

export async function acceptInvite(token: string, userId: string) {
  const invite = await getInviteByToken(token);
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Account not found.");
  if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
    throw new ForbiddenError(`This invite was sent to ${invite.email}, not ${user.email}.`);
  }

  const membership = await db.membership.upsert({
    where: { userId_teamId: { userId, teamId: invite.teamId } },
    update: {},
    create: { userId, teamId: invite.teamId, role: invite.role },
  });

  await db.invite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } });
  return { team: invite.team, membership, invite };
}

export async function changeRole(
  actorId: string,
  teamId: string,
  membershipId: string,
  roleInput: string,
) {
  await requireAdmin(actorId, teamId);
  const role = parseOrThrow(roleSchema, roleInput);

  const target = await db.membership.findFirst({
    where: { id: membershipId, teamId },
  });
  if (!target) throw new NotFoundError("Member not found in this workspace.");

  if (target.role === "ADMIN" && role !== "ADMIN") {
    const admins = await db.membership.count({ where: { teamId, role: "ADMIN" } });
    if (admins <= 1) {
      throw new ConflictError("A workspace needs at least one admin.");
    }
  }

  return db.membership.update({ where: { id: target.id }, data: { role } });
}

export async function removeMember(actorId: string, teamId: string, membershipId: string) {
  await requireAdmin(actorId, teamId);

  const target = await db.membership.findFirst({ where: { id: membershipId, teamId } });
  if (!target) throw new NotFoundError("Member not found in this workspace.");

  if (target.role === "ADMIN") {
    const admins = await db.membership.count({ where: { teamId, role: "ADMIN" } });
    if (admins <= 1) throw new ConflictError("You cannot remove the last admin.");
  }

  await db.membership.delete({ where: { id: target.id } });
  return { removedUserId: target.userId };
}
