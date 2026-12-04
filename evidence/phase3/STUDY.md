# Phase 3 REA Study — On-call Rotations

Target: official PagerDuty documentation (authenticated console not accessible).
Captured with REA 7.0.0 on 2026-12-04.

| Page | URL | Evidence ID |
| --- | --- | --- |
| Schedule Basics | https://docs.pagerduty.com/incident-management/schedules/schedule-basics | `ev_a16f30d8…` |
| Schedule Examples | https://docs.pagerduty.com/incident-management/schedules/schedule-examples | `ev_1d33c4f0…` |
| Shift-Based Schedules | https://docs.pagerduty.com/incident-management/schedules/shift-based-schedules | `ev_2249c3e6…` |
| My On-Call Shifts | https://docs.pagerduty.com/incident-management/schedules/my-on-call-shifts | `ev_a6a6e3a4…` |
| Edit Schedules (overrides) | https://docs.pagerduty.com/incident-management/schedules/edit-schedules | captured (`edit-schedules.a11y.txt`) |

Raw captures in this directory (`*.result.json`, `*.a11y.txt`, screenshots).

## SEEN (stated in official docs)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | Schedules determine who is notified when an incident triggers; a schedule is connected to services through an escalation policy. | Schedule Basics |
| S2 | Rotation types: **daily**, **weekly**, or **custom** with a shift length in hours/days/weeks. A **handoff time** decides when responsibility moves. | Schedule Basics, Step 2 |
| S3 | Users rotate **top to bottom** through the on-call order and can be drag-and-drop reordered. | Schedule Basics, Step 1 |
| S4 | Time zone defaults to the account time zone and can be changed per schedule. | Schedule Basics |
| S5 | A layer has a **start time**; schedules are built from layers, newest layer takes precedence, max 60 layers, one user on call at a time (legacy schedules). | Schedule Basics |
| S6 | Shift-based schedules use **named rotations** with active days, active times, a handoff, and a shift assignment type; quick-start templates include Weekly Handoff, Workweek/Weekend, Follow the Sun. | Shift-Based Schedules |
| S7 | **Overrides** are manual one-time adjustments (sick, vacation, swaps). Create for a specific shift or any span; fields are **User**, **Start date/time**, **End date/time**; an override creates its own layer. | Edit Schedules, "Create Overrides" |
| S8 | "All roles, with the exception of Restricted Access, Observers, Limited Stakeholders, and Full Stakeholders, can create overrides." | Edit Schedules |
| S9 | My On-Call Shifts shows current and upcoming shifts and allows creating overrides; a widget on the Incidents page shows the current shift. | My On-Call Shifts |

## INFERRED (our design decisions)

- I1 Our model: one rotation layer per schedule; on-call is computed from an anchor + shift length rather than rendered from multiple layers.
- I2 "Daily schedule advancement": computed at read time (pure function), no cron needed — equivalent outcome, simpler ownership.
- I3 Calendar view = 4-week day grid with the on-call name per day (docs show a final-schedule preview, not this exact grid).
- I4 Viewer role is read-only for schedule management; non-viewer team members can create schedules, add members and overrides.
- I5 Time zones: stored IANA zone per schedule; handoff input converted local→UTC; DST is not re-anchored per shift (documented limitation below).

## UNKNOWN (no evidence)

- Multi-layer precedence behaviour in practice (we ship a single layer).
- DST transition handling for recurring shifts; docs don't describe the algorithm.
- Exact schedule-builder UI, validation copy, and override modal visuals.
- How shift-based "active days/times" splits a day across rotations.
- On-call API pagination and exported calendar formats.

## What Phase 3 builds

Team-scoped schedules with weekly/daily/custom rotations, ordered members, schedule time zone,
current on-call lookup, 4-week calendar, overrides (user + start/end), RBAC (viewers read-only),
and seeded schedules for both workspaces. Tests cover creation, on-call math, time-zone conversion,
override precedence and invalid input.
