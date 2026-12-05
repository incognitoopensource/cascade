"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import { createIncident } from "@/lib/incident-service";

export type IncidentFormState = { error?: string };

export async function createIncidentAction(
  _prev: IncidentFormState,
  formData: FormData,
): Promise<IncidentFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  try {
    await createIncident(user.id, {
      teamId: String(formData.get("teamId") ?? ""),
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      severity: String(formData.get("severity") ?? ""),
      urgency: String(formData.get("urgency") ?? ""),
      serviceId: String(formData.get("serviceId") ?? "") || undefined,
    });
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error("[cascade] incident action failed", error);
    return { error: "Something went wrong. Please try again." };
  }

  revalidatePath("/dashboard/incidents");
  revalidatePath("/dashboard");
  redirect("/dashboard/incidents?notice=created");
}
