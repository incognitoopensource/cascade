import { cookies } from "next/headers";
import { resolveSession, revokeSession, SESSION_TTL_MS, type SessionIdentity } from "./auth-service";
import type { User } from "@prisma/client";

export const SESSION_COOKIE = "cascade_session";

export async function startSession(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  await revokeSession(token);
  store.delete(SESSION_COOKIE);
}

export async function currentSession(): Promise<SessionIdentity | null> {
  const store = await cookies();
  return resolveSession(store.get(SESSION_COOKIE)?.value);
}

export async function currentUser(): Promise<User | null> {
  return (await currentSession())?.user ?? null;
}
