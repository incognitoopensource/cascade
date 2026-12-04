# BUILD PROGRESS — Cascade

Updated: 2026-12-04

## Phase 1 — Auth, Users & Teams ✅ (built, verified locally)

Study target: `https://www.pagerduty.com/` (public surface). Evidence in
`evidence/phase1/` (`STUDY.md`, three REA captures, screenshots, scenarios).

| Item | Status | Notes |
| --- | --- | --- |
| Local sign up (wizard) | ✅ | name/email/password → workspace name → review |
| Local sign in | ✅ | email-first two-step, matches observed pattern (INFERRED step 2) |
| Sign out | ✅ | revokes session row + clears cookie |
| Password reset | ✅ | local one-hour link, single use, invalidates sessions |
| Team creation | ✅ | creator becomes ADMIN, unique slug |
| Team membership | ✅ | list, roles, remove |
| Invites | ✅ | local link, email-bound, expiry, duplicate guard |
| Roles / RBAC | ✅ | ADMIN/MEMBER/RESPONDER/VIEWER, server-side checks |
| Session cookies | ✅ | HttpOnly, SameSite=Lax, 7 days |
| Middleware/proxy guard | ✅ | `/dashboard/*` requires session |
| Seed data | ✅ | 6 users, 2 teams, 1 pending invite |
| Tests | ✅ | 20 tests / 6 files passing |
| Build | ✅ | Next 16 production build passes |
| Click-through | ✅ | 12/12 checks via `npm run verify:ui` |

### Verification log (2026-12-04)

- `npx vitest run` → **20 passed (6 files)** — auth, teams, invites, RBAC, validation, HTTP.
- `npm run build` → compiled, type-checked, 8 routes generated.
- `npx prisma migrate deploy` against an empty DB → migration applied.
- `node scripts/verify-ui.mjs` → 12/12:
  - wrong password rejected, stays on /login, shows error
  - admin signs in → `/dashboard`, greeting, Platform team, members, invite form
  - invite creates a local link; sign-out returns to /login
  - viewer signs in → sees read-only notice, **no** invite form, **no** role selects
  - anonymous `/dashboard` redirects to `/login`
- Screenshots: `evidence/phase1/verify-dashboard.png`, `verify-team-admin.png`,
  `verify-team-viewer.png`.

### Tooling note (honest limitation)

The REA `capture-browser-scenario` click sequence was flaky against the Next dev server:
clicks issued before full hydration triggered a native GET submit. The *same* Chromium
(159, bundled with REA) driven directly by playwright-core passes every interaction, so
the app is verified; the REA scenario files are retained for reproducibility and the
target-app study. This is a harness timing issue, not an app defect.

### Evidence-driven decisions

- Email-first sign-in (SEEN S3/S4, INFERRED I1) — ours is a 2-step form, original copy.
- Workspace slug chosen at signup (SEEN S6, INFERRED I2).
- 3-step wizard with progress bar (SEEN S5/S6) — ours is 3 steps, no CAPTCHA/tracking.
- Branding deliberately independent: indigo/amber "Cascade", not green/blue.

### Known UNKNOWNs (not claimed as parity)

- Post-email auth step on target (password vs SSO) — never submitted.
- Authenticated target team-management UI — behind login, not observed.
- Target validation copy, MFA, SSO config — not observed.
- Contrast with our own interpretation: invitations, roles, resets are our own design.

## Phase 2 — Incident feed (NOT STARTED — awaiting approval)

REA study target still needed from user (incident list / dashboard target or
target app URL). Do not start until approved.

## Phase 3–8 — Not started

See original brief. Next gate: user approval after Phase 1 verification.
