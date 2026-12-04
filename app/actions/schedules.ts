"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import {
  addScheduleMember,
  createOverride,
  createSchedule,
  deleteOverride,
  removeScheduleMember,
} from "@/lib/schedule-service";

export type ScheduleFormState = { error?: string };

function messageFor(error: unknown): string {
  if (error instanceof AppError) return error.message;
  console.error("[cascade] schedule action failed", error);
  return "Something went wrong. Please try again.";
}

export async function createScheduleAction(
  _prev: ScheduleFormState,
  formData: FormData,
): Promise<ScheduleFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  let id = "";
  try {
    const schedule = await createSchedule(user.id, {
      teamId: String(formData.get("teamId") ?? ""),
      name: String(formData.get("name") ?? ""),
      timezone: String(formData.get("timezone") ?? ""),
      rotation: String(formData.get("rotation") ?? ""),
      customDays: String(formData.get("customDays") ?? ""),
      startDate: String(formData.get("startDate") ?? ""),
      handoffTime: String(formData.get("handoffTime") ?? ""),
    });
    id = schedule.id;
  } catch (error) {
    return { error: messageFor(error) };
  }

  revalidatePath("/dashboard/on-call");
  redirect(`/dashboard/on-call/${id}`);
}

export async function addMemberAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const scheduleId = String(formData.get("scheduleId") ?? "");
  const memberUserId = String(formData.get("memberUserId") ?? "");

  try {
    await addScheduleMember(user.id, scheduleId, memberUserId);
  } catch (error) {
    redirect(`/dashboard/on-call/${scheduleId}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath(`/dashboard/on-call/${scheduleId}`);
  redirect(`/dashboard/on-call/${scheduleId}?notice=member-added`);
}

export async function removeMemberAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const scheduleId = String(formData.get("scheduleId") ?? "");
  const memberUserId = String(formData.get("memberUserId") ?? "");

  try {
    await removeScheduleMember(user.id, scheduleId, memberUserId);
  } catch (error) {
    redirect(`/dashboard/on-call/${scheduleId}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath(`/dashboard/on-call/${scheduleId}`);
  redirect(`/dashboard/on-call/${scheduleId}?notice=member-removed`);
}

export async function createOverrideAction(
  _prev: ScheduleFormState,
  formData: FormData,
): Promise<ScheduleFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const scheduleId = String(formData.get("scheduleId") ?? "");

  try {
    await createOverride(user.id, scheduleId, {
      userId: String(formData.get("userId") ?? ""),
      startDate: String(formData.get("startDate") ?? ""),
      startTime: String(formData.get("startTime") ?? ""),
      endDate: String(formData.get("endDate") ?? ""),
      endTime: String(formData.get("endTime") ?? ""),
      reason: String(formData.get("reason") ?? ""),
    });
  } catch (error) {
    return { error: messageFor(error) };
  }

  revalidatePath(`/dashboard/on-call/${scheduleId}`);
  redirect(`/dashboard/on-call/${scheduleId}?notice=override-created`);
}

export async function deleteOverrideAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const scheduleId = String(formData.get("scheduleId") ?? "");
  const overrideId = String(formData.get("overrideId") ?? "");

  try {
    await deleteOverride(user.id, overrideId);
  } catch (error) {
    redirect(`/dashboard/on-call/${scheduleId}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath(`/dashboard/on-call/${scheduleId}`);
  redirect(`/dashboard/on-call/${scheduleId}?notice=override-deleted`);
}
