"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import { CHANNELS, type ChannelName } from "@/lib/notification-meta";
import {
  markAllRead,
  processDueNotifications,
  retryNotification,
  sendTestNotification,
  updatePreference,
} from "@/lib/notification-service";

export type NotificationFormState = { error?: string };

function messageFor(error: unknown): string {
  if (error instanceof AppError) return error.message;
  console.error("[cascade] notification action failed", error);
  return "Something went wrong. Please try again.";
}

export async function sendTestAction(
  _prev: NotificationFormState,
  formData: FormData,
): Promise<NotificationFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  try {
    await sendTestNotification(user.id, {
      channel: String(formData.get("channel") ?? "") as ChannelName,
      subject: String(formData.get("subject") ?? ""),
      body: String(formData.get("body") ?? ""),
    });
  } catch (error) {
    return { error: messageFor(error) };
  }

  revalidatePath("/dashboard/notifications");
  redirect("/dashboard/notifications?notice=sent");
}

export async function updatePreferencesAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");

  try {
    for (const channel of CHANNELS) {
      await updatePreference(user.id, channel, {
        enabled: formData.get(`enabled_${channel}`) === "on",
        target: String(formData.get(`target_${channel}`) ?? ""),
      });
    }
  } catch (error) {
    redirect(`/dashboard/notifications/preferences?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath("/dashboard/notifications/preferences");
  redirect("/dashboard/notifications/preferences?notice=saved");
}

export async function markReadAction(): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  await markAllRead(user.id);
  revalidatePath("/dashboard/notifications");
  redirect("/dashboard/notifications?notice=read");
}

export async function retryAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");

  try {
    await retryNotification(user.id, String(formData.get("notificationId") ?? ""));
  } catch (error) {
    redirect(`/dashboard/notifications?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath("/dashboard/notifications");
  redirect("/dashboard/notifications?notice=retried");
}

export async function processRetriesAction(): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");

  const results = await processDueNotifications({ userId: user.id });
  revalidatePath("/dashboard/notifications");
  redirect(`/dashboard/notifications?notice=queue-${results.length}`);
}
