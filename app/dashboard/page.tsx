import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateTeamForm } from "@/components/team/create-team-form";
import { Avatar } from "@/components/ui/avatar";
import { currentUser } from "@/lib/session";
import { listTeamsForUser } from "@/lib/team-service";
import { incidentCounts } from "@/lib/incident-service";
import { ROLE_LABELS, roleTone } from "@/lib/roles";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const [teams, counts] = await Promise.all([listTeamsForUser(user.id), incidentCounts(user.id)]);
  const openIncidents = counts.TRIGGERED + counts.ACKNOWLEDGED;
  const roles = teams.map((team) => team.memberships[0]?.role).filter(Boolean);
  const memberTotal = teams.reduce((sum, team) => sum + team._count.memberships, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Your workspace
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink-900">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Local session active. Everything below is served from SQLite on this machine.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[12px] font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Local session · SQLite
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Workspaces", value: teams.length, hint: "teams you belong to" },
          { label: "Members across teams", value: memberTotal, hint: "including you" },
          {
            label: "Open incidents",
            value: openIncidents,
            hint: `${counts.TRIGGERED} triggered · ${counts.ACKNOWLEDGED} acknowledged`,
          },
          {
            label: "Highest role",
            value: roles.includes("ADMIN")
              ? "Admin"
              : roles.includes("MEMBER")
                ? "Member"
                : roles.includes("RESPONDER")
                  ? "Responder"
                  : "Viewer",
            hint: "per workspace below",
          },
        ].map((stat) => (
          <div key={stat.label} className="card px-5 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-600/60">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900">{stat.value}</p>
            <p className="mt-0.5 text-[12px] text-ink-600/70">
              {stat.label === "Open incidents" ? (
                <Link href="/dashboard/incidents" className="font-medium text-brand-600 hover:text-brand-500">
                  Open the incident feed →
                </Link>
              ) : (
                stat.hint
              )}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-ink-900">Your workspaces</h2>
            <span className="text-[12px] text-ink-600/60">{teams.length} total</span>
          </div>

          {teams.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-14 text-center">
              <Avatar name={user.name} size={48} />
              <h3 className="mt-4 text-sm font-semibold text-ink-900">No workspaces yet</h3>
              <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-ink-600">
                Create your first workspace on the right — you will become its admin.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((team) => {
                const role = team.memberships[0]?.role ?? "VIEWER";
                return (
                  <Link
                    key={team.id}
                    href={`/dashboard/teams/${team.slug}`}
                    className="card group flex flex-col gap-3 p-5 transition hover:border-brand-300 hover:shadow-[0_18px_40px_-24px_rgba(79,70,229,0.45)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-sm font-bold text-brand-600">
                          {team.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-ink-900 group-hover:text-brand-600">
                            {team.name}
                          </h3>
                          <p className="font-mono text-[11px] text-ink-600/50">/{team.slug}</p>
                        </div>
                      </div>
                      <span className={`badge ${roleTone(role)}`}>{ROLE_LABELS[role]}</span>
                    </div>

                    <p className="line-clamp-2 min-h-[34px] text-[12.5px] leading-relaxed text-ink-600/80">
                      {team.description ?? "No description yet."}
                    </p>

                    <div className="flex items-center justify-between border-t border-mist-200 pt-3 text-[11px] text-ink-600/60">
                      <span>{team._count.memberships} members</span>
                      <span className="font-medium text-brand-600 group-hover:translate-x-0.5">
                        Open workspace →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Create a workspace</h2>
            <p className="mb-4 mt-1 text-[12px] leading-relaxed text-ink-600/70">
              You become the admin. Invite teammates immediately after.
            </p>
            <CreateTeamForm />
          </div>

          <div className="rounded-2xl border border-ember-500/25 bg-amber-50/70 p-4 text-[12px] leading-relaxed text-amber-900">
            <p className="font-semibold">Demo tip</p>
            <p className="mt-1 text-amber-900/80">
              Sign in as <span className="font-mono">priya@cascade.dev</span> to see how a{" "}
              <strong>Viewer</strong> cannot manage members, or{" "}
              <span className="font-mono">miguel@cascade.dev</span> for Responder.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
