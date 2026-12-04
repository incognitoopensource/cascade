import Link from "next/link";
import { redirect } from "next/navigation";
import { CreatePolicyDialog } from "@/components/escalations/create-policy-dialog";
import { currentUser } from "@/lib/session";
import { listPolicies, ruleTargetName } from "@/lib/escalation-service";
import { writableTeams } from "@/lib/incident-service";
import { totalAttempts } from "@/lib/escalation";

export const metadata = { title: "Escalation policies" };

export default async function EscalationsPage() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const policies = await listPolicies(user.id);
  const teams = await writableTeams(user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Response plans
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink-900">
            Escalation policies
          </h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Ordered levels that page one target at a time until someone acknowledges.
          </p>
        </div>
        {teams.length > 0 ? (
          <CreatePolicyDialog teams={teams} />
        ) : (
          <span className="rounded-full border border-mist-200 bg-white px-3 py-1.5 text-[12px] font-medium text-ink-600/70">
            Viewers can read policies but not edit them
          </span>
        )}
      </div>

      {policies.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mist-100 text-ink-600/50">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M12 3a5 5 0 00-5 5v3L5 16h14l-2-5V8a5 5 0 00-5-5z" strokeLinejoin="round" />
              <path d="M10 19a2 2 0 004 0" strokeLinecap="round" />
            </svg>
          </span>
          <h3 className="mt-4 text-sm font-semibold text-ink-900">No escalation policies yet</h3>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-600">
            Create a policy, then add levels: who to page, and how long they have to respond.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {policies.map((policy) => {
            const levels = policy.rules.length;
            const attempts = totalAttempts(levels, policy.repeatCount);
            return (
              <Link
                key={policy.id}
                href={`/dashboard/escalations/${policy.id}`}
                className="card group p-5 transition hover:border-brand-300 hover:shadow-[0_18px_40px_-24px_rgba(79,70,229,0.45)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-ink-900 group-hover:text-brand-600">
                      {policy.name}
                    </h2>
                    <p className="mt-0.5 text-[12px] text-ink-600/60">
                      {policy.team.name} · {levels} {levels === 1 ? "level" : "levels"}
                      {policy.repeatCount > 0 ? ` · repeats ${policy.repeatCount}×` : " · no repeat"}
                    </p>
                  </div>
                  <span className="rounded-full bg-mist-100 px-2.5 py-1 text-[11px] font-medium text-ink-600">
                    {attempts} attempts
                  </span>
                </div>

                <ol className="mt-4 space-y-1.5">
                  {policy.rules.slice(0, 4).map((rule, index) => (
                    <li key={rule.id} className="flex items-center gap-2 rounded-lg bg-mist-50 px-2.5 py-1.5 text-[12px]">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-ink-700 ring-1 ring-mist-200">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium text-ink-800">
                        {ruleTargetName(rule)}
                      </span>
                      <span className="shrink-0 text-[11px] text-ink-600/60">
                        {index === 0
                          ? "immediate"
                          : `after ${policy.rules[index - 1].delayMinutes} min`}
                      </span>
                    </li>
                  ))}
                  {levels > 4 ? (
                    <li className="px-2.5 text-[11px] text-ink-600/50">+{levels - 4} more levels</li>
                  ) : null}
                </ol>

                <div className="mt-4 flex justify-end border-t border-mist-200 pt-3 text-[12px] font-medium text-brand-600">
                  Open policy →
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
