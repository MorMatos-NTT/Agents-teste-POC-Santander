---
id: US-002
screen: SCR-002-002
title: Confirm a registration code
status: draft_review_required
implementation_readiness: blocked
confidence: high
capabilities: [CAP-001]
business_rules: [BR-001, BR-002]
scenarios: [SC-004]
ambiguities: [AMB-F-001, AMB-F-009]
source_snapshot: 0d69454989c02add44fcf4dac6afab3a816ea2b6927f9ac87951fb7254de5917
created_on: '2026-09-25'
---

# US-002 - Confirm a Registration Code

## User Story

**As a** person registering an account, **I want to** enter the code associated with my registration and receive confirmation or an error, **so that** I can complete the confirmation interaction and proceed to sign in.

Screen: **Common.Otp**. Route: `Otp`. Capability: `CAP-001`.

This is a source-derived functional draft, not approval of the exported confirmation mechanism. High confidence refers to the observed handler, not security or runtime correctness.

## Preconditions and Fields

- A registration path leads to this screen with an `otp` navigation input. The source registration action requests an email containing a generated code.
- The page contains a text input for the entered code and a "Validate Otp" button.
- The input is declared with maximum length 50 and `mandatory: false`. This is UI evidence, not an approved format or empty-code policy. The source generator's six-character output does not establish a six-digit numeric input rule.

## Functional Requirements

| ID | Requirement | Evidence |
|---|---|---|
| FR-01 | Allow the user to enter a registration code and request validation. | UI input and Validate Otp button |
| FR-02 | On the demonstrated matching-code branch, show "Otp Verified Successfully" and navigate to Login. | `BR-002`, `SC-004` |
| FR-03 | On the demonstrated mismatching-code branch, show "Invalid OTP" without taking the success navigation. | `BR-002`, `SC-004` |
| FR-04 | Gate the comparison on the form-valid result. | Confirmation handler |

## Acceptance Criteria

These describe observable outcomes. The trusted validation and account-state contract must be approved before implementing them as production tests.

| ID | Given | When | Then |
|---|---|---|---|
| AC-01 | The code form is valid and validation returns the matching-code outcome | The user selects Validate Otp | Success feedback is shown and Login opens. |
| AC-02 | The code form is valid and validation returns the mismatching-code outcome | The user selects Validate Otp | "Invalid OTP" is displayed and no success redirect is requested. |
| AC-03 | The form is invalid | The user submits it | The comparison and success branch are not executed. |

## Observed Behaviour Requiring a Decision

- `BR-001`: an active user is submitted and created before confirmation; the generated code is returned to the client.
- `BR-002`: the exported handler compares entered text to the navigation input in the browser. It does not demonstrate a server-side account activation transition.
- These mechanisms are not target acceptance requirements. Do not infer that a successful message proves server-side contact verification or that a mismatch leaves the account inactive.

## Open Questions and Implementation Blockers

- **AMB-F-001:** Approve server-side verification, account-state transitions, code binding, expiry, reuse prevention and attempt limits. No durations or limits are established.
- **AMB-F-009:** Resolve email delivery/failure and registration atomicity contracts.
- **US-002-Q1:** Define missing/empty/expired-code behaviour and whether resend is required. No resend operation is demonstrated on this screen.
- The target must retain the confirmation capability, without automatically copying the client-trusted mechanism.

## Evidence and Dependencies

- [Screen model](../docs/specs/ui/screens/SCR-002-002_Common_Otp.yaml): input, form and navigation.
- [Confirmation handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Otp.mvc.js#L342): `EV-006`, comparison and messages.
- [Business rules](../docs/specs/functional/business-rules.yaml): `BR-001`, `BR-002`.
- [Source scenarios](../docs/specs/functional/behaviours.yaml): `SC-004`.
- [Functional review](../docs/specs/docs/functional-review.md): registration/email boundaries and open questions.
- [Screen catalogue](../docs/specs/ui/screens/catalogue.yaml): Login `SCR-002-003` and SignUp `SCR-002-004`; Login also contains a registration form.

No original-runtime test or browser validation has been performed. React and Java are the selected target technologies; verification policy remains pending.