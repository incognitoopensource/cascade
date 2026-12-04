# Phase 7 REA Study — Public Status Page

Target: official PagerDuty documentation (authenticated console not accessible).
Captured with REA 7.0.0 on 2026-12-04.

| Page | URL | Evidence ID |
| --- | --- | --- |
| Status Pages Overview | https://docs.pagerduty.com/incident-management/communicate/status-pages-overview | `ev_95c0f87e…` |
| External Status Page | https://docs.pagerduty.com/incident-management/communicate/external-status-page | `ev_66612be4…` |

## SEEN (stated in official docs)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | External Status Pages give **public audiences** a unified, real-time source of truth about infrastructure health; customizable to brand; define views/sets of business services. | Overview / External page |
| S2 | Visitors see **ongoing incidents and status updates**, and can **subscribe** via **email, Slack or webhook**. | Overview |
| S3 | Internal, External and Private status pages are distinct products; External is public. | Overview |
| S4 | Status page incidents are **separate from technical incidents** and exist to publish updates to the external audience. | External page, "Status Page Incidents" |
| S5 | Status page incident statuses: **Detected** (identified, investigating), **Investigating** (efforts underway), **Resolved**; automated incidents map Triggered→Detected, Acknowledged→Investigating, Resolved→Resolved. | External page |
| S6 | Impact levels: **All Good, Major, Minor**; impacted **business services** are selected; title + message + optional start time. | External page |
| S7 | Subscriptions: status page **or specific business services**; subscribed users get notifications for matching incidents/updates. | External page, "Subscribe to Status Updates" |
| S8 | Posts: 5,000 chars, 500 ongoing posts, 1,000 posts/month; subscribers limited per plan. | External page |
| S9 | Subscriber console shows **Page Subscribers** and **Total Account Subscribers**. | External page |

## INFERRED (our design decisions)

- I1 We derive service health from open technical incidents: SEV-1/2 → **major outage**, other open → **degraded**, none → **operational**. The target uses explicit status-page incident impact; ours is a simplification.
- I2 Uptime % = 1 − (overlap of unresolved/resolved incident windows with 24h/7d/30d)/(window). Target uses status-page incident windows; ours derives from incidents (INFERRED).
- I3 We show public incidents from the existing incident model (instead of separate status-page incidents) and hide internal notes.
- I4 Subscriptions are stored locally in SQLite with an email + optional service; no notification is sent (local demo).
- I5 No branding customisation, Slack/webhook subscriptions, or subscriber console in this phase.

## UNKNOWN (no evidence)

- How the target computes uptime precisely (status-page incident windows vs. monitoring).
- Whether public incidents always map from technical incidents automatically.
- Subscriber verification and unsubscribe flows.
- Webhook payload shapes and Slack subscription mechanics.
- Private/audience-specific page mechanics.

## What Phase 7 builds

Public `/status` page (no auth): overall state banner, service list with operational/degraded/major
state, uptime for 24h/7d/30d, public incident timeline, and local email subscriptions (all services
or one service). Tests cover uptime math, state derivation, timeline filtering, subscription
creation/dedupe and public-page data.
