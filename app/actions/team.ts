"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import { acceptInvite, changeRole, createTeam, inviteMember, removeMember } from "@/lib/team-service";

export type TeamFormState = { error?: string; inviteLink?: string; email?: string };

function messageFor(error: unknown): string {
  if (error instanceof AppError) return error.message;
  console.error("[cascade] team action failed", error);
  return "Something went wrong. Please try again.";
}

export async function createTeamAction(
  _prev: TeamFormState,
  formData: FormData,
): Promise<TeamFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  let slug = "";
  try {
    const team = await createTeam(user.id, {
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
    });
    slug = team.slug;
  } catch (error) {
    return { error: messageFor(error) };
  }

  revalidatePath("/dashboard");
  redirect(`/dashboard/teams/${slug}`);
}

export async function inviteAction(
  _prev: TeamFormState,
  formData: FormData,
): Promise<TeamFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  const teamId = String(formData.get("teamId") ?? "");
  const slug = String(formData.get("slug") ?? "");

  try {
    const { token, email } = await inviteMember(user.id, teamId, {
      email: String(formData.get("email") ?? ""),
      role: String(formData.get("role") ?? ""),
    });
    revalidatePath(`/dashboard/teams/${slug}`);
    return { inviteLink: `/invites/${token}`, email };
  } catch (error) {
    return { error: messageFor(error) };
  }
}

export async function changeRoleAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");

  const slug = String(formData.get("slug") ?? "");
  const membershipId = String(formData.get("membershipId") ?? "");
  const role = String(formData.get("role") ?? "");

  try {
    await changeRole(user.id, String(formData.get("teamId") ?? ""), membershipId, role);
  } catch (error) {
    redirect(`/dashboard/teams/${slug}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath(`/dashboard/teams/${slug}`);
  redirect(`/dashboard/teams/${slug}?notice=role`);
}

export async function removeMemberAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");

  const slug = String(formData.get("slug") ?? "");
  try {
    await removeMember(user.id, String(formData.get("teamId") ?? ""), String(formData.get("membershipId") ?? ""));
  } catch (error) {
    redirect(`/dashboard/teams/${slug}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath(`/dashboard/teams/${slug}`);
  redirect(`/dashboard/teams/${slug}?notice=removed`);
}

export async function acceptInviteAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  const token = String(formData.get("token") ?? "");
  if (!user) redirect(`/login?next=${encodeURIComponent(`/invites/${token}`)}`);

  let slug = "";
  try {
    const result = await acceptInvite(token, user.id);
    slug = result.team.slug;
  } catch (error) {
    redirect(`/invites/${token}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath("/dashboard");
  redirect(`/dashboard/teams/${slug}?notice=joined`);
}
