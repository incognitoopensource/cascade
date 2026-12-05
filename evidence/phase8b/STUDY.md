# Phase 8b REA Study — Service Creation

Target: official PagerDuty documentation (authenticated console not accessible).
Captured with REA 7.0.0 on 2026-12-04.

| Page | URL | Evidence ID |
| --- | --- | --- |
| Services and Integrations | https://docs.pagerduty.com/incident-management/services/services-and-integrations | `ev_0cef593a…` |
| Service Directory | https://docs.pagerduty.com/incident-management/services/service-directory | `ev_99f08d0e…` |
| Service Profile | https://docs.pagerduty.com/incident-management/services/service-profile | `ev_6434635e…` |

## SEEN (stated in official docs)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | Path to create a service: **Services → Service Directory → "New Service"**. | Services and Integrations, "Create a Service" |
| S2 | Form fields: **Name** ("based on the function that the service provides") and **Description** ("based on the function that the service provides"). | Services and Integrations |
| S3 | After name/description: choose **Generate a new escalation policy** or **Select an existing escalation policy**. | Services and Integrations |
| S4 | Then **AIOps / alert grouping settings** (Intelligent, Content-Based, Unified, Time-Based, Turn Off). | Services and Integrations |
| S5 | Then **Integrations**: select integrations to send alerts, or **"Create service without an integration"** at the bottom. | Services and Integrations |
| S6 | Final action: **Create Service**. | Services and Integrations |
| S7 | Roles that can create/edit/delete services: User, Admin, Manager base roles and team roles, Global Admin, Account Owner; Manager team roles limited to their team's services. | Services and Integrations |
| S8 | Post-creation customization: urgency, acknowledgement timeouts, auto-resolution, incident workflows. | Services and Integrations |
| S9 | Vendor-specific services can be created via API. | Services and Integrations |

## INFERRED (our design decisions)

- I1 Our service creation form covers **Name + Description + Workspace** (matching S2 + our workspace model). Escalation-policy and integration steps are deferred — we have escalation policies and integrations but not yet linked to services.
- I2 AIOps grouping not applicable (we don't have it).
- I3 RBAC: non-viewer team members can create services in their workspace; viewers read-only (our RBAC is stricter than S7's "User can create", but consistent with our pattern).
- I4 Service page would later hold urgency/ack-timeout/auto-resolution (S8) — not in this phase.

## UNKNOWN (no evidence)

- Exact validation rules (name length, duplicates per team).
- Whether a service must belong to exactly one team or can be shared.
- Default urgency/timeout values assigned at creation.

## What Phase 8b builds

- **New service** dialog: name, description, workspace — created by non-viewers
- **Services management page** at `/dashboard/services`: list team services with incident counts, create, open service
- Side nav entry "Services"
- Tests: creation, viewer denial, invalid names, dedupe per workspace, service shown on status page
- Updated progress docs
