# Phase 8 REA Study — Integrations (webhooks & alerts)

Target: official PagerDuty developer documentation (authenticated console not accessible).
Captured with REA 7.0.0 on 2026-12-04.

| Page | URL | Evidence ID |
| --- | --- | --- |
| Webhooks Overview | https://docs.pagerduty.com/developer/webhooks-overview | `ev_88972956…` |
| Verifying Webhook Signatures | https://docs.pagerduty.com/developer/verifying-webhook-signatures | `ev_2deb6632…` |
| Webhook Behavior | https://docs.pagerduty.com/developer/webhook-behavior | `ev_6879510c…` |

## SEEN (stated in official docs)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | Webhook subscriptions deliver incidents/events to a destination URL; a unique **secret** is generated when the subscription is created. | Webhooks Overview / Verifying Signatures |
| S2 | Deliveries carry an **`X-PagerDuty-Signature`** header with one or more `v1=<hex>` signatures (comma-separated for secret rotation). | Verifying Signatures |
| S3 | Signature = **HMAC-SHA256 of the raw request body** using the shared secret; compare in **constant time**; verify against the **unaltered raw body**. | Verifying Signatures |
| S4 | Consumers are strongly recommended to verify signatures before processing. | Verifying Signatures |
| S5 | Retry behavior: retry on timeout/no response, **5XX**, **429**; retried periodically for up to **48 hours**, then dropped; a 2xx is expected within **5 seconds** for generic webhooks. | Webhook Behavior |
| S6 | Webhooks describe incident events (trigger/acknowledge/resolve etc.) and can be filtered/queued per subscription. | Webhooks Overview / Behavior |

## INFERRED (our design decisions)

- I1 We accept JSON alert payloads with `title`/`summary`, optional `description`/`details`, a
  severity token (`critical`/`error`/`warning`/`info` or `SEV-x`), and optional urgency.
- I2 Severity mapping: critical/error → SEV-1/SEV-2, warning → SEV-3, info → SEV-5; urgency
  defaults to high for SEV-1/2 and low otherwise. Target's inbound-integration payload schema is
  not documented on the captured pages.
- I3 An accepted alert maps to a new incident in the integration's workspace, created by the
  integration owner.
- I4 Rejected deliveries are stored with a reason; integration health is `healthy` after a recent
  accepted event, `failing` after a rejected/failed event, `idle` otherwise.
- I5 Email alert parsing (subject + body → incident) is a local mock; the official email
  integration page was not found on the captured docs, so this is not claimed as target parity.
- I6 Signature header name `X-Cascade-Signature` (also accepts `X-PagerDuty-Signature`); tests use
  the same v1 HMAC scheme.

## UNKNOWN (no evidence)

- The inbound generic-webhook payload schema and alert-to-incident field mapping.
- Email integration parsing rules, attachments, and reply handling.
- Rate limits, IP allowlists, and exact retry backoff schedule (only 48h window documented).
- Signature rotation workflow details.

## What Phase 8 builds

Integrations page with webhook and email integrations: generated secrets, a public signed POST
endpoint, raw-body HMAC verification, alert payload parsing and severity mapping, alert → incident
mapping, email-alert simulation, event log with rejected/failed reasons, health status, test-send
forms and copyable endpoint/secret. Tests cover receive+signature, parsing, incident mapping,
health and invalid payloads.
