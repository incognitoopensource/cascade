import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateScheduleDialog } from "@/components/on-call/create-schedule-dialog";
import { Avatar } from "@/components/ui/avatar";
import { currentUser } from "@/lib/session";
import { writableTeams } from "@/lib/incident-service";
import { listSchedules } from "@/lib/schedule-service";
import { resolveOnCall } from "@/lib/oncall";
import { rotationSummary } from "@/lib/schedule-meta";
import { formatDateTimeInZone, zoneOffsetLabel } from "@/lib/tz";

export const metadata = { title: "On-call" };

export default async function OnCallPage() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const schedules = await listSchedules(user.id);
  const teams = await writableTeams(user.id);
  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Coverage
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink-900">On-call</h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Rotations across your workspaces. Shown in each schedule&apos;s time zone.
          </p>
        </div>
        {teams.length > 0 ? (
          <CreateScheduleDialog teams={teams} />
        ) : (
          <span className="rounded-full border border-mist-200 bg-white px-3 py-1.5 text-[12px] font-medium text-ink-600/70">
            Viewers can read schedules but not edit them
          </span>
        )}
      </div>

      {schedules.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mist-100 text-ink-600/50">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
            </svg>
          </span>
          <h3 className="mt-4 text-sm font-semibold text-ink-900">No schedules yet</h3>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-600">
            Create a rotation to see who is on call now and in the coming weeks.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {schedules.map((schedule) => {
            const current = resolveOnCall(schedule, schedule.members, schedule.overrides, now);
            return (
              <Link
                key={schedule.id}
                href={`/dashboard/on-call/${schedule.id}`}
                className="card group p-5 transition hover:border-brand-300 hover:shadow-[0_18px_40px_-24px_rgba(79,70,229,0.45)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-ink-900 group-hover:text-brand-600">
                      {schedule.name}
                    </h2>
                    <p className="mt-0.5 text-[12px] text-ink-600/60">
                      {schedule.team.name} · {rotationSummary(schedule.shiftLengthHours)} ·{" "}
                      {schedule.timezone} ({zoneOffsetLabel(now, schedule.timezone)})
                    </p>
                  </div>
                  <span className="rounded-full bg-mist-100 px-2.5 py-1 text-[11px] font-medium text-ink-600">
                    {schedule.members.length} on rotation
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-mist-200 bg-mist-50 px-3.5 py-3">
                  {current ? (
                    <>
                      <Avatar name={current.user.name} size={38} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-600/50">
                          On call now
                        </p>
                        <p className="truncate text-[13.5px] font-semibold text-ink-900">
                          {current.user.name}
                          {current.source === "override" ? (
                            <span className="ml-2 rounded-full bg-ember-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              Override
                            </span>
                          ) : null}
                        </p>
                        <p className="truncate text-[11.5px] text-ink-600/60">
                          until {formatDateTimeInZone(current.shiftEnd, schedule.timezone)}
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-[12.5px] text-ink-600/70">
                      No one on this rotation yet — open it to add members.
                    </p>
                  )}
                  <span className="text-[12px] font-medium text-brand-600 group-hover:translate-x-0.5">
                    Open →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
