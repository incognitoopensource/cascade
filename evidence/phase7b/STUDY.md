# Status Pages — Internal vs External (REA study)

Target: official PagerDuty docs, captured with REA 7.0.0 on 2026-12-05.

| Page | URL | Evidence |
| --- | --- | --- |
| Internal Status Page | https://docs.pagerduty.com/incident-management/communicate/internal-status-page | `ev_9948b36d…` |
| External Status Page | https://docs.pagerduty.com/incident-management/communicate/external-status-page | `ev_66612be4…` (phase7) |
| Status Pages Overview | https://docs.pagerduty.com/incident-management/communicate/status-pages-overview | `ev_95c0f87e…` (phase7) |

## SEEN — internal

- Internal Status Page = live, shared dashboard of **business service** health for responders,
  business responders and leaders; sends notifications when business services are impacted.
- Configured by Manager / Global Admin / Account Owner.
- Setup: (1) create **business services** (with supporting services), (2) edit business-service
  settings to choose impact display (all incidents vs. priority at/above a threshold),
  (3) enable **incident priority**. Then the dashboard is operational.
- **Custom dashboards**: multiple views per business unit, each with a name, optional custom URL,
  and a selected set of business services.

## SEEN — external

- Public page with a **unique public subdomain**; creator becomes Page Owner; draft → publish.
- Select up to **500 business services**, optionally grouped, with public-facing names.
- Automated incident posts, post approval (up to 15 approvers), subscribers (email/Slack/webhook).

## Current Cascade status (code check, 2026-12-05)

| Capability | Status |
| --- | --- |
| Public external status view | ⚠️ Exists as a **single hardcoded `/status`** listing *all* services; no page entity |
| External page creation (name, subdomain, service selection, draft/publish) | ❌ Missing |
| Internal status dashboard (authenticated) | ❌ Missing |
| Custom dashboards / per-page service selection | ❌ Missing |
| Business services (vs. our technical `Service`) | ❌ Missing |
| Per-page subscriptions | ⚠️ Subscriptions are global per service/all, not scoped to a page |
| StatusPage data model | ❌ Missing (only `StatusSubscription` exists) |

## UNKNOWN

- Internal page's notification mechanics (who is notified, channels).
- Whether internal and external pages can share service selections.
- Custom URL rules and subdomain validation.

## Gap summary

To support creation of both page types we need a `StatusPage` model (owner, team/workspace,
name, slug, visibility INTERNAL/EXTERNAL, published, service selection), creation/config UI,
`/dashboard/status` (internal) and `/status/[slug]` (external), and per-page subscriptions.
Business-service modelling would be a further step (our `Service` is closer to a technical service).
