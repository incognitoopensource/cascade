# Phase 2 REA Study — Incident Feed

Target: PagerDuty **official public documentation** (the authenticated console is not accessible;
the user has no account access). Four pages captured with REA 7.0.0 on 2026-12-04.

| Page | URL | Evidence ID |
| --- | --- | --- |
| Incidents Overview | https://docs.pagerduty.com/incident-management/incidents/overview | `ev_17ce994e...dda25b9daf` |
| Navigate the Incidents Page | https://docs.pagerduty.com/incident-management/incidents/navigate-incidents-page | `ev_6cfc3665...6413f4bc` |
| Incident Priority | https://docs.pagerduty.com/incident-management/incidents/incident-priority | `ev_4a7e7a48...8535559` |
| Create an Incident (workflow action) | https://docs.pagerduty.com/workflow-actions/pagerduty-incident-management/create-an-incident | `ev_5d1c51a2...5393556c` |

Raw captures: `evidence/phase2/*.result.json`, a11y text `*.a11y.txt`, screenshots.

## SEEN (stated in official docs)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | Three incident statuses: **Triggered**, **Acknowledged**, **Resolved**. Acknowledging claims ownership and halts escalation; the acknowledgement timeout returns the incident to Triggered; resolved incidents can be reopened. | Overview, "Incident Statuses" |
| S2 | Regardless of how an incident is created, its initial status is always **Triggered**. "Declared" = created manually via UI/API; "triggered" = created by integrations/monitoring. | Overview, "Trigger/Declare an Incident" |
| S3 | Incident list rows expose: `#`, Status, Priority, Urgency, Type, Title, Created, Alerts, Service, Assigned to; a total count and a per-page control. | Navigate page, "Find and Filter Incidents" |
| S4 | Scope buttons: **Assigned to me**, **My teams**, **All**; a time-range dropdown (example "Created in the last 30 days"). | Navigate page |
| S5 | Status filter is multi-select with removable chips; it **defaults to Triggered + Acknowledged**. | Navigate page |
| S6 | Additional filters: Main Service, User, Team, Urgency; "Jump to incident number"; sort by Urgency. | Navigate page |
| S7 | Header has **New Incident**; bulk actions include Acknowledge, Resolve, Reassign, Add responders, Merge, Snooze, Priority, Note. | Navigate page, "Take Action on Incidents" |
| S8 | Legacy page offered status options: **Open, Triggered, Acknowledged, Resolved, Any Status**; open counts coloured: triggered red, acknowledged orange, none blue. | Navigate page, "Previous Incidents Page" |
| S9 | Priority uses five configurable levels, typically **P1–P5 or SEV-1–SEV-5**; lower number = higher impact. Colour is configurable; the docs' example uses red/orange for the top levels and blue/gray for lower ones. | Priority page |
| S10 | Priority can be set at creation or after trigger, is shown on the incidents page, and the list can be sorted by it. | Priority page |
| S11 | Creation inputs (workflow action): **Title (required)**, Incident Type (required), Impacted Service (required), Description (optional), **Urgency (high/low, defaults to high)**, Priority (optional), conference fields. A unique incident number is assigned. | Create an Incident, "Inputs" |

## INFERRED (design decisions, not doc claims)

- I1 Our list uses **cards** (docs describe a table). Cards carry the same facts from S3.
- I2 Status chips default to **Triggered + Acknowledged** (S5) — ours mirrors that default.
- I3 Time-range and "Assigned to me" are Phase 5 (assignment lands then); Phase 2 shows team-scoped incidents only.
- I4 Free-text search across title/description is **our addition** — the docs describe a jump-to-number and filters, not full-text search (see UNKNOWN).
- I5 Severity colour mapping (SEV-1 red … SEV-5 slate) is our own visual language; S9 explicitly calls target colours configurable.

## UNKNOWN (no evidence — do not claim parity)

- Whether the product has free-text incident search (docs only show jump-to-incident-number + filters).
- Default sort order and default time range in practice.
- Exact card/row visuals, empty-state copy, pagination defaults.
- Whether severity (SEV-x) is a first-class UI field distinct from priority in the new page.
- Keyboard shortcuts and bulk-action keyboard behaviour.

## What Phase 2 builds (from the brief + this evidence)

Team-scoped incident feed: list, severity badge, status filter chips (default open), severity filter,
search, create dialog (title/description/severity/urgency/team), seeded incidents, RBAC (viewer
read-only), counts. State transitions and assignment deliberately deferred to Phase 5.
