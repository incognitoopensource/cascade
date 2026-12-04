# Phase 5 REA Study — Incident Detail & Lifecycle

Target: official PagerDuty documentation (authenticated console not accessible).
Captured with REA 7.0.0 on 2026-12-04 (plus the Phase 2 overview capture).

| Page | URL | Evidence ID |
| --- | --- | --- |
| Reopen Incidents | https://docs.pagerduty.com/incident-management/incidents/reopen-incidents | `ev_ff2bb805…` |
| Edit Incidents (notes, urgency) | https://docs.pagerduty.com/incident-management/incidents/edit-incidents | `ev_f8607b46…` |
| Required Fields on Resolve | https://docs.pagerduty.com/incident-management/incidents/required-fields-on-resolve | `ev_9a1dc3fe…` |
| Incidents Overview (statuses, timeline) | https://docs.pagerduty.com/incident-management/incidents/overview (`evidence/phase2`) | `ev_17ce994e…` |

## SEEN (stated in official docs)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | Every incident has a **Timeline** tab in the details page showing timestamps of each status change plus all other actions and notifications. | Overview, "Incident Timeline" |
| S2 | Statuses: Triggered → Acknowledged → Resolved; acknowledging claims ownership and halts escalation; resolving ends notifications; resolved incidents can be reopened. | Overview, "Incident Statuses" |
| S3 | **Notes** are added on the details page; they help responders and add context. Notes work on **open and resolved** incidents. | Edit Incidents, "Add a Note to an Incident" |
| S4 | A note limit exists: up to **2,000 notes** per incident and **65,535 single-byte characters** per note. | Edit Incidents |
| S5 | **Reopen** is for issues that reoccur or need more work; it **retains context, notes and history**, allows flexible assignment, notifies assigned users, and records a timeline entry. | Reopen Incidents |
| S6 | Reopening an incident from a resolved state restores active work; the timeline entry states the incident was reopened and assigned. | Reopen Incidents |
| S7 | **Required Fields on Resolve** lets teams configure fields plus the standard resolution note on the resolve form; some resolve paths bypass the form. | Required Fields on Resolve |
| S8 | Incidents can be assigned/reassigned to users or escalation policies; the timeline records the action. | Reopen Incidents / Edit Incidents |

## INFERRED (our design decisions)

- I1 Our state machine: `TRIGGERED → ACKNOWLEDGED`, `TRIGGERED/ACKNOWLEDGED → RESOLVED`, `RESOLVED → TRIGGERED` (reopen). Other transitions are rejected.
- I2 Acknowledging assigns the incident to the acknowledging user when unassigned ("claims ownership").
- I3 Assignment is restricted to members of the incident's workspace.
- I4 Resolution time = resolvedAt − createdAt, displayed for resolved incidents.
- I5 Viewer role is read-only (no acknowledge/resolve/reopen/assign/note); server enforces.
- I6 No required-fields form in this phase (free-text resolution note is Phase 6 notification content).

## UNKNOWN (no evidence)

- Whether the target allows resolving directly from triggered in every configuration (our model allows it).
- Required-fields configuration surface and validation copy.
- Note editing/deleting UI details and ordering.
- Snooze/merge behaviour and their interaction with the timeline.
- Exact timeline event taxonomy (we use a small set).

## What Phase 5 builds

Incident detail page with a state machine (trigger → acknowledge → resolve → reopen), assignment to
workspace members, notes, a chronological timeline of events, and resolution-time tracking.
Acknowledgement also sets the assignee when none is set. Tests cover acknowledge, resolve, reopen,
assign, and invalid transitions.
