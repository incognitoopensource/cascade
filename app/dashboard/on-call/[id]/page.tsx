import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  addMemberAction,
  deleteOverrideAction,
  removeMemberAction,
} from "@/app/actions/schedules";
import { OverrideDialog } from "@/components/on-call/override-dialog";
import { Avatar } from "@/components/ui/avatar";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { AppError } from "@/lib/errors";
import { buildCalendar, resolveOnCall } from "@/lib/oncall";
import { rotationSummary } from "@/lib/schedule-meta";
import { getSchedule, teamMembers } from "@/lib/schedule-service";
import { currentUser } from "@/lib/session";
import { formatDateTimeInZone, zoneOffsetLabel } from "@/lib/tz";

export const metadata = { title: "Schedule" };

const noticeText: Record<string, string> = {
  "member-added": "Member added to the rotation.",
  "member-removed": "Member removed from the rotation.",
  "override-created": "Override scheduled.",
  "override-deleted": "Override deleted.",
};

export default async function SchedulePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const query = await searchParams;

  let data;
  try {
    data = await getSchedule(user.id, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }

  const { schedule, membership } = data;
  const now = new Date();
  const members = schedule.members.map((member) => ({ position: member.position, user: member.user }));
  const overrides = schedule.overrides.map((override) => ({
    startsAt: override.startsAt,
    endsAt: override.endsAt,
    user: override.user,
  }));
  const current = resolveOnCall(schedule, members, overrides, now);
  const calendar = buildCalendar(schedule, members, overrides, { days: 28, now });
  const canEdit = membership.role !== "VIEWER";

  const allTeamMembers = await teamMembers(schedule.teamId);
  const onRotation = new Set(schedule.members.map((member) => member.userId));
  const available = allTeamMembers.filter((member) => !onRotation.has(member.userId));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/on-call"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-600/70 hover:text-brand-600"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          All schedules
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">{schedule.name}</h1>
            <p className="mt-1 text-[12.5px] text-ink-600/70">
              {schedule.team.name} · {rotationSummary(schedule.shiftLengthHours)} ·{" "}
              <span className="font-mono">{schedule.timezone}</span> (
              {zoneOffsetLabel(now, schedule.timezone)})
            </p>
          </div>
        </div>
      </div>

      {query.error ? <ErrorNote message={query.error} /> : null}
      {query.notice && noticeText[query.notice] ? (
        <Notice tone="success">{noticeText[query.notice]}</Notice>
      ) : null}
      {!canEdit ? (
        <Notice>
          You have <strong>Viewer</strong> access to this workspace: schedules are read-only. Ask an
          admin for edit access.
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="bg-gradient-to-br from-ink-950 via-ink-900 to-brand-700 px-6 py-5 text-white">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
                On call now
              </p>
              {current ? (
                <div className="mt-2 flex items-center gap-4">
                  <Avatar name={current.user.name} size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-lg font-semibold">
                      <span className="truncate">{current.user.name}</span>
                      {current.source === "override" ? (
                        <span className="rounded-full bg-ember-500/20 px-2 py-0.5 text-[10px] font-semibold text-ember-400">
                          Override
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[12px] text-white/60">
                      until {formatDateTimeInZone(current.shiftEnd, schedule.timezone)} ·{" "}
                      {schedule.timezone}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-white/70">
                  Nobody is on call — add members to the rotation.
                </p>
              )}
            </div>
            <div className="grid grid-cols-3 divide-x divide-mist-200 text-center">
              {[
                { label: "Rotation", value: rotationSummary(schedule.shiftLengthHours) },
                { label: "Members", value: String(schedule.members.length) },
                { label: "Overrides", value: String(schedule.overrides.length) },
              ].map((stat) => (
                <div key={stat.label} className="px-3 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-600/50">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 text-[13px] font-semibold text-ink-900">{stat.value}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-ink-900">Next 4 weeks</h2>
              <span className="text-[11.5px] text-ink-600/60">
                Handoff {formatDateTimeInZone(schedule.anchorAt, schedule.timezone)}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {calendar.slice(0, 7).map((day) => (
                <div
                  key={`head-${day.key}`}
                  className="pb-1 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-600/50"
                >
                  {day.weekday}
                </div>
              ))}
              {calendar.map((day) => (
                <div
                  key={day.key}
                  className={`min-h-[74px] rounded-lg border px-1.5 py-1.5 ${
                    day.isToday
                      ? "border-brand-400 bg-brand-500/10"
                      : "border-mist-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10.5px] ${day.isToday ? "font-bold text-brand-700" : "text-ink-600/50"}`}>
                      {day.dayNumber}
                    </span>
                    {day.isOverride ? <span className="h-1.5 w-1.5 rounded-full bg-ember-500" /> : null}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[10.5px] font-medium leading-tight text-ink-800">
                    {day.onCallName ?? "—"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Rotation</h2>
            <p className="mb-3 mt-0.5 text-[11.5px] text-ink-600/60">Top to bottom, then repeat.</p>

            <ol className="space-y-2">
              {schedule.members.map((member, index) => (
                <li key={member.id} className="flex items-center gap-3 rounded-xl border border-mist-200 px-3 py-2">
                  <span className="w-4 text-center text-[11px] font-semibold text-ink-600/40">
                    {index + 1}
                  </span>
                  <Avatar name={member.user.name} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-ink-900">{member.user.name}</p>
                    <p className="truncate text-[11px] text-ink-600/50">{member.user.email}</p>
                  </div>
                  {canEdit ? (
                    <form action={removeMemberAction}>
                      <input type="hidden" name="scheduleId" value={schedule.id} />
                      <input type="hidden" name="memberUserId" value={member.userId} />
                      <button
                        type="submit"
                        aria-label={`Remove ${member.user.name}`}
                        className="rounded-lg p-1.5 text-ink-600/40 hover:bg-red-50 hover:text-red-600"
                      >
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                          <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                        </svg>
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ol>

            {canEdit && available.length > 0 ? (
              <form action={addMemberAction} className="mt-3 flex gap-2">
                <input type="hidden" name="scheduleId" value={schedule.id} />
                <select name="memberUserId" className="filter-control flex-1" aria-label="Add member">
                  {available.map((member) => (
                    <option key={member.userId} value={member.userId}>
                      {member.user.name}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-ghost h-9 px-3 text-[12px]">
                  Add
                </button>
              </form>
            ) : null}
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink-900">Overrides</h2>
              {canEdit ? (
                <OverrideDialog
                  scheduleId={schedule.id}
                  members={allTeamMembers.map((member) => member.user)}
                />
              ) : null}
            </div>
            {schedule.overrides.length === 0 ? (
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-600/70">
                No overrides. Use one to cover a vacation, sick day or shift swap.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {schedule.overrides.map((override) => (
                  <li key={override.id} className="rounded-xl border border-mist-200 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Avatar name={override.user.name} size={24} />
                      <p className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink-900">
                        {override.user.name}
                      </p>
                      {canEdit ? (
                        <form action={deleteOverrideAction}>
                          <input type="hidden" name="scheduleId" value={schedule.id} />
                          <input type="hidden" name="overrideId" value={override.id} />
                          <button
                            type="submit"
                            className="text-[11px] font-medium text-red-600/80 hover:text-red-700"
                          >
                            Delete
                          </button>
                        </form>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-600/60">
                      {formatDateTimeInZone(override.startsAt, schedule.timezone)} →{" "}
                      {formatDateTimeInZone(override.endsAt, schedule.timezone)}
                    </p>
                    {override.reason ? (
                      <p className="mt-0.5 text-[11px] italic text-ink-600/50">{override.reason}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
