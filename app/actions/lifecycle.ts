"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import {
  acknowledgeIncident,
  addIncidentNote,
  assignIncident,
  reopenIncident,
  resolveIncident,
} from "@/lib/incident-lifecycle-service";

function messageFor(error: unknown): string {
  if (error instanceof AppError) return error.message;
  console.error("[cascade] lifecycle action failed", error);
  return "Something went wrong. Please try again.";
}

function back(incidentId: string, params: string): string {
  return `/dashboard/incidents/${incidentId}?${params}`;
}

export async function acknowledgeAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const incidentId = String(formData.get("incidentId") ?? "");

  try {
    await acknowledgeIncident(user.id, incidentId);
  } catch (error) {
    redirect(back(incidentId, `error=${encodeURIComponent(messageFor(error))}`));
  }

  revalidatePath(`/dashboard/incidents/${incidentId}`);
  revalidatePath("/dashboard/incidents");
  redirect(back(incidentId, "notice=acknowledged"));
}

export async function resolveAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const incidentId = String(formData.get("incidentId") ?? "");
  const note = String(formData.get("note") ?? "");

  try {
    await resolveIncident(user.id, incidentId, note);
  } catch (error) {
    redirect(back(incidentId, `error=${encodeURIComponent(messageFor(error))}`));
  }

  revalidatePath(`/dashboard/incidents/${incidentId}`);
  revalidatePath("/dashboard/incidents");
  redirect(back(incidentId, "notice=resolved"));
}

export async function reopenAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const incidentId = String(formData.get("incidentId") ?? "");

  try {
    await reopenIncident(user.id, incidentId);
  } catch (error) {
    redirect(back(incidentId, `error=${encodeURIComponent(messageFor(error))}`));
  }

  revalidatePath(`/dashboard/incidents/${incidentId}`);
  revalidatePath("/dashboard/incidents");
  redirect(back(incidentId, "notice=reopened"));
}

export async function assignAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const incidentId = String(formData.get("incidentId") ?? "");
  const assigneeId = String(formData.get("assigneeId") ?? "");

  try {
    await assignIncident(user.id, incidentId, assigneeId);
  } catch (error) {
    redirect(back(incidentId, `error=${encodeURIComponent(messageFor(error))}`));
  }

  revalidatePath(`/dashboard/incidents/${incidentId}`);
  redirect(back(incidentId, "notice=assigned"));
}

export async function noteAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const incidentId = String(formData.get("incidentId") ?? "");

  try {
    await addIncidentNote(user.id, incidentId, String(formData.get("message") ?? ""));
  } catch (error) {
    redirect(back(incidentId, `error=${encodeURIComponent(messageFor(error))}`));
  }

  revalidatePath(`/dashboard/incidents/${incidentId}`);
  redirect(back(incidentId, "notice=note"));
}
