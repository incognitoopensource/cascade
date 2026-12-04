import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { addRuleAction, deleteRuleAction } from "@/app/actions/escalations";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { AppError } from "@/lib/errors";
import { formatOffset, planEscalation, totalAttempts } from "@/lib/escalation";
import {
  getPolicy,
  policyTargets,
  ruleTargetKind,
  ruleTargetName,
} from "@/lib/escalation-service";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Escalation policy" };

const noticeText: Record<string, string> = {
  "rule-added": "Escalation level added.",
  "rule-deleted": "Escalation level removed.",
};

export default async function PolicyPage({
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
    data = await getPolicy(user.id, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }

  const { policy, membership } = data;
  const canEdit = membership.role !== "VIEWER";
  const targets = await policyTargets(policy.teamId);

  const specs = policy.rules.map((rule) => ({
    position: rule.position,
    delayMinutes: rule.delayMinutes,
    targetName: ruleTargetName(rule),
  }));
  const preview = planEscalation(specs, policy.repeatCount);
  const attempts = totalAttempts(specs.length, policy.repeatCount);
  const shown = preview.slice(0, 15);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/escalations"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-600/70 hover:text-brand-600"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          All policies
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">{policy.name}</h1>
            <p className="mt-1 text-[12.5px] text-ink-600/70">
              {policy.team.name} · {specs.length} {specs.length === 1 ? "level" : "levels"} ·{" "}
              {policy.repeatCount > 0 ? `repeats ${policy.repeatCount}×` : "does not repeat"} ·{" "}
              {attempts} total attempts
            </p>
            {policy.description ? (
              <p className="mt-1.5 max-w-xl text-[12.5px] text-ink-600">{policy.description}</p>
            ) : null}
          </div>
        </div>
      </div>

      {query.error ? <ErrorNote message={query.error} /> : null}
      {query.notice && noticeText[query.notice] ? (
        <Notice tone="success">{noticeText[query.notice]}</Notice>
      ) : null}
      {!canEdit ? (
        <Notice>
          You have <strong>Viewer</strong> access: policies are read-only. Ask an admin for edit
          access.
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-mist-200 px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink-900">Escalation levels</h2>
            <span className="text-[12px] text-ink-600/60">Top to bottom, one target per level</span>
          </div>

          {policy.rules.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-ink-800">No levels yet</p>
              <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-600">
                Add the first level — it is notified immediately when an incident triggers.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-mist-100">
              {policy.rules.map((rule, index) => (
                <li key={rule.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-[11px] font-bold text-brand-700">
                    L{index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink-900">
                      {ruleTargetName(rule)}
                    </p>
                    <p className="text-[11.5px] text-ink-600/60">
                      {ruleTargetKind(rule) === "SCHEDULE" ? "On-call schedule" : "User"} ·{" "}
                      {index === 0
                        ? "notified immediately"
                        : `paged ${policy.rules[index - 1].delayMinutes} min after the previous level`}
                    </p>
                  </div>
                  {canEdit ? (
                    <form action={deleteRuleAction}>
                      <input type="hidden" name="policyId" value={policy.id} />
                      <input type="hidden" name="ruleId" value={rule.id} />
                      <button
                        type="submit"
                        className="rounded-lg px-2 py-1 text-[11.5px] font-medium text-red-600/80 hover:bg-red-50 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ol>
          )}

          {canEdit ? (
            <form action={addRuleAction} className="border-t border-mist-200 bg-mist-50/60 px-5 py-4">
              <input type="hidden" name="policyId" value={policy.id} />
              <p className="mb-2 text-[12px] font-semibold text-ink-800">Add level</p>
              <div className="flex flex-wrap items-end gap-2">
                <div className="w-[130px]">
                  <label htmlFor="rule-delay" className="label">Wait (min)</label>
                  <input
                    id="rule-delay"
                    name="delayMinutes"
                    type="number"
                    min={0}
                    max={1440}
                    defaultValue={policy.rules.length === 0 ? 0 : 5}
                    className="field h-9"
                  />
                </div>
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="rule-target" className="label">Notify</label>
                  <select id="rule-target" name="target" className="filter-control w-full">
                    {targets.schedules.length > 0 ? (
                      <optgroup label="On-call schedules">
                        {targets.schedules.map((schedule) => (
                          <option key={schedule.id} value={`schedule:${schedule.id}`}>
                            {schedule.name}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                    {targets.members.length > 0 ? (
                      <optgroup label="Users">
                        {targets.members.map((member) => (
                          <option key={member.userId} value={`user:${member.userId}`}>
                            {member.user.name}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </select>
                </div>
                <button type="submit" className="btn btn-primary h-9 px-4 text-[12px]">
                  Add level
                </button>
              </div>
              <p className="hint">
                {policy.rules.length === 0
                  ? "The first level is always notified immediately — the wait is ignored."
                  : "How long the previous level has to acknowledge before this new level is paged."}
              </p>
            </form>
          ) : null}
        </section>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Escalation preview</h2>
            <p className="mt-0.5 text-[11.5px] text-ink-600/60">
              Trigger now · {attempts} attempts planned
            </p>

            {shown.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-ink-600/70">
                Add a level to see the notification timeline.
              </p>
            ) : (
              <ol className="mt-3 space-y-2">
                {shown.map((step) => (
                  <li key={`${step.attempt}-${step.rulePosition}`} className="flex items-center gap-2.5">
                    <span className="w-[74px] shrink-0 text-right font-mono text-[10.5px] text-ink-600/60">
                      {formatOffset(step.notifyOffsetMinutes)}
                    </span>
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mist-100 text-[9.5px] font-bold text-ink-700">
                      {step.level}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[12px] text-ink-800">
                      {step.targetName}
                    </span>
                    <span className="shrink-0 text-[10px] text-ink-600/40">
                      {step.attempt}/{attempts}
                    </span>
                  </li>
                ))}
              </ol>
            )}

            {preview.length > shown.length ? (
              <p className="mt-2 text-[11px] text-ink-600/50">
                +{preview.length - shown.length} more notifications…
              </p>
            ) : null}

            <p className="mt-4 rounded-lg bg-mist-50 px-3 py-2 text-[11px] leading-relaxed text-ink-600/70">
              Any acknowledgement stops the policy immediately; resolving or reassigning also stops
              escalation.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
