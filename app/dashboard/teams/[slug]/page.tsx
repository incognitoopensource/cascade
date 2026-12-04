import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { changeRoleAction, removeMemberAction } from "@/app/actions/team";
import { InviteForm } from "@/components/team/invite-form";
import { Avatar } from "@/components/ui/avatar";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { AppError } from "@/lib/errors";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES, roleTone, type RoleName } from "@/lib/roles";
import { currentUser } from "@/lib/session";
import { getTeamForUser } from "@/lib/team-service";

export const metadata = { title: "Workspace" };

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

export default async function TeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const { slug } = await params;
  const query = await searchParams;

  let teamData;
  try {
    teamData = await getTeamForUser(user.id, slug);
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }

  const { team, membership } = teamData;
  const isAdmin = membership.role === "ADMIN";
  const role = membership.role as RoleName;

  const noticeText =
    query.notice === "role"
      ? "Member role updated."
      : query.notice === "removed"
        ? "Member removed from the workspace."
        : query.notice === "joined"
          ? "You joined this workspace."
          : null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-600/70 hover:text-brand-600"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          All workspaces
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white shadow-lg shadow-brand-600/25">
              {team.name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-ink-900">{team.name}</h1>
                <span className={`badge ${roleTone(role)}`}>{ROLE_LABELS[role]}</span>
              </div>
              <p className="mt-0.5 font-mono text-[12px] text-ink-600/50">cascade.local/{team.slug}</p>
              <p className="mt-1.5 max-w-xl text-sm text-ink-600">
                {team.description ?? "No description yet."}
              </p>
            </div>
          </div>
          <div className="text-right text-[11px] leading-relaxed text-ink-600/60">
            <p>Created {dateFormat.format(team.createdAt)}</p>
            <p>{team.memberships.length} members · {team.invites.length} pending invites</p>
          </div>
        </div>
      </div>

      {query.error ? <ErrorNote message={query.error} /> : null}
      {noticeText ? <Notice tone="success">{noticeText}</Notice> : null}
      {!isAdmin ? (
        <Notice>
          You have <strong>{ROLE_LABELS[role]}</strong> access: {ROLE_DESCRIPTIONS[role]} Member
          management controls are visible to admins only.
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-mist-200 px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink-900">Members</h2>
            <span className="text-[12px] text-ink-600/60">{team.memberships.length} people</span>
          </div>

          <ul className="divide-y divide-mist-100">
            {team.memberships.map((member) => {
              const memberRole = member.role as RoleName;
              const isSelf = member.userId === user.id;
              return (
                <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <Avatar name={member.user.name} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-900">
                      <span className="truncate">{member.user.name}</span>
                      {isSelf ? (
                        <span className="rounded-full bg-mist-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-600">
                          you
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-[12px] text-ink-600/60">{member.user.email}</p>
                  </div>

                  {isAdmin ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <form action={changeRoleAction} className="flex items-center gap-2">
                        <input type="hidden" name="slug" value={team.slug} />
                        <input type="hidden" name="teamId" value={team.id} />
                        <input type="hidden" name="membershipId" value={member.id} />
                        <select
                          name="role"
                          defaultValue={memberRole}
                          aria-label={`Role for ${member.user.name}`}
                          className="field h-9 w-[130px] px-2.5 text-[12px]"
                        >
                          {ROLES.map((option) => (
                            <option key={option} value={option}>
                              {ROLE_LABELS[option]}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="btn btn-ghost h-9 px-3 text-[12px]">
                          Save
                        </button>
                      </form>

                      {!isSelf ? (
                        <form action={removeMemberAction}>
                          <input type="hidden" name="slug" value={team.slug} />
                          <input type="hidden" name="teamId" value={team.id} />
                          <input type="hidden" name="membershipId" value={member.id} />
                          <button
                            type="submit"
                            className="btn btn-quiet h-9 px-2.5 text-[12px] text-red-600/80 hover:bg-red-50 hover:text-red-700"
                          >
                            Remove
                          </button>
                        </form>
                      ) : null}
                    </div>
                  ) : (
                    <span className={`badge ${roleTone(memberRole)}`}>{ROLE_LABELS[memberRole]}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="space-y-4">
          {isAdmin ? (
            <div className="card p-5">
              <h2 className="text-[15px] font-semibold text-ink-900">Invite a teammate</h2>
              <p className="mb-4 mt-1 text-[12px] leading-relaxed text-ink-600/70">
                Generates a local invite link. Nothing is emailed.
              </p>
              <InviteForm teamId={team.id} slug={team.slug} />
            </div>
          ) : null}

          <div className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Pending invites</h2>
            {team.invites.length === 0 ? (
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-600/70">
                No pending invites. Invite links are shown once when created; re-invite to get a new one.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {team.invites.map((invite) => (
                  <li key={invite.id} className="rounded-xl border border-mist-200 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[12.5px] font-medium text-ink-900">{invite.email}</p>
                      <span className={`badge ${roleTone(invite.role as RoleName)}`}>
                        {ROLE_LABELS[invite.role as RoleName]}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-600/60">
                      Expires {dateFormat.format(invite.expiresAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Your access</h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink-600/70">
              {ROLE_DESCRIPTIONS[role]}
            </p>
            <dl className="mt-3 space-y-1.5 border-t border-mist-200 pt-3 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Workspace slug</dt>
                <dd className="font-mono text-ink-800">{team.slug}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink-600/70">Member since</dt>
                <dd className="text-ink-800">{dateFormat.format(membership.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
