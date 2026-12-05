"use server";

import { subscribeToStatus } from "@/lib/status-service";
import { AppError } from "@/lib/errors";

export type SubscribeState = { ok?: boolean; already?: boolean; email?: string; error?: string };

export async function subscribeAction(
  _prev: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "");
  const serviceId = String(formData.get("serviceId") ?? "") || undefined;
  const pageId = String(formData.get("pageId") ?? "") || undefined;

  try {
    const result = await subscribeToStatus(email, serviceId, pageId);
    return {
      ok: true,
      already: result.alreadySubscribed,
      email: result.subscription.email,
    };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    console.error("[cascade] subscribe failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}
