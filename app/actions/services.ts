"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import { createService } from "@/lib/service-service";

export type ServiceFormState = { error?: string };

export async function createServiceAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  try {
    await createService(user.id, {
      teamId: String(formData.get("teamId") ?? ""),
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
    });
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error("[cascade] service action failed", error);
    return { error: "Something went wrong. Please try again." };
  }

  revalidatePath("/dashboard/services");
  redirect("/dashboard/services?notice=created");
}
