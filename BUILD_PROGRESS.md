# BUILD PROGRESS — Cascade

Updated: 2026-12-04 · Phase 1–3 complete, Phase 4 not started.

## Phase 1 — Auth, Users & Teams ✅

Study: `https://www.pagerduty.com/` public surface (REA captures in `evidence/phase1/`).

| Item | Status | Notes |
| --- | --- | --- |
| Sign up / sign in / sign out | ✅ | 3-step wizard; email-first two-step sign-in |
| Password reset | ✅ | local one-hour single-use link |
| Workspaces, membership, roles | ✅ | ADMIN / MEMBER / RESPONDER / VIEWER |
| Invites | ✅ | local email-bound expiring links |
| RBAC + session cookies | ✅ | server checks, HttpOnly, proxy guard |
| Tests / build / click-through | ✅ | see logs below |

## Phase 2 — Incident feed ✅

Study: **official PagerDuty documentation** (authenticated console not accessible).
Evidence: `evidence/phase2/STUDY.md` + four REA captures (`*.result.json`, `*.a11y.txt`,
screenshots) of:
`incidents/overview`, `incidents/navigate-incidents-page`, `incidents/incident-priority`,
`workflow-actions/.../create-an-incident`.

| Item | Status | Notes |
| --- | --- | --- |
| Incident list (team-scoped) | ✅ | cards, not rows (documented table → our design) |
| Status filter | ✅ | Open default = Triggered+Acknowledged (docs S5) |
| Severity filter + badges | ✅ | SEV-1…SEV-5 |
| Search | ✅ | title + description, case-insensitive (our addition; docs gap) |
| Create incident dialog | ✅ | title, description, workspace, severity, urgency |
| Per-team numbering | ✅ | `@@unique([teamId, number])`, max+1 |
| Viewer read-only | ✅ | no button; server refuses creation |
| Seed data | ✅ | 11 incidents, 8 open |
| Tests | ✅ | 5 new tests (25 total) |
| Build + click-through | ✅ | see log |

### Verification log (2026-12-04, final run)

- `npx vitest run` → **25 passed / 7 files** (auth, teams, invites, RBAC, validation, incidents, HTTP).
- `npm run build` → **passes**, 9 routes.
- `node scripts/verify-ui.mjs` → **18/18 checks**, including:
  - feed renders with seeded incidents, severity filter narrows to SEV-1
  - search finds "Ledger reconciliation mismatch"
  - declare-incident dialog creates an incident and it appears in the feed
  - viewer has no declare button; anonymous redirect; invite + team flows still pass
- Screenshots: `evidence/phase1/verify-incidents.png`, `verify-dashboard.png`,
  `verify-team-admin.png`, `verify-team-viewer.png`.

### Evidence vs. inference (Phase 2)

- SEEN: three statuses + ack halts escalation + ack-timeout retrigger + resolved can reopen;
  initial status always Triggered; list columns; Assigned-to-me/My-teams/All; multi-select
  status chips defaulting to Triggered+Acknowledged; filters (service/user/team/urgency);
  jump-to-number; priority P1–P5 / SEV-1–SEV-5, lower = higher impact; create fields
  (title required, urgency high/low default high, priority optional).
- INFERRED: card layout; our severity colour scale; team-scoped feed without assignment;
  time-range and Assigned-to-me deferred to Phase 5.
- UNKNOWN: whether free-text incident search exists; default sort; exact visuals/empty copy;
  whether severity is a first-class UI field; keyboard shortcuts.

### Limitation (honest)

REA scripted clicks remain flaky against the Next dev server (pre-hydration submit), so
interaction checks run on the Chromium bundled with REA via playwright-core. The study itself
is REA-captured. The target console is not accessible, so nothing about authenticated target UI
is claimed.

## Phase 3 — On-call rotations ✅

Study: official PagerDuty schedule docs (authenticated console inaccessible).
Evidence: `evidence/phase3/STUDY.md` + five REA captures:
schedule-basics, schedule-examples, shift-based-schedules, my-on-call-shifts,
edit-schedules (overrides).

| Item | Status | Notes |
| --- | --- | --- |
| Schedule creation | ✅ | daily / weekly / custom, handoff time, IANA zone |
| Rotation members | ✅ | ordered top→bottom, add/remove, re-indexed positions |
| On-call lookup | ✅ | pure `resolveOnCall` at any instant, wraps correctly |
| Time zones | ✅ | local handoff → UTC conversion; display + GMT offset in zone |
| 4-week calendar | ✅ | per-day on-call, today highlighted, override markers |
| Overrides | ✅ | user + start/end in zone, reason, delete; precedence over rotation |
| RBAC | ✅ | viewers read-only (no create/add/override/delete); enforced server-side |
| Seed | ✅ | 2 schedules (IST + US/Pacific), 3 members each, 1 override each |
| Tests | ✅ | 5 new (30 total) |
| Build + click-through | ✅ | see log |

### Verification log (2026-12-04, final run)

- `npx vitest run` → **30 passed / 8 files**.
- `npm run build` → **passes**, 10 routes.
- `node scripts/verify-ui.mjs` → **22/22 checks**, including on-call page + schedule detail
  (rotation list, 4-week calendar, override dialog) and viewer read-only schedule controls.
- Screenshots: `evidence/phase1/verify-oncall.png`, `verify-schedule.png`.

### Evidence vs. inference (Phase 3)

- SEEN: schedules route notifications via escalation policies; daily/weekly/custom rotations
  with handoff time; users rotate top→bottom; per-schedule time zone (defaults account zone);
  layers with start time and newest-layer precedence (max 60); shift-based named rotations and
  quick-start templates; overrides with User + Start/End date-time, created as a layer; all
  roles except restricted can create overrides; My On-Call Shifts view.
- INFERRED: single-layer model; computed on-call (no cron); 4-week grid; viewer read-only.
- UNKNOWN: multi-layer precedence in practice; DST re-anchoring for recurring shifts; exact
  builder/override UI; "active days/times" splitting; API pagination.

### Known limitations

- Fixed-length shifts mean a schedule anchored before a DST change keeps the original UTC
  offset until recreated; docs do not describe the target algorithm either (UNKNOWN).
- Positions are re-indexed after removal to keep rotation order stable.

## Phase 4–8 — Not started

Escalation policies → incident lifecycle → notifications → status page → integrations.

## Repo

Commits: Phase 1 `e4e3e14`, UI fix `b1866ae`, Phase 2 `f5f0fb8`, Phase 3 pending commit.
Run gate before every commit: `npx tsc --noEmit && npx vitest run && npm run build` (+ `node scripts/verify-ui.mjs`).
