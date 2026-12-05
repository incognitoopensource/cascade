# BUILD PROGRESS — Cascade

Updated: 2026-12-05 · All phases + services + status page creation complete.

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

## Phase 4 — Escalation policies ✅

Study: official escalation docs (authenticated console inaccessible).
Evidence: `evidence/phase4/STUDY.md` + two REA captures
(`escalation-policies`, `escalation-policies-and-schedules`).

| Item | Status | Notes |
| --- | --- | --- |
| Policy creation | ✅ | name, workspace, optional description, repeat 0–9 |
| Level builder | ✅ | ordered levels; target = schedule or user |
| Delays | ✅ | wait before next level; first level forced immediate |
| Escalation plan | ✅ | pure `planEscalation` with repeat cycles |
| Next target | ✅ | `nextEscalation` after a given minute |
| Max attempts | ✅ | levels × (repeats + 1) |
| Acknowledgement stop | ✅ | plan excludes steps after the ack minute |
| Preview timeline | ✅ | offsets, levels, attempt numbers |
| RBAC | ✅ | viewers read-only; server-enforced |
| Seed | ✅ | 2 policies (Platform non-repeating, Payments repeating once) |
| Tests | ✅ | 5 new (35 total) |
| Build + click-through | ✅ | see log |

### Verification log (2026-12-04, final run)

- `npx vitest run` → **35 passed / 9 files**.
- `npm run build` → **passes**, 11 routes.
- `node scripts/verify-ui.mjs` → **26/26 checks**, including policy list, three-level detail,
  preview timeline, add-level builder and viewer read-only policy controls.
- Screenshots: `evidence/phase1/verify-escalations.png`, `verify-escalation-detail.png`.

### Evidence vs. inference (Phase 4)

- SEEN: ordered rules/levels; first notification immediate; per-rule timeout before the next
  level; acknowledgement stops escalation (resolve/reassign too); users and/or schedules as
  targets; repeat up to nine times; default 30-minute timeout; policy roles; one service ↔ one
  policy.
- INFERRED: submitted wait updates the previous level; repeat restarts at level 1; viewer
  read-only; preview in UTC.
- UNKNOWN: repeat semantics when edited mid-escalation; notification order within a multi-target
  level; whether reassignment resets the clock; round-robin internals.

### Known limitations

- Policies are not yet attached to incidents/services; Phase 5 wires the state machine and
  acknowledgement into the plan.
- Level editing is add/remove only (no inline delay edit yet).

## Phase 5 — Incident lifecycle ✅

Study: official lifecycle docs (`reopen-incidents`, `edit-incidents`, `required-fields-on-resolve`,
plus the Phase 2 overview). Evidence: `evidence/phase5/STUDY.md`.

| Item | Status | Notes |
| --- | --- | --- |
| Detail page | ✅ | description, timeline, assignment, details sidebar |
| State machine | ✅ | TRIGGERED→ACKNOWLEDGED→RESOLVED→TRIGGERED; invalid moves rejected |
| Acknowledge | ✅ | sets acknowledgedAt, claims assignment when unassigned |
| Resolve | ✅ | sets resolvedAt, resolution time displayed |
| Reopen | ✅ | restores triggered, clears resolution, increments reopenCount |
| Assignment | ✅ | workspace members only; timeline entry |
| Notes | ✅ | open and resolved incidents, timeline bubbles, 2,000 cap |
| Timeline | ✅ | created/acked/resolved/reopened/assigned/note events |
| RBAC | ✅ | viewers read-only; server-enforced |
| Tests | ✅ | 5 new (40 total) |
| Build + click-through | ✅ | see log |

### Verification log (2026-12-04, final run)

- `npx vitest run` → **40 passed / 10 files**.
- `npm run build` → **passes**, 11 routes.
- `node scripts/verify-ui.mjs` → **34/34 checks**, including acknowledge → resolve → reopen →
  note on a freshly created incident, plus viewer read-only detail.
- Screenshots: `evidence/phase1/verify-incident-detail.png`.

### Evidence vs. inference (Phase 5)

- SEEN: timeline records status changes and actions; notes work on open and resolved incidents
  (limits 2,000 notes / 65,535 chars); reopen retains context, notes and history and notifies;
  required fields on resolve are configurable; assignment/reassignment recorded in timeline.
- INFERRED: our transition table; ack claims ownership; resolution time = resolved − created;
  viewer read-only.
- UNKNOWN: whether every configuration allows resolve-from-triggered (ours does); required-field
  form; note edit/delete UI; snooze/merge; exact event taxonomy.

### Known limitations

- Incidents are not yet attached to escalation policies (policy preview is standalone).
- No merge/snooze/required-fields form; notes cannot be edited or deleted yet.

## Phase 6 — Notifications (local mock) ✅

Study: official notification docs (`content-and-behavior`, `notification-rules`,
`troubleshooting`). Evidence: `evidence/phase6/STUDY.md`.

| Item | Status | Notes |
| --- | --- | --- |
| Channels | ✅ | EMAIL, SMS, SLACK, IN_APP — all mocked |
| Preferences | ✅ | per user/channel enabled + target |
| Mock delivery | ✅ | console log, no network |
| Retry queue | ✅ | 3 attempts, 1/5/15 min backoff, lastError |
| Delivery status | ✅ | PENDING / SENT / FAILED with attempt counts |
| Inbox | ✅ | read state, mark-all-read, retry buttons |
| Delivery log | ✅ | team-scoped, recipient + status |
| Test send | ✅ | dialog; disabled channels rejected |
| Tests | ✅ | 5 new (45 total) |
| Build + click-through | ✅ | see log |

### Verification log (2026-12-04, final run)

- `npx vitest run` → **45 passed / 11 files**.
- `npm run build` → **passes**, 13 routes.
- `node scripts/verify-ui.mjs` → **40/40 checks**, including inbox render, test-send flow,
  preference center and viewer access.
- Screenshots: `evidence/phase1/verify-notifications.png`,
  `verify-preferences.png`.

### Evidence vs. inference (Phase 6)

- SEEN: notifications on assignment; channels push/email/phone/SMS/Slack; per-urgency rules with
  delay minutes (default 0); users manage their own rules; test contact method; bundling and
  generic fallback.
- INFERRED: retry policy (3 attempts, 1/5/15 min) — docs don't specify; statuses; local inbox
  instead of push; target requirement for SMS/Slack.
- UNKNOWN: real retry cadence, delivery-status UI, quiet hours, bundling algorithm, contact
  verification.

### Known limitations

- Notifications are not yet generated by lifecycle events automatically (test-send and seeded
  records only); a small hook could fan out on declare/acknowledge/resolve.
- No push/phone/WhatsApp channels; no verification of contact methods.

## Phase 7 — Public status page ✅

Study: official status-page docs (`status-pages-overview`, `external-status-page`).
Evidence: `evidence/phase7/STUDY.md`.

| Item | Status | Notes |
| --- | --- | --- |
| Public `/status` | ✅ | no auth; outside dashboard guard |
| Services | ✅ | Service model, 5 seeded services |
| Overall state | ✅ | worst of service states |
| Service state | ✅ | operational / degraded / major outage (from open SEV) |
| Uptime 24h/7d/30d | ✅ | incident downtime overlap per service |
| Active incidents | ✅ | public list, service + time |
| Incident history | ✅ | resolved incidents |
| Subscriptions | ✅ | all services or one; local SQLite; dedupe |
| Tests | ✅ | 5 new (50 total) |
| Build + click-through | ✅ | see log |

### Verification log (2026-12-04, final run)

- `npx vitest run` → **50 passed / 12 files**.
- `npm run build` → **passes**, 14 routes.
- `node scripts/verify-ui.mjs` → **46/46 checks**, including anonymous `/status` load,
  service list, uptime display and anonymous subscription.
- Screenshot: `evidence/phase1/verify-status.png`.

### Evidence vs. inference (Phase 7)

- SEEN: external pages are public and brandable; visitors see ongoing incidents/updates and can
  subscribe via email/Slack/webhook; status-page incidents have Detected/Investigating/Resolved
  and impact All Good/Major/Minor; subscribers can be scoped to business services.
- INFERRED: state from technical incidents; uptime from incident windows; public incident list
  from the incident model; subscription stored locally without email.
- UNKNOWN: exact uptime computation, auto-mapping of technical↔status incidents, verification /
  unsubscribe flows, webhook payloads, private pages.

### Known limitations

- No separate status-page incident type or impact selection; no custom branding, Slack/webhook
  subscriptions, subscriber console or emails.

## Phase 8 — Integrations ✅

Study: official developer docs (`webhooks-overview`, `verifying-webhook-signatures`,
`webhook-behavior`). Evidence: `evidence/phase8/STUDY.md`.

| Item | Status | Notes |
| --- | --- | --- |
| Webhook integrations | ✅ | secret + endpoint `/api/integrations/<id>` |
| Signature verification | ✅ | HMAC-SHA256 of raw body, `v1=` support, constant-time |
| Alert parsing | ✅ | title/summary + severity/urgency mapping, validation |
| Alert → incident | ✅ | created in the integration's workspace |
| Email mock | ✅ | subject/body → incident |
| Event log | ✅ | accepted / rejected with reasons, payload, incident link |
| Health | ✅ | healthy / failing / idle |
| RBAC | ✅ | viewers read-only; server-enforced |
| Tests | ✅ | 5 new (55 total) |
| Build + click-through | ✅ | see log |

### Verification log (2026-12-04, final run)

- `npx vitest run` → **55 passed / 13 files**.
- `npm run build` → **passes**.
- `node scripts/verify-ui.mjs` → **51/51 checks**, including:
  - signed HTTP webhook returns **202**, bad signature returns **401**
  - accepted event appears in the log; UI test alert maps to an incident
  - viewer has no "New integration" button
  - anonymous status page, subscriptions and all prior phases still green
- Screenshots: `evidence/phase1/verify-integrations.png`,
  `verify-integration-detail.png`.

### Evidence vs. inference (Phase 8)

- SEEN: webhook subscriptions deliver signed events; `X-PagerDuty-Signature` uses HMAC-SHA256 of
  the raw body, comma-separated `v1=` signatures, constant-time comparison, raw-body requirement;
  retries on timeout/5xx/429 up to 48h; 2xx expected within 5s.
- INFERRED: inbound alert payload schema and severity mapping; alert→incident mapping; health
  model; email parsing mock (official email-integration page was not found).
- UNKNOWN: exact inbound payload contract, email parsing rules, retry backoff schedule, signing
  secret rotation flow, rate limits/IP allowlists.

### Known limitations

- No delivery retries outbound (we are the receiver); no per-integration rate limiting.
- Email parsing is a local mock (subject/body only).
- Signature rotation not implemented; create a new integration to rotate.

## Phase 8b — Service management ✅

Study: official PagerDuty service docs (`services-and-integrations`, `service-directory`,
`service-profile`). Evidence: `evidence/phase8b/STUDY.md`.

| Item | Status | Notes |
| --- | --- | --- |
| Services page | ✅ | `/dashboard/services`, per-workspace list + incident counts |
| New service dialog | ✅ | name, description, workspace |
| Validation | ✅ | 2–80 chars, duplicate names per workspace rejected |
| RBAC | ✅ | viewers read-only; non-members denied |
| Seed mapping | ✅ | incidents linked to services idempotently on reseed |
| Tests | ✅ | 5 new (60 total) |
| Build + click-through | ✅ | 53/53 checks |

### Verification log (final)

- `npx vitest run` → **60 passed / 14 files** (tests now run in an isolated
  `cascade_test` Postgres schema so they never reset dev data).
- `npm run build` → passes.
- `node scripts/verify-ui.mjs` → **53/53 checks**, including services list,
  service creation and all prior phases.
- Fixed during this phase: nested `<a>` hydration error on service cards; seed
  service-incident mapping now re-runs on every seed; test DB isolation.

## Phase 7b — Status page creation (internal + external) ✅

Study: official status-page docs (`internal-status-page`, `external-status-page`).
Evidence: `evidence/phase7b/STUDY.md`.

| Item | Status | Notes |
| --- | --- | --- |
| StatusPage model | ✅ | workspace, name, slug, visibility, published, service selection |
| Creation UI | ✅ | `/dashboard/status-pages` + "New status page" dialog |
| Internal pages | ✅ | workspace-only; health preview in dashboard |
| External pages | ✅ | public at `/status/<slug>` when published |
| Service selection | ✅ | checkbox picker, services restricted to the page's workspace |
| Publish / draft | ✅ | unpublished external pages 404 publicly |
| `/status` index | ✅ | lists published external pages with overall state |
| Subscriptions | ✅ | scoped per page (`pageId`), deduplicated |
| Tests | ✅ | 5 new (65 total) |
| Build + click-through | ✅ | 61/61 checks |

### Verification log (final)

- `npx vitest run` → **65 passed / 15 files**.
- `npm run build` → passes.
- `node scripts/verify-ui.mjs` → **61/61 checks**, including create → select services →
  publish → anonymous access at `/status/<slug>`, page-scoped subscription, viewer denial.
- Screenshots: `evidence/phase1/verify-status-pages.png`,
  `verify-status-page-settings.png`, `verify-status.png`.

### Evidence vs. inference (7b)

- SEEN: internal page is an authenticated business-service health dashboard configured by
  Manager/Admin/Owner, with custom dashboards (name, URL, service selection); external pages have
  a public subdomain, draft→publish, service selection (up to 500), automated posts and subscribers.
- INFERRED: our pages are workspace-scoped and select technical `Service`s (business-service
  modelling deferred); no draft approvals/custom domains/branding.
- UNKNOWN: internal notification mechanics, custom URL rules, business-service ↔ technical-service
  mapping semantics.

---

## Project complete

All eight phases built, tested and committed. Final gate: `npx tsc --noEmit`,
`npx vitest run`, `npm run build`, `node scripts/verify-ui.mjs` — all green.

Commits: `e4e3e14` (P1), `b1866ae` (UI fix), `f5f0fb8` (P2), `3e6b942` (P3), `9fee6b7` (P4),
`1426167` (P5), `98d51f8` (P6), `4134d5f` (P7), `791bf7a` (P8), `78ceae5` (services), 7b pending commit.

## Phase 8 — Not started

Integrations (webhooks, alert parsing, mapping, health).

## Repo

Commits: Phase 1 `e4e3e14`, UI fix `b1866ae`, Phase 2 `f5f0fb8`, Phase 3 `3e6b942`, Phase 4 `9fee6b7`, Phase 5 `1426167`, Phase 6 `98d51f8`, Phase 7 pending commit.
Run gate before every commit: `npx tsc --noEmit && npx vitest run && npm run build` (+ `node scripts/verify-ui.mjs`).
