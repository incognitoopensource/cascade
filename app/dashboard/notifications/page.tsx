import Link from "next/link";
import { redirect } from "next/navigation";
import {
  markReadAction,
  processRetriesAction,
  retryAction,
} from "@/app/actions/notifications";
import { SendTestDialog } from "@/components/notifications/send-test-dialog";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { formatRelative } from "@/lib/format";
import {
  CHANNEL_LABELS,
  STATUS_LABELS,
  channelTone,
  statusTone,
  type ChannelName,
  type NotificationStatusName,
} from "@/lib/notification-meta";
import {
  deliveryLog,
  listInbox,
  unreadCount,
} from "@/lib/notification-service";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const query = await searchParams;
  const [inbox, log, unread] = await Promise.all([
    listInbox(user.id),
    deliveryLog(user.id),
    unreadCount(user.id),
  ]);

  const queueRetried = query.notice?.startsWith("queue-")
    ? query.notice.slice("queue-".length)
    : null;
  const notice =
    query.notice === "sent"
      ? "Test notification created and delivered (or queued for retry)."
      : query.notice === "read"
        ? "Inbox marked as read."
        : query.notice === "retried"
          ? "Retry attempted — check the status."
          : queueRetried !== null
            ? `Retry queue ran: ${queueRetried} notification(s) attempted.`
            : null;

  const pendingOrFailed = inbox.filter((item) => item.status !== "SENT");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Local delivery
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink-900">Notifications</h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Mocked email, SMS, Slack and in-app delivery — stored in SQLite, logged to the console.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SendTestDialog />
          <Link href="/dashboard/notifications/preferences" className="btn btn-ghost">
            Preferences
          </Link>
        </div>
      </div>

      {query.error ? <ErrorNote message={query.error} /> : null}
      {notice ? <Notice tone="success">{notice}</Notice> : null}

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-ink-900 px-3 py-1.5 text-[12px] font-semibold text-white">
          Inbox ({inbox.length})
        </span>
        <span className="rounded-full bg-mist-100 px-3 py-1.5 text-[12px] font-medium text-ink-600">
          {unread} unread
        </span>
        {unread > 0 ? (
          <form action={markReadAction}>
            <button type="submit" className="text-[12px] font-medium text-brand-600 hover:text-brand-500">
              Mark all read
            </button>
          </form>
        ) : null}
        {pendingOrFailed.length > 0 ? (
          <form action={processRetriesAction}>
            <button type="submit" className="btn btn-ghost h-8 px-3 text-[11.5px]">
              Run retry queue
            </button>
          </form>
        ) : null}
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-mist-200 px-5 py-4">
          <h2 className="text-[15px] font-semibold text-ink-900">Your inbox</h2>
          <span className="text-[12px] text-ink-600/60">Latest {inbox.length}</span>
        </div>

        {inbox.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-ink-800">No notifications yet</p>
            <p className="mt-1 text-[12.5px] text-ink-600">
              Send a test notification to see the local pipeline.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-mist-100">
            {inbox.map((notification) => {
              const channel = notification.channel as ChannelName;
              const status = notification.status as NotificationStatusName;
              return (
                <li key={notification.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`badge ${channelTone(channel)}`}>{CHANNEL_LABELS[channel]}</span>
                      <span className={`badge ${statusTone(status)}`}>{STATUS_LABELS[status]}</span>
                      {notification.incident ? (
                        <Link
                          href={`/dashboard/incidents/${notification.incident.id}`}
                          className="text-[11px] font-medium text-brand-600 hover:text-brand-500"
                        >
                          #{notification.incident.number} {notification.incident.title}
                        </Link>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-ink-600/50">
                        {formatRelative(notification.createdAt)}
                      </span>
                      {notification.status !== "SENT" ? (
                        <form action={retryAction}>
                          <input type="hidden" name="notificationId" value={notification.id} />
                          <button
                            type="submit"
                            className="text-[11px] font-medium text-brand-600 hover:text-brand-500"
                          >
                            Retry
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </div>

                  <p className="mt-2 text-[13px] font-semibold text-ink-900">{notification.subject}</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ink-600/80">
                    {notification.body}
                  </p>

                  {notification.status !== "SENT" && notification.lastError ? (
                    <p className="mt-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11.5px] text-red-700">
                      {notification.lastError} · attempt {notification.attempts}/
                      {notification.maxAttempts}
                      {notification.nextAttemptAt
                        ? ` · next retry ${formatRelative(notification.nextAttemptAt)}`
                        : ""}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-mist-200 px-5 py-4">
          <h2 className="text-[15px] font-semibold text-ink-900">Delivery log</h2>
          <span className="text-[12px] text-ink-600/60">Across your workspaces</span>
        </div>

        {log.length === 0 ? (
          <p className="px-5 py-8 text-center text-[12.5px] text-ink-600/70">
            No deliveries recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-mist-50 text-[10.5px] uppercase tracking-[0.12em] text-ink-600/60">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Recipient</th>
                  <th className="px-3 py-2.5 font-semibold">Channel</th>
                  <th className="px-3 py-2.5 font-semibold">Subject</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-right font-semibold">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist-100">
                {log.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-5 py-2.5 font-medium text-ink-900">{entry.user?.name}</td>
                    <td className="px-3 py-2.5">
                      <span className={`badge ${channelTone(entry.channel as ChannelName)}`}>
                        {CHANNEL_LABELS[entry.channel as ChannelName]}
                      </span>
                    </td>
                    <td className="max-w-[280px] truncate px-3 py-2.5 text-ink-700">{entry.subject}</td>
                    <td className="px-3 py-2.5">
                      <span className={`badge ${statusTone(entry.status as NotificationStatusName)}`}>
                        {STATUS_LABELS[entry.status as NotificationStatusName]}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-right text-ink-600/60">
                      {formatRelative(entry.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
