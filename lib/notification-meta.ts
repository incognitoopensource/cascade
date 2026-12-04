export const CHANNELS = ["EMAIL", "SMS", "SLACK", "IN_APP"] as const;
export type ChannelName = (typeof CHANNELS)[number];

export const CHANNEL_LABELS: Record<ChannelName, string> = {
  EMAIL: "Email",
  SMS: "SMS",
  SLACK: "Slack",
  IN_APP: "In-app",
};

const CHANNEL_TONES: Record<ChannelName, string> = {
  EMAIL: "bg-sky-500/10 text-sky-700 ring-1 ring-inset ring-sky-500/20",
  SMS: "bg-violet-500/10 text-violet-700 ring-1 ring-inset ring-violet-500/20",
  SLACK: "bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/20",
  IN_APP: "bg-brand-500/10 text-brand-700 ring-1 ring-inset ring-brand-500/20",
};

export function channelTone(channel: ChannelName): string {
  return CHANNEL_TONES[channel] ?? CHANNEL_TONES.IN_APP;
}

export const STATUSES = ["PENDING", "SENT", "FAILED"] as const;
export type NotificationStatusName = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<NotificationStatusName, string> = {
  PENDING: "Pending",
  SENT: "Sent",
  FAILED: "Failed",
};

const STATUS_TONES: Record<NotificationStatusName, string> = {
  PENDING: "bg-ember-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/20",
  SENT: "bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20",
  FAILED: "bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/20",
};

export function statusTone(status: NotificationStatusName): string {
  return STATUS_TONES[status] ?? STATUS_TONES.PENDING;
}

/** Retry backoff in minutes, indexed by the number of attempts already made. */
export const RETRY_BACKOFF_MINUTES = [1, 5, 15];
export const DEFAULT_MAX_ATTEMPTS = 3;
