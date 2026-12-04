# BUILD PROGRESS — Cascade

Updated: 2026-12-04 · Phase 1–2 complete, Phase 3 not started.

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

## Phase 3 — On-call rotations (NOT STARTED — awaiting approval)

Proposed study source: official PagerDuty docs (schedules, rotations, overrides, on-call
lookup) via REA, same labelling. Needs user go-ahead.

## Phase 4–8 — Not started

Escalation policies → incident lifecycle → notifications → status page → integrations.

## Repo

Commits: Phase 1 `e4e3e14`, UI fix `b1866ae`, Phase 2 pending commit.
Run gate before every commit: `npx tsc --noEmit && npx vitest run && npm run build` (+ `node scripts/verify-ui.mjs`).
