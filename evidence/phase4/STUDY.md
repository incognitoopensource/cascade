# Phase 4 REA Study — Escalation Policies

Target: official PagerDuty documentation (authenticated console not accessible).
Captured with REA 7.0.0 on 2026-12-04.

| Page | URL | Evidence ID |
| --- | --- | --- |
| Escalation Policy Basics | https://docs.pagerduty.com/incident-management/schedules/escalation-policies | `ev_c716c6e2…` |
| Escalation Policies and Schedules | https://docs.pagerduty.com/incident-management/schedules/escalation-policies-and-schedules | `ev_85a274ce…` |

Raw captures in this directory (`*.result.json`, `*.a11y.txt`, screenshots).

## SEEN (stated in official docs)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | An escalation policy is an **ordered set of rules (levels)**; when an incident triggers, it works down the rules until someone acknowledges. | Escalation Policy Basics, "How Escalation Works" |
| S2 | The **first rule is notified immediately — no delay**. The per-rule "escalates after ___ min" is the **escalation timeout**: time to act before moving to the **next** rule; it does not delay the first notification. | Basics, "The Incident Lifecycle Through a Policy" |
| S3 | If nobody acknowledges before the timeout, the incident escalates to the next rule and notifies its targets; this repeats down the policy. | Basics |
| S4 | Acknowledging **stops escalation and pauses notifications**; resolving/reassigning also stops it; resolving ends the lifecycle. A re-triggered acknowledged incident resumes the policy. | Basics, "What Acknowledgment Does" |
| S5 | Policies can target **users and/or schedules**; multiple targets at one level are notified together. | Basics, "Notify the following users or schedules" |
| S6 | **Repeat**: "If no one acknowledges, repeat this policy ___"; a policy can repeat **up to nine times**. | Basics, "Repeat Your Policy" |
| S7 | Default escalation timeout is **30 minutes**, adjustable. | Basics, "Escalation Timeout" |
| S8 | Policy roles: Account Owner/Admin/Global Admin, Manager base role, or team members granted Manager access. | Basics, "Required User Permissions" |
| S9 | One service has exactly one escalation policy; one policy can serve many services. | Basics |

## INFERRED (our design decisions)

- I1 Our model: rules store a delay (minutes) and a single target (schedule or user); the first rule's delay is forced to 0.
- I2 Repeat loops back to the first rule after the last rule's timeout; total attempts = levels × (repeats + 1).
- I3 Preview timeline is computed for "trigger now" and shown in UTC with relative offsets.
- I4 Viewer role is read-only; non-viewers with team membership manage policies (our RBAC, stricter than S8).
- I5 Assignment/animation is not persisted to incidents yet — Phase 5 will attach policies to incident lifecycle.

## UNKNOWN (no evidence)

- Exact repeat semantics when a policy is edited mid-escalation.
- Behavior when multiple targets at one level include both users and schedules simultaneously (notification ordering inside a level).
- Whether reassignment resets the escalation clock.
- Round-robin assignment internals (separate page, not studied).
- Grouped-alert levels and service-level overrides.

## What Phase 4 builds

Team-scoped policies with ordered levels, per-level delay and target (schedule or user), repeat
count (0–9), a computed escalation timeline preview, max-attempt accounting, and
acknowledgement-stops-escalation logic. Tests cover creation, next target after a delay, max
attempts, acknowledged stopping, and invalid configuration.
