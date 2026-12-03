---
id: US-004
screen: SCR-002-004
title: Register through the standalone registration screen
status: draft_review_required
implementation_readiness: blocked
confidence: high
capabilities: [CAP-001]
business_rules: [BR-001, BR-004]
scenarios: [SC-001]
ambiguities: [AMB-F-001, AMB-F-002, AMB-F-009]
source_snapshot: 0d69454989c02add44fcf4dac6afab3a816ea2b6927f9ac87951fb7254de5917
created_on: '2026-09-25'
---

# US-004 - Register through the Standalone Registration Screen

## User Story

**As a** visitor without an account, **I want to** submit my account details from the registration page, **so that** I can continue to code confirmation and subsequently sign in.

Screen: **Common.SignUp**. Route: `SignUp`. Capability: `CAP-001`.

This is a source-derived functional draft. It preserves this registration entry point without assuming that it already behaves identically to the popup on Login.

## Preconditions and Fields

No screen-specific navigation inputs are declared.

| Visible field | Observed UI contract | Important boundary |
|---|---|---|
| Name | Text, maximum 250 characters, not marked mandatory | Bound to the username attribute, not the name attribute |
| Username | Text, maximum 250 characters, not marked mandatory | Bound to the same username attribute as Name |
| Password | Masked input, maximum 256 characters, not marked mandatory | No confirmation input is present in this screen's recovered field set |
| Email | Email-type input, maximum 250 characters, not marked mandatory | Delivery and uniqueness constraints are not established by the input type |
| Mobile | Phone-type input, maximum 20 characters, not marked mandatory | The popup's zero-or-ten length rule is not demonstrated in this submit handler |

The shared Name/Username binding is a directly observed UI discrepancy, not a requirement to reproduce. Required fields and their independent target bindings must be decided before implementation.

## Functional Requirements

| ID | Requirement | Evidence |
|---|---|---|
| FR-01 | Display the account fields and a SignUp action. | UI model |
| FR-02 | Check form validity before invoking registration; an invalid form does not take the registration call branch. | `BR-004`, submit handler |
| FR-03 | When registration succeeds, proceed to code confirmation. | `CAP-001`, `SC-001` |
| FR-04 | Offer Login as an alternative navigation action to the sign-in screen. | Login button handler |
| FR-05 | Preserve this entry point and reconcile its validation with the Login popup through an explicit target decision. | `AMB-F-002`; preserve-all user mandate |

## Acceptance Criteria

These candidates cover source-demonstrated outcomes; they do not approve the observed field-binding or account-activation defects.

| ID | Given | When | Then |
|---|---|---|---|
| AC-01 | The standalone registration screen is opened | Its form renders | Name, Username, Password, Email, Mobile, SignUp and Login are available. |
| AC-02 | The form is invalid | SignUp is selected | The registration service is not invoked through the valid-form branch. |
| AC-03 | The form is valid and registration succeeds | The submit continuation completes | The user proceeds to OTP confirmation. |
| AC-04 | The registration page is open | Login is selected | The Login screen opens. |

## Observed Behaviour Requiring a Decision

- The inspected handler does not call the separate registration regex-validation helper (`BR-004`). Do not claim that the popup's phone or password-confirmation checks already apply here.
- The submitted account is active before confirmation; registration creates the user, requests email and returns the generated code (`BR-001`). Do not treat this as the intended target activation sequence.
- No target criterion mandates accepting missing data merely because the current inputs declare `mandatory: false`.

## Open Questions and Implementation Blockers

- **AMB-F-001:** Approve server-side confirmation and the account-state contract.
- **AMB-F-002:** Approve one intended validation policy while retaining both entry points; explicitly decide required fields and whether confirmation is added here.
- **AMB-F-009:** Define duplicate-account handling, email failure, registration atomicity and identity/password integration.
- **US-004-Q1:** Resolve the Name/Username shared binding. A separate person name is not currently captured independently by these two controls.
- No complete persistence-failure UX is established for this screen. Do not invent a retry, rollback or success message without evidence or a target decision.

## Evidence and Dependencies

- [Screen model](../docs/specs/ui/screens/SCR-002-004_Common_SignUp.yaml): fields, shared binding and navigation.
- [Name input binding](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.SignUp.mvc.js#L292) and [Username input binding](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.SignUp.mvc.js#L373).
- [Submit handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.SignUp.mvc.js#L845): `EV-001`.
- [Functional review](../docs/specs/docs/functional-review.md) and [source scenarios](../docs/specs/functional/behaviours.yaml): `SC-001`.
- [US-002: confirmation](US-002-confirm-registration-code.md) and [US-003: Login and embedded registration](US-003-sign-in-and-register.md).

No original-runtime test or browser validation has been performed. Target stack: React frontend and Java backend; detailed validation remains pending.