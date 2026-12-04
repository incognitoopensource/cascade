# Phase 6 REA Study — Notifications (local mock)

Target: official PagerDuty documentation (authenticated console not accessible).
Captured with REA 7.0.0 on 2026-12-04.

| Page | URL | Evidence ID |
| --- | --- | --- |
| Notification Content and Behavior | https://docs.pagerduty.com/incident-management/notifications/notification-content-and-behavior | `ev_d4cec2ba…` |
| Notification Troubleshooting | https://docs.pagerduty.com/incident-management/notifications/notification-troubleshooting | `ev_57bb10bc…` |
| Notification Rules | https://docs.pagerduty.com/account-admin/user-profile/notification-rules | `ev_4a262bce…` |

## SEEN (stated in official docs)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | Notifications go to on-call users when an incident is **assigned** (trigger or escalation). | Content and Behavior |
| S2 | Channels: **push, email, phone call, SMS, Slack** (and WhatsApp). | Content and Behavior / Notification Rules |
| S3 | Notification **rules** decide how you are notified when assigned: frequency and methods, with separate rule sets for **high- and low-urgency** incidents, plus "incident changes", responder invites and shift changes. | Notification Rules |
| S4 | A rule has a **delay in minutes** before sending; default is **0 minutes**. | Notification Rules |
| S5 | Users can create/edit/delete **their own** rules; admins can manage others'. | Notification Rules |
| S6 | PagerDuty recommends **multiple channels**; push is most reliable. | Notification Rules |
| S7 | **Test notifications** exist ("Test a Contact Method"). | Content and Behavior |
| S8 | Notifications are **bundled** when several incidents are assigned; a **generic message** is sent if full content can't be generated. | Content and Behavior |

## INFERRED (our design decisions)

- I1 Retry/backoff: docs don't specify a retry policy, so our local mock uses 3 attempts with
  1/5/15-minute backoff and records `lastError`. Marked INFERRED, not claimed as target behaviour.
- I2 Delivery status (`PENDING`, `SENT`, `FAILED`) and a delivery log are our local model.
- I3 Channels modelled: EMAIL, SMS, SLACK, IN_APP. Push/phone/WhatsApp omitted; IN_APP is our
  local inbox instead.
- I4 A channel only delivers when enabled and its target exists (phone for SMS, handle for Slack);
  otherwise the attempt fails and enters the retry queue.
- I5 No real email/SMS/Slack is sent: the mock writes to SQLite and `console.log`.
- I6 Viewer role can read their inbox/preferences; sending test notifications is allowed for any
  signed-in user (to themselves).

## UNKNOWN (no evidence)

- The target's actual retry cadence, max attempts, and backoff.
- Delivery-status UI and failure taxonomy.
- Quiet hours, bundling algorithm, rate limits.
- Contact-method verification flow (SMS verification, email confirmation).

## What Phase 6 builds

Mock notification pipeline: preferences per user/channel with targets, create-and-attempt flow,
retry queue with backoff and max attempts, simulated send via `console.log`, per-user inbox with
read state, team delivery log, test-send, and retry buttons. Tests cover creation, retry on
failure, delivery status, preferences, and mock send.
