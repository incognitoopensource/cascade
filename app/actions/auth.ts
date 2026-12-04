"use server";

import { redirect } from "next/navigation";
import { AppError } from "@/lib/errors";
import {
  requestPasswordReset,
  resetPassword as resetPasswordRecord,
  signIn,
  signUp,
} from "@/lib/auth-service";
import { createTeam } from "@/lib/team-service";
import { endSession, startSession } from "@/lib/session";

export type AuthState = {
  error?: string;
  resetLink?: string;

};

function messageFor(error: unknown): string {
  if (error instanceof AppError) return error.message;
  console.error("[cascade] action failed", error);
  return "Something went wrong. Please try again.";
}

export async function signInAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const requestedNext = String(formData.get("next") ?? "");
  const next =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";

  try {
    const { token } = await signIn({ email, password });
    await startSession(token);
  } catch (error) {
    return { error: messageFor(error) };
  }

  redirect(next);
}

export async function signUpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const teamName = String(formData.get("teamName") ?? "");
  const inviteToken = String(formData.get("inviteToken") ?? "");

  let teamSlug = "";
  try {
    const { user, token } = await signUp({ name, email, password });
    await startSession(token);
    const team = await createTeam(user.id, { name: teamName });
    teamSlug = team.slug;
  } catch (error) {
    return { error: messageFor(error) };
  }

  if (inviteToken) redirect(`/invites/${encodeURIComponent(inviteToken)}`);
  redirect(`/dashboard/teams/${teamSlug}`);
}

export async function requestResetAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  try {
    const { token } = await requestPasswordReset(email);
    if (!token) {
      return { error: "No local account found for that email." };
    }
    return { resetLink: `/reset-password?token=${encodeURIComponent(token)}` };
  } catch (error) {
    return { error: messageFor(error) };
  }
}

export async function resetPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  try {
    await resetPasswordRecord(token, password);
  } catch (error) {
    return { error: messageFor(error) };
  }
  redirect("/login?reset=1");
}

export async function signOutAction(): Promise<void> {
  await endSession();
  redirect("/login");
}
