import Link from "next/link";
import { redirect } from "next/navigation";
import { updatePreferencesAction } from "@/app/actions/notifications";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { CHANNEL_LABELS, channelTone, type ChannelName } from "@/lib/notification-meta";
import { getPreferences } from "@/lib/notification-service";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Notification preferences" };

export default async function PreferencesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const query = await searchParams;
  const preferences = await getPreferences(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/dashboard/notifications"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-600/70 hover:text-brand-600"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          Notifications
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink-900">
          Notification preferences
        </h1>
        <p className="mt-1 text-[13px] text-ink-600">
          Choose which channels are enabled for you and where the mock provider should deliver.
        </p>
      </div>

      {query.error ? <ErrorNote message={query.error} /> : null}
      {query.notice === "saved" ? <Notice tone="success">Preferences saved.</Notice> : null}

      <form action={updatePreferencesAction} className="card overflow-hidden">
        <ul className="divide-y divide-mist-100">
          {preferences.map((preference) => {
            const channel = preference.channel as ChannelName;
            return (
              <li key={preference.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-[150px] flex-1">
                  <span className={`badge ${channelTone(channel)}`}>{CHANNEL_LABELS[channel]}</span>
                  <p className="mt-1 text-[11.5px] text-ink-600/60">
                    {channel === "IN_APP"
                      ? "Always available — shown in this inbox."
                      : channel === "EMAIL"
                        ? "Mock email delivery to your account address."
                        : channel === "SMS"
                          ? "Mock SMS — needs a phone number."
                          : "Mock Slack — needs a handle."}
                  </p>
                </div>

                <div className="w-[260px]">
                  <label className="sr-only" htmlFor={`target-${channel}`}>
                    {CHANNEL_LABELS[channel]} target
                  </label>
                  <input
                    id={`target-${channel}`}
                    name={`target_${channel}`}
                    defaultValue={preference.target ?? ""}
                    disabled={channel === "IN_APP"}
                    placeholder={
                      channel === "SMS"
                        ? "+1 555 0100"
                        : channel === "SLACK"
                          ? "@responder"
                          : channel === "EMAIL"
                            ? user.email
                            : "in-app inbox"
                    }
                    className="filter-control w-full disabled:bg-mist-100"
                  />
                </div>

                <label className="flex items-center gap-2 text-[12px] font-medium text-ink-700">
                  <input
                    type="checkbox"
                    name={`enabled_${channel}`}
                    defaultChecked={preference.enabled}
                    className="h-4 w-4 rounded border-mist-200 accent-brand-600"
                  />
                  Enabled
                </label>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between border-t border-mist-200 bg-mist-50/60 px-5 py-4">
          <p className="text-[11.5px] text-ink-600/60">
            Nothing is sent externally; the mock provider logs to the server console.
          </p>
          <button type="submit" className="btn btn-primary h-9 px-4 text-[12px]">
            Save preferences
          </button>
        </div>
      </form>
    </div>
  );
}
