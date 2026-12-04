import { createHash, randomBytes } from "node:crypto";
import type { User } from "@prisma/client";
import { db } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { AppError, AuthError, ConflictError } from "./errors";
import { parseOrThrow, passwordSchema, signInSchema, signUpSchema } from "./validation";

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export interface SessionIdentity {
  user: User;
  expiresAt: Date;
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.session.create({ data: { id: hashToken(token), userId, expiresAt } });
  return token;
}

export async function resolveSession(
  token: string | undefined | null,
): Promise<SessionIdentity | null> {
  if (!token) return null;
  const row = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: true },
  });
  if (!row) return null;
  if (row.expiresAt.getTime() <= Date.now()) {
    await db.session.deleteMany({ where: { id: row.id } });
    return null;
  }
  return { user: row.user, expiresAt: row.expiresAt };
}

export async function revokeSession(token: string | undefined | null): Promise<void> {
  if (!token) return;
  await db.session.deleteMany({ where: { id: hashToken(token) } });
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await db.session.deleteMany({ where: { userId } });
}

export async function signUp(input: unknown): Promise<{ user: User; token: string }> {
  const data = parseOrThrow(signUpSchema, input);

  const existing = await db.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new ConflictError(
      "An account with that email already exists. Sign in instead.",
      "email",
    );
  }

  const passwordHash = await hashPassword(data.password);
  const user = await db.user.create({
    data: { email: data.email, name: data.name, passwordHash },
  });

  const token = await createSession(user.id);
  return { user, token };
}

export async function signIn(input: unknown): Promise<{ user: User; token: string }> {
  const data = parseOrThrow(signInSchema, input);
  const user = await db.user.findUnique({ where: { email: data.email } });

  if (!user || !(await verifyPassword(data.password, user.passwordHash))) {
    throw new AuthError();
  }

  const token = await createSession(user.id);
  return { user, token };
}

export async function requestPasswordReset(emailInput: string): Promise<{ token: string | null }> {
  const email = parseOrThrow(signUpSchema.pick({ email: true }), { email: emailInput }).email;
  const user = await db.user.findUnique({ where: { email } });
  if (!user) return { token: null };

  const token = randomBytes(24).toString("base64url");
  await db.passwordReset.create({
    data: {
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    },
  });

  return { token };
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  parseOrThrow(passwordSchema, newPassword);

  const row = await db.passwordReset.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.usedAt || row.expiresAt.getTime() <= Date.now()) {
    throw new AppError(
      "invalid_token",
      "This reset link is invalid or has expired. Request a new one.",
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await db.$transaction([
    db.user.update({ where: { id: row.userId }, data: { passwordHash } }),
    db.passwordReset.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: row.userId } }),
  ]);
}

