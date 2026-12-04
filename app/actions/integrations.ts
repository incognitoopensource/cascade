"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import {
  createIntegration,
  ingestTestEmail,
  ingestTestWebhook,
} from "@/lib/integration-service";

export type IntegrationFormState = { error?: string };

function messageFor(error: unknown): string {
  if (error instanceof AppError) return error.message;
  console.error("[cascade] integration action failed", error);
  return "Something went wrong. Please try again.";
}

export async function createIntegrationAction(
  _prev: IntegrationFormState,
  formData: FormData,
): Promise<IntegrationFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  let id = "";
  try {
    const integration = await createIntegration(user.id, {
      teamId: String(formData.get("teamId") ?? ""),
      name: String(formData.get("name") ?? ""),
      kind: String(formData.get("kind") ?? "WEBHOOK"),
    });
    id = integration.id;
  } catch (error) {
    return { error: messageFor(error) };
  }

  revalidatePath("/dashboard/integrations");
  redirect(`/dashboard/integrations/${id}`);
}

export async function testWebhookAction(
  _prev: IntegrationFormState,
  formData: FormData,
): Promise<IntegrationFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const integrationId = String(formData.get("integrationId") ?? "");

  try {
    const result = await ingestTestWebhook(
      user.id,
      integrationId,
      String(formData.get("payload") ?? ""),
    );
    if (result.status === "rejected") return { error: result.message };
  } catch (error) {
    return { error: messageFor(error) };
  }

  revalidatePath(`/dashboard/integrations/${integrationId}`);
  revalidatePath("/dashboard/incidents");
  redirect(`/dashboard/integrations/${integrationId}?notice=accepted`);
}

export async function testEmailAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const integrationId = String(formData.get("integrationId") ?? "");

  try {
    await ingestTestEmail(
      user.id,
      integrationId,
      String(formData.get("subject") ?? ""),
      String(formData.get("body") ?? ""),
    );
  } catch (error) {
    redirect(
      `/dashboard/integrations/${integrationId}?error=${encodeURIComponent(messageFor(error))}`,
    );
  }

  revalidatePath(`/dashboard/integrations/${integrationId}`);
  revalidatePath("/dashboard/incidents");
  redirect(`/dashboard/integrations/${integrationId}?notice=email`);
}
