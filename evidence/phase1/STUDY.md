# Phase 1 REA Study — Auth, Users & Teams

Target: `https://www.pagerduty.com/` (public surface only)
Tool: REA 7.0.0 CLI — `capture-browser-scenario` (Chromium 159, headless, 1280×720)
Captured: 2026-12-04, three pages. Raw evidence in this directory:
`homepage.result.json`, `signup.result.json`, `login.result.json` (+ `.evidence.json` bundles),
screenshots, scenarios, and `study-summary.json`.

Evidence IDs:

| Page | Evidence ID |
| --- | --- |
| Homepage | `ev_42a2226b...b16df554ac` (`homepage.result.json`) |
| Signup | `ev_154db384...6599b990d` (`signup.result.json`) |
| Sign-in | `ev_00dd00db...d4773c5` (`login.result.json`) |

## SEEN (observed in REA evidence)

| # | Finding | Citation |
| --- | --- | --- |
| S1 | Homepage has a "Log In" link pointing to `https://app.pagerduty.com/`. | homepage evidence, link scan: `Log In -> https://app.pagerduty.com/` |
| S2 | `app.pagerduty.com` redirects to an identity host: final URL `https://identity.pagerduty.com/global/authn/authentication/PagerDutyGlobalLogin/enter_email`, origin `https://identity.pagerduty.com`, title "PagerDuty Sign In". | login evidence, step `scenario_start` `after_url` |
| S3 | Sign-in screen shows: heading "Sign in to your account" (level 2), one `Email` textbox, one `Next` button, and "Don't have a PagerDuty account? Sign up" link. | login evidence, `accessibility` tree |
| S4 | Sign-in layout: centered white card on light gray page, wordmark centered above card, full-width blue primary button. | `login-screenshot.png` |
| S5 | Signup page shows a 4-step progress bar, heading "Get started in minutes", subtitle "No credit card required.", Work Email field (placeholder "Enter your work email"), a required terms checkbox, an optional marketing checkbox, a "Continue" button, and "Already have an account? Log in". | signup evidence, `accessibility` tree + screenshot |
| S6 | Signup page DOM also contains fields named `first_name`, `last_name`, `company`, `password`, `subdomain` (placeholder "e.g. company-name"), `service-region` radios, `agree_tos`, `agree_marketing` — i.e. the wizard collects identity, company, password and workspace subdomain in later steps. | signup evidence, DOM input scan (`study-summary.json` → `signup.inputs`) |
| S7 | Signup surfaces a third-party CAPTCHA widget (`cf-turnstile-response`) and Salesforce/Demandbase hidden fields. | signup evidence, DOM input scan |
| S8 | Visual identity: signup uses a dark-green gradient hero, white rounded card, green progress dots; sign-in uses a flat light-gray background and a bright blue button. | `signup-screenshot.png`, `login-screenshot.png` |
| S9 | Signup renders the primary CTA as "Continue"; sign-in renders "Next". | a11y trees |
| S10 | The public signup form is wizard-gated: only step-1 controls are exposed before submit; later-step inputs exist in DOM but not in the visible a11y tree. | signup a11y vs DOM comparison |

## INFERRED (reasoned, not directly observed)

| # | Inference | Basis |
| --- | --- | --- |
| I1 | Sign-in is email-first: submit email → second step offers password and/or SSO. | S3/S4 (single email field + button labeled "Next", not "Sign in"); second step never submitted, so not observed |
| I2 | A workspace is keyed by a unique subdomain chosen at signup. | S6 `subdomain` field + placeholder "e.g. company-name" |
| I3 | Password rules/validation messages are unknown; a breach-check may exist (common for identity providers). | no submission performed |
| I4 | Team roles exist under an authenticated console (admin vs. member at minimum). | not observable publicly; industry convention |
| I5 | Password reset and invitation flows exist behind the identity host. | not linked from the public capture |

## UNKNOWN (no evidence found — do not pretend otherwise)

- Post-email sign-in step (password vs. SSO chooser), its copy, error states, lockout rules.
- Any authenticated team/user management UI, role names, invitation screens.
- Session cookie attributes, CSRF strategy, MFA enrolment screens.
- Validation copy and error rendering on both public forms.
- Password reset entry point and flow.
- Rate limiting, audit log, SSO/SAML configuration surfaces.

## Design decisions for Cascade (original, not copies)

Derived from the *pattern* (S1–S10/I1, I2), with new brand, copy, color and layout:

- Email-first sign-in: step 1 email → step 2 password (labelled "Continue", not copied copy).
- Signup wizard with 4 numbered steps and a progress bar: Account → Workspace → Profile → Review.
  No CAPTCHA, no marketing tracking, no hidden vendor fields — all local.
- Workspace = team with a unique slug (from I2), rendered as `cascade.app/<slug>` style label in UI.
- Roles in Cascade: `ADMIN`, `MEMBER`, `RESPONDER`, `VIEWER` (our Phase 1 spec; I4 is only an inference).
- Visual language is deliberately different: indigo/amber on midnight, not green/blue; system font stack for offline builds.
- No partner/vendor scripts; everything runs locally in SQLite.
