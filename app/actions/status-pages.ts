"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import { createStatusPage, updateStatusPage } from "@/lib/status-page-service";

export type StatusPageFormState = { error?: string };

function messageFor(error: unknown): string {
  if (error instanceof AppError) return error.message;
  console.error("[cascade] status page action failed", error);
  return "Something went wrong. Please try again.";
}

export async function createStatusPageAction(
  _prev: StatusPageFormState,
  formData: FormData,
): Promise<StatusPageFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  let id = "";
  try {
    const page = await createStatusPage(user.id, {
      teamId: String(formData.get("teamId") ?? ""),
      name: String(formData.get("name") ?? ""),
      visibility: String(formData.get("visibility") ?? "EXTERNAL"),
    });
    id = page.id;
  } catch (error) {
    return { error: messageFor(error) };
  }

  revalidatePath("/dashboard/status-pages");
  redirect(`/dashboard/status-pages/${id}`);
}

export async function updateStatusPageAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const pageId = String(formData.get("pageId") ?? "");

  try {
    await updateStatusPage(user.id, pageId, {
      name: String(formData.get("name") ?? ""),
      visibility: String(formData.get("visibility") ?? ""),
      published: formData.get("published") === "on",
      serviceIds: formData.getAll("serviceIds").map(String),
    });
  } catch (error) {
    redirect(`/dashboard/status-pages/${pageId}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath("/dashboard/status-pages");
  revalidatePath(`/dashboard/status-pages/${pageId}`);
  revalidatePath("/status");
  redirect(`/dashboard/status-pages/${pageId}?notice=saved`);
}
