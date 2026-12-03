---
id: US-003
screen: SCR-002-003
title: Sign in or register from the login screen
status: draft_review_required
implementation_readiness: blocked
confidence: high
capabilities: [CAP-001, CAP-002, CAP-011]
business_rules: [BR-001, BR-003, BR-005, BR-006]
scenarios: [SC-001, SC-002, SC-003, SC-005, SC-006, SC-023]
ambiguities: [AMB-F-001, AMB-F-002, AMB-F-009, AMB-F-012]
source_snapshot: 0d69454989c02add44fcf4dac6afab3a816ea2b6927f9ac87951fb7254de5917
created_on: '2026-09-25'
---

# US-003 - Sign In or Register from the Login Screen

## User Story

**As a** visitor, **I want to** sign in with my credentials or open the registration form, **so that** I can access the application using an account.

Screen: **Common.Login**. Route: `Login`. Confirmed capabilities: `CAP-001`, `CAP-002`. Password recovery `CAP-011` is an unconfirmed candidate, not a delivered flow.

This is a source-derived functional draft. The story includes the registration popup because it is part of this screen; the separate SignUp page has its own story and different observed validation.

## Preconditions and Fields

No screen-specific navigation inputs are declared. Authentication is delegated to an identity boundary whose deployment configuration is unknown.

| Area | Field | Observed UI contract |
|---|---|---|
| Sign-in | Username | Required text; maximum 250 characters |
| Sign-in | Password | Required masked input; maximum 50 characters |
| Sign-in | Remember me | Boolean checkbox passed to the authentication operation; retention duration is unknown |
| Registration popup | Name | Required text; maximum 256 characters; bound to the name attribute |
| Registration popup | Username | Required text; maximum 250 characters |
| Registration popup | Email | Required email-type input; maximum 250 characters |
| Registration popup | Mobile | Optional phone-type input; maximum 20 characters; the handler further checks length |
| Registration popup | Password | Masked input; maximum 256 characters; UI shows a required marker but the widget declares `mandatory: false` |
| Registration popup | Confirm Password | Masked input; maximum 50 characters; UI shows a required marker but the widget declares `mandatory: false` |

These are observed UI limits. Inconsistent required markers, password lengths and server enforcement need a unified target contract.

## Functional Requirements

| ID | Requirement | Evidence |
|---|---|---|
| FR-01 | Submit username, password and the remember-login choice through the sign-in operation when the sign-in form is valid. | `CAP-002`, sign-in handler |
| FR-02 | After successful authentication, return to the remembered location if present, otherwise to the application root. | `BR-006`, `SC-005` |
| FR-03 | On a handled non-system sign-in error, clear the executing state and display the returned error message. | `BR-006`, `SC-006` |
| FR-04 | Open the embedded registration popup from SignUp and allow closing it with its local close control. | Popup open/close handlers |
| FR-05 | Validate registration fields before submission: phone length is zero or ten, password confirmation matches, and the four validation-helper results invalidate their corresponding fields when unsuccessful. | `BR-003`, `SC-002`, `SC-003` |
| FR-06 | When the registration form is valid and registration succeeds, continue to the OTP confirmation screen. | `CAP-001`, `SC-001`; activation mechanism remains disputed |
| FR-07 | Retain the documented password-visibility affordances, subject to verifying the delegated helper's exact field targeting. | UI control wiring and show-password handler |
| FR-08 | Track the visible Forgot password? entry as unresolved functionality; do not represent a recovery email or reset flow as implemented. | `CAP-011`, `SC-023` |

## Acceptance Criteria

All criteria are candidates for review. Validation details below describe this registration path only.

| ID | Given | When | Then |
|---|---|---|---|
| AC-01 | The sign-in form is valid | Login is selected | Credentials and the checkbox value are submitted to authentication. |
| AC-02 | Authentication succeeds and a remembered location exists | Sign-in completes | The application navigates to that location. |
| AC-03 | Authentication succeeds without a remembered location | Sign-in completes | The application navigates to its root. |
| AC-04 | Authentication returns a handled non-system error | Error handling completes | The executing state is cleared and error feedback is displayed. |
| AC-05 | The registration popup is closed | SignUp is selected | The popup opens; selecting its close control closes it. |
| AC-06 | Registration mobile contains nine characters | Registration validation runs | The mobile field is invalidated and the final form-valid check gates submission. |
| AC-07 | Password and confirmation differ | Registration validation runs | The confirmation field receives a mismatch error and invalid form data is not submitted. |
| AC-08 | A registration validation-helper result is unsuccessful | Registration validation runs | Its corresponding field is invalidated before the form-valid submission decision. |
| AC-09 | Registration is valid and its service call succeeds | Registration completes | The confirmation screen opens with the source flow's confirmation context; the target must use the approved verification contract. |

## Observed Behaviour Requiring a Decision

- The current registration creates an active account before confirmation and returns the code to the browser (`BR-001`); this is not an approved activation policy.
- Phone validation checks length, not digits. Regex matching is case-insensitive, so the password-policy wording alone does not prove mixed-case enforcement (`BR-003`, `BR-005`).
- System exceptions propagate from sign-in; the recovered handler does not define a complete user-facing infrastructure-error policy.
- The inspected Forgot password? handler contains instrumentation only. `SC-023` is an observation, not a requirement to build a no-op recovery button.

## Open Questions and Implementation Blockers

- **AMB-F-001 / AMB-F-002:** Approve the confirmation and consistent registration validation contracts across both screens, including required fields and password-length differences.
- **AMB-F-009:** Resolve identity provider, session/remember duration, duplicate accounts, safe redirect handling, error disclosure and registration/email atomicity.
- **AMB-F-012:** Determine whether recovery is unfinished or externally supplied and approve its intended behaviour. No reset-token or email policy is established.
- **US-003-Q1:** Verify the password-visibility helpers and field targeting before accepting reveal/hide behaviour as complete.

## Evidence and Dependencies

- [Screen model](../docs/specs/ui/screens/SCR-002-003_Common_Login.yaml): all fields, controls, popup and handler evidence.
- [Popup handlers](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Login.mvc.js#L1858).
- [Sign-in handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Login.mvc.js#L1954): `EF-002`.
- [Registration handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Login.mvc.js#L2063): `EF-001`.
- [Functional rules and questions](../docs/specs/docs/functional-review.md) and [source scenarios](../docs/specs/functional/behaviours.yaml).
- [US-002: confirmation](US-002-confirm-registration-code.md) and [screen catalogue](../docs/specs/ui/screens/catalogue.yaml): separate registration is `SCR-002-004`.

No original-runtime test or browser validation has been performed. The React and Java choice does not resolve identity or verification policy.