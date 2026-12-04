# Cascade

**Calm command for messy incidents.** A PagerDuty-style incident management demo that runs
entirely on your machine — no cloud accounts, no API keys, no external services.

> Phase 1: local auth, users & teams. Incident feed, on-call, escalations, notifications,
> status page and integrations arrive in later phases (see `BUILD_PROGRESS.md`).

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

## What works (Phase 1)

- Sign up (3-step wizard: account → workspace → review), sign in (email-first, two steps), sign out
- Local password reset: generates a one-hour link that is shown in the UI
- Workspaces: create, browse, unique slugs (`/dashboard/teams/<slug>`)
- Membership + roles: `ADMIN`, `MEMBER`, `RESPONDER`, `VIEWER`
- Invitations: admin creates a local invite link; invited account accepts; wrong account is refused
- Server-enforced RBAC: only admins invite / change roles / remove members; last admin protected
- Session protection: middleware guards `/dashboard/*`, opaque HttpOnly cookies
- Ownership checks: every team read goes through your membership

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
- `tests/http.test.ts` — Supertest: signup over HTTP sets an HttpOnly cookie

Click-through verification: `npm run verify:ui` (drives the real UI with the Chromium bundled by REA).

## Screenshots

| Admin dashboard | Viewer workspace |
| --- | --- |
| ![Admin dashboard](evidence/phase1/verify-dashboard.png) | ![Viewer view](evidence/phase1/verify-team-viewer.png) |

## Evidence

Phase 1 study lives in `evidence/phase1/` — REA captures of the public PagerDuty auth pages,
`STUDY.md` with SEEN / INFERRED / UNKNOWN findings, and the scenario files used.

## Not affiliated

Cascade is an original, independent demo. It is not affiliated with PagerDuty or any other
commercial incident platform, and no target assets, copy, or code were copied.
