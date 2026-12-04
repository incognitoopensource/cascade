# Cascade

**Calm command for messy incidents.** A PagerDuty-style incident management demo that runs
entirely on your machine — no cloud accounts, no API keys, no external services.

> **All 8 phases complete.** Auth/users/teams, incident feed, on-call schedules, escalation
> policies, incident lifecycle, local notifications, a public status page and inbound integrations —
> all local, all in SQLite.

## Why it is safe to run

- Next.js App Router + Tailwind CSS, SQLite via Prisma (`prisma/dev.db`)
- Sessions are opaque random tokens hashed into SQLite; passwords use scrypt
- Invites and password resets are **local links** — nothing is emailed
- No Clerk, Resend, Twilio, Slack, AWS, Vercel or API keys anywhere
- Works offline after `npm install`

## Quick start

```bash
npm install
cp .env.example .env
npx prisma migrate dev   # applies the committed migration
npm run db:seed          # sample users + workspaces
npm run dev
```

Open http://localhost:3000 and sign in:

| Email | Password | Role in seeded workspaces |
| --- | --- | --- |
| `ada@cascade.dev` | `demo1234` | Admin of Platform, Viewer in Payments |
| `miguel@cascade.dev` | `demo1234` | Responder in Platform |
| `priya@cascade.dev` | `demo1234` | Viewer in Platform |
| `jonas@cascade.dev` | `demo1234` | Admin of Payments |
| `lena@cascade.dev` | `demo1234` | Member in Payments |
| `sam@cascade.dev` | `demo1234` | Not in a team yet — accept the demo invite |

Demo invite link: http://localhost:3000/invites/demo-invite-sam (sign in as Sam first).

## What works (all phases)

- Sign up (3-step wizard: account → workspace → review), sign in (email-first, two steps), sign out
- Local password reset: generates a one-hour link that is shown in the UI
- Workspaces: create, browse, unique slugs (`/dashboard/teams/<slug>`)
- Membership + roles: `ADMIN`, `MEMBER`, `RESPONDER`, `VIEWER`
- Invitations: admin creates a local invite link; invited account accepts; wrong account is refused
- Server-enforced RBAC: only admins invite / change roles / remove members; last admin protected
- Session protection: middleware guards `/dashboard/*`, opaque HttpOnly cookies
- Ownership checks: every team read goes through your membership

### Incident feed (Phase 2)

- Team-scoped incident list with status counts, defaulting to **Triggered + Acknowledged**
- Status chips (Open / Triggered / Acknowledged / Resolved / All), severity filter, workspace filter
- Case-insensitive search over title and description
- **New incident** dialog: title, description, workspace, severity (SEV-1…SEV-5), urgency (High/Low)
- Per-team incident numbering (`#1`, `#2`, …), initial status always Triggered
- Viewer role is read-only: no declare button and the server rejects creation
- 11 seeded incidents across both workspaces

### On-call schedules (Phase 3)

- Daily, weekly or custom rotations per workspace, with a handoff time and IANA time zone
- Ordered rotation (top to bottom), add/remove members from the workspace
- **Who is on call now** computed live, with the shift window in the schedule zone
- 4-week calendar of coverage, override days marked
- Overrides: pick the covering user plus start/end date-time in the schedule zone; delete anytime
- Viewer role is read-only (no create/edit/override controls; server enforces)
- Two seeded schedules (Asia/Kolkata and America/Los_Angeles) with overrides

### Escalation policies (Phase 4)

- Ordered levels, each notifying a schedule or a user
- Per-level wait before the next level is paged (first level always immediate)
- Repeat count 0–9 with total-attempt accounting
- Escalation preview timeline with absolute offsets and attempt numbers
- Acknowledgement stops escalation (encoded in the plan function; Phase 5 wires it to incidents)
- Viewer role is read-only; server enforces every edit
- Two seeded policies (one non-repeating, one repeating once)

### Incident lifecycle (Phase 5)

- Detail page per incident (`/dashboard/incidents/<id>`) with description, timeline and assignment
- State machine: Triggered → Acknowledged → Resolved → Reopened (invalid moves rejected server-side)
- Acknowledge claims ownership (assigns the responder when unassigned); Resolve records `resolvedAt`
- Reopen restores Triggered, clears resolution, counts reopens
- Assign to any workspace member; activity recorded in the timeline
- Notes on open and resolved incidents; per-incident note count
- Resolution time shown ("Resolved in 1h 12m"); Viewer role read-only

### Notifications — local mock (Phase 6)

- Channels: Email, SMS, Slack, and an in-app inbox — **nothing is sent externally**
- Mock provider writes to SQLite and logs `[cascade:mock] …` to the server console
- Per-user, per-channel preferences with targets (phone for SMS, handle for Slack)
- Retry queue: 3 attempts with 1/5/15-minute backoff, last error and attempt counters
- Inbox with read state, mark-all-read, retry buttons and a team delivery log
- Test-send dialog; disabled channels skip creation

### Public status page (Phase 7)

- **`/status` needs no auth** — open it in a private window
- Overall state banner (Operational / Degraded / Major outage) from open incidents
- Service list per workspace with state badges and **24h / 7d / 30d uptime %**
- Active incidents + resolved incident history
- Local subscriptions (all services or one service), deduplicated, stored in SQLite
- No branding customisation, Slack/webhook subscriptions or emails (local demo)

### Integrations (Phase 8)

- Webhook integrations get a **secret** and a signed endpoint: `POST /api/integrations/<id>`
- HMAC-SHA256 **raw-body signature verification** (`X-Cascade-Signature: v1=<hex>`), constant-time,
  multi-signature support
- JSON alert parsing with severity mapping (critical/error/warning/info → SEV-1…SEV-5)
- Accepted alerts become incidents in the integration's workspace; rejected ones are logged
- Email integration mock: paste a subject/body and it is parsed into an incident
- Event log with accepted/rejected reasons, integration health (healthy/failing/idle), test-send
  forms, copyable endpoint + secret and a curl example

## Roles

| Capability | Admin | Member | Responder | Viewer |
| --- | --- | --- | --- | --- |
| View workspace | ✅ | ✅ | ✅ | ✅ |
| Invite members | ✅ | — | — | — |
| Change roles / remove members | ✅ | — | — | — |
| Create/edit incidents (Phase 2) | ✅ | ✅ | ✅ | — |
| Acknowledge/resolve (Phase 5) | ✅ | ✅ | ✅ | — |

## Scripts

```bash
npm run dev        # http://localhost:3000
npm run build      # prisma generate + next build
npm test           # vitest (SQLite test DB, isolated)
npm run db:push    # push schema without migrations
npm run db:seed    # sample data
npm run db:reset   # wipe + reseed
```

## Tests

`npm test` runs Vitest against `prisma/test.db` (never your dev data):

- `tests/auth.test.ts` — signup + signin + duplicate/weak password rejection
- `tests/teams.test.ts` — team creation, slug de-duplication, per-user listing
- `tests/invites.test.ts` — invite → accept, wrong account, duplicates, existing members
- `tests/rbac.test.ts` — non-admin denial, last-admin guard, member removal, non-member access
- `tests/validation.test.ts` — invalid email/role/name + full password reset flow
- `tests/incidents.test.ts` — listing scope, severity/status filters, search, creation numbering, viewer denial
- `tests/oncall.test.ts` — schedule creation + zone conversion, rotation math/wrap, time-zone handling, override precedence, invalid input
- `tests/escalation.test.ts` — policy/level ordering, next target after delay, max attempts, acknowledgement stop, invalid config
- `tests/lifecycle.test.ts` — acknowledge, resolve + resolution time, reopen, assign, invalid transitions
- `tests/notifications.test.ts` — creation/delivery, retry backoff + failure, status/inbox/read, preferences, mock send
- `tests/status.test.ts` — uptime math, state derivation, per-service timeline, subscriptions, session-free data
- `tests/integrations.test.ts` — signed webhook + incident mapping, bad signatures, parsing, health, invalid payload/viewer denial
- `tests/http.test.ts` — Supertest: signup over HTTP sets an HttpOnly cookie

Click-through verification: `npm run verify:ui` (drives the real UI with the Chromium bundled by REA).

## Screenshots

| Admin dashboard | Incident feed |
| --- | --- |
| ![Admin dashboard](evidence/phase1/verify-dashboard.png) | ![Incident feed](evidence/phase1/verify-incidents.png) |

| On-call schedules | Schedule detail |
| --- | --- |
| ![On-call](evidence/phase1/verify-oncall.png) | ![Schedule](evidence/phase1/verify-schedule.png) |

| Integrations | Webhook detail |
| --- | --- |
| ![Integrations](evidence/phase1/verify-integrations.png) | ![Webhook](evidence/phase1/verify-integration-detail.png) |

| Public status page |
| --- |
| ![Status page](evidence/phase1/verify-status.png) |

| Notifications | Preferences |
| --- | --- |
| ![Notifications](evidence/phase1/verify-notifications.png) | ![Preferences](evidence/phase1/verify-preferences.png) |

| Incident detail | Escalation policies |
| --- | --- |
| ![Incident detail](evidence/phase1/verify-incident-detail.png) | ![Escalations](evidence/phase1/verify-escalations.png) |

| Viewer workspace (read-only) |
| --- |
| ![Viewer view](evidence/phase1/verify-team-viewer.png) |

## Evidence

- `evidence/phase1/` — REA captures of the public PagerDuty auth pages, `STUDY.md`.
- `evidence/phase8/` — REA captures of webhook docs (overview, signatures, behavior), `STUDY.md`.
- `evidence/phase7/` — REA captures of status-page docs (overview, external page), `STUDY.md`.
- `evidence/phase6/` — REA captures of notification docs (content/behavior, rules, troubleshooting), `STUDY.md`.
- `evidence/phase5/` — REA captures of reopen/edit/required-fields docs, `STUDY.md`.
- `evidence/phase4/` — REA captures of the official escalation-policy docs, `STUDY.md`.
- `evidence/phase3/` — REA captures of the official schedule docs (basics, examples,
  shift-based, my on-call shifts, edit schedules), `STUDY.md`.
- `evidence/phase2/` — REA captures of the official PagerDuty **documentation** pages
  (incidents overview, navigate page, priority, create incident), each with its own `STUDY.md`.
  The authenticated console was not accessible, so behaviour is sourced from docs and labelled
  SEEN / INFERRED / UNKNOWN — never treated as observed UI.

## Not affiliated

Cascade is an original, independent demo. It is not affiliated with PagerDuty or any other
commercial incident platform, and no target assets, copy, or code were copied.
