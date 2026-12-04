import { db } from "./db";
import { ValidationError } from "./errors";
import {
  CHANNELS,
  DEFAULT_MAX_ATTEMPTS,
  RETRY_BACKOFF_MINUTES,
  type ChannelName,
} from "./notification-meta";

export interface NotificationInput {
  channel: ChannelName;
  subject: string;
  body: string;
  teamId?: string | null;
  incidentId?: string | null;
}

interface MockResult {
  ok: boolean;
  error?: string;
}

/** Simulated provider: never touches the network, logs to the console. */
function mockDeliver(channel: ChannelName, target: string | null, subject: string): MockResult {
  if (channel === "SMS" && !target) {
    return { ok: false, error: "No phone number configured for SMS." };
  }
  if (channel === "SLACK" && !target) {
    return { ok: false, error: "No Slack handle configured." };
  }

  const address =
    channel === "IN_APP" ? "in-app inbox" : (target ?? "missing target");
  console.log(`[cascade:mock] ${channel} → ${address} — ${subject}`);
  return { ok: true };
}

async function ensurePreferences(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) throw new ValidationError("Account not found.");

  const defaults: Array<{ channel: ChannelName; enabled: boolean; target: string | null }> = [
    { channel: "EMAIL", enabled: true, target: user.email },
    { channel: "IN_APP", enabled: true, target: null },
    { channel: "SMS", enabled: false, target: null },
    { channel: "SLACK", enabled: false, target: null },
  ];

  for (const entry of defaults) {
    await db.notificationPreference.upsert({
      where: { userId_channel: { userId, channel: entry.channel } },
      update: {},
      create: { userId, channel: entry.channel, enabled: entry.enabled, target: entry.target },
    });
  }
}

export async function getPreferences(userId: string) {
  await ensurePreferences(userId);
  const rows = await db.notificationPreference.findMany({ where: { userId } });
  return CHANNELS.map((channel) => rows.find((row) => row.channel === channel)!).sort(
    (a, b) => CHANNELS.indexOf(a.channel as ChannelName) - CHANNELS.indexOf(b.channel as ChannelName),
  );
}

export async function updatePreference(
  userId: string,
  channel: ChannelName,
  input: { enabled: boolean; target?: string | null },
) {
  await ensurePreferences(userId);
  const target = input.target?.trim() ? input.target.trim() : null;
  return db.notificationPreference.update({
    where: { userId_channel: { userId, channel } },
    data: { enabled: input.enabled, target },
  });
}

export async function createNotification(userId: string, input: NotificationInput) {
  if (input.subject.trim().length === 0) throw new ValidationError("Add a subject.");
  if (input.body.trim().length === 0) throw new ValidationError("Add a body.");

  await ensurePreferences(userId);
  const preference = await db.notificationPreference.findUnique({
    where: { userId_channel: { userId, channel: input.channel } },
  });
  if (!preference?.enabled) return null;

  return db.notification.create({
    data: {
      userId,
      teamId: input.teamId ?? null,
      incidentId: input.incidentId ?? null,
      channel: input.channel,
      subject: input.subject.trim(),
      body: input.body.trim(),
      maxAttempts: DEFAULT_MAX_ATTEMPTS,
      nextAttemptAt: new Date(),
    },
  });
}

export async function attemptNotification(notificationId: string, now = new Date()) {
  const notification = await db.notification.findUnique({
    where: { id: notificationId },
    include: { user: { select: { email: true } } },
  });
  if (!notification) throw new ValidationError("Notification not found.");
  if (notification.status === "SENT") return notification;

  const preference = await db.notificationPreference.findUnique({
    where: { userId_channel: { userId: notification.userId, channel: notification.channel } },
  });
  if (!preference) throw new ValidationError("Notification preference missing.");

  const result = mockDeliver(
    notification.channel as ChannelName,
    preference.target,
    notification.subject,
  );
  const attempts = notification.attempts + 1;

  if (result.ok) {
    return db.notification.update({
      where: { id: notification.id },
      data: { status: "SENT", attempts, sentAt: now, lastError: null, nextAttemptAt: null },
    });
  }

  const finalFailure = attempts >= notification.maxAttempts;
  const backoff = RETRY_BACKOFF_MINUTES[Math.min(attempts - 1, RETRY_BACKOFF_MINUTES.length - 1)];

  return db.notification.update({
    where: { id: notification.id },
    data: {
      attempts,
      status: finalFailure ? "FAILED" : "PENDING",
      lastError: result.error ?? "Delivery failed.",
      nextAttemptAt: finalFailure ? null : new Date(now.getTime() + backoff * 60 * 1000),
    },
  });
}

export async function deliverImmediately(notificationId: string) {
  return attemptNotification(notificationId, new Date());
}

export async function processDueNotifications(options: { userId?: string; now?: Date } = {}) {
  const now = options.now ?? new Date();
  const due = await db.notification.findMany({
    where: {
      ...(options.userId ? { userId: options.userId } : {}),
      status: "PENDING",
      attempts: { lt: DEFAULT_MAX_ATTEMPTS },
      nextAttemptAt: { lte: now },
    },
    orderBy: { nextAttemptAt: "asc" },
    take: 50,
  });

  const results = [];
  for (const notification of due) {
    results.push(await attemptNotification(notification.id, now));
  }
  return results;
}

export async function sendTestNotification(
  userId: string,
  input: { channel: ChannelName; subject: string; body: string },
) {
  const notification = await createNotification(userId, input);
  if (!notification) {
    throw new ValidationError("That channel is disabled in your preferences.");
  }
  return attemptNotification(notification.id);
}

export async function retryNotification(userId: string, notificationId: string) {
  const notification = await db.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!notification) throw new ValidationError("Notification not found.");
  if (notification.status === "SENT") return notification;

  await db.notification.update({
    where: { id: notification.id },
    data: { nextAttemptAt: new Date() },
  });
  return attemptNotification(notification.id);
}

export async function listInbox(userId: string, limit = 50) {
  return db.notification.findMany({
    where: { userId },
    include: { incident: { select: { id: true, title: true, number: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function deliveryLog(userId: string, limit = 50) {
  const memberships = await db.membership.findMany({
    where: { userId },
    select: { teamId: true },
  });
  const teamIds = memberships.map((membership) => membership.teamId);
  if (teamIds.length === 0) return [];

  return db.notification.findMany({
    where: { teamId: { in: teamIds } },
    include: {
      user: { select: { name: true, email: true } },
      incident: { select: { id: true, title: true, number: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function unreadCount(userId: string) {
  return db.notification.count({ where: { userId, readAt: null } });
}

export async function markAllRead(userId: string) {
  await db.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
