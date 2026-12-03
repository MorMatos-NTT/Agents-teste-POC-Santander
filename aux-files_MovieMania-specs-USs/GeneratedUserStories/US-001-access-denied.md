---
id: US-001
screen: SCR-002-001
title: Understand an access denial and navigate away
status: draft_review_required
implementation_readiness: blocked
confidence: medium
capabilities: []
business_rules: []
scenarios: []
ambiguities: [AMB-F-005]
source_snapshot: 0d69454989c02add44fcf4dac6afab3a816ea2b6927f9ac87951fb7254de5917
created_on: '2026-09-25'
---

# US-001 - Understand an Access Denial and Navigate Away

## User Story

**As a** visitor or signed-in user who reaches the access-denied screen, **I want to** understand why the screen is unavailable and navigate back or sign in, **so that** I can continue using the application within my permissions.

Screen: **Common.InvalidPermissions**. Route: `InvalidPermissions`.

This is a source-derived functional draft for review, not approved target behaviour. The screen is documented in the UI model but has no direct canonical capability association. UI rendering confidence is high; the user goal and incoming access-denial routing remain only partially established. React and Java are the selected target technologies, not functional rules.

## Preconditions and Scope

- The user has reached this screen. The complete set of protected routes and redirect conditions is not yet established.
- No screen-specific input parameters or editable business fields are declared.
- The story covers the denial message and local navigation controls, not the implementation of every permission check.

## Functional Requirements

| ID | Requirement | Evidence |
|---|---|---|
| FR-01 | Display an access-denied state with a warning icon and the message "You don't have permissions to view this screen." | UI content and icon |
| FR-02 | Display "Please contact your system administrator." as guidance; do not invent a contact form or address. | UI content |
| FR-03 | Provide a "Go Back" action that requests navigation to the previous location. | Button handler |
| FR-04 | Provide a "Login" action when the current user identifier is empty; selecting it opens Login. Do not show that local action when a user identifier is present. | Conditional rendering and navigation handler |

## Acceptance Criteria

These criteria preserve the demonstrated UI behaviour and remain candidates for target acceptance tests.

| ID | Given | When | Then |
|---|---|---|---|
| AC-01 | The access-denied screen is opened | Its content renders | The warning state, denial message and administrator guidance are displayed. |
| AC-02 | The screen is open and navigation history exists | The user selects Go Back | Navigation back is requested; no specific destination is hardcoded by this screen. |
| AC-03 | No current user identifier is available | The screen renders and the user selects Login | Login is visible and opens the Login screen. |
| AC-04 | A current user identifier is available | The screen renders | The conditional local Login button is not displayed. |

## Open Questions and Implementation Blockers

- **AMB-F-005:** Define the operation-level permission matrix and the exact redirect conditions. A rendered denial page is not evidence that every protected operation is enforced on the server.
- **US-001-Q1:** Define the Go Back fallback when no browser history exists. The observed handler does not specify a local fallback.
- **US-001-Q2:** Complete the canonical capability association for this screen; do not silently remove it because it is currently unmapped.
- The global menu/session controls belong to shared components; this screen's local controls do not establish their complete behaviour.

## Evidence and Dependencies

- [Screen model](../docs/specs/ui/screens/SCR-002-001_Common_InvalidPermissions.yaml): content, conditional Login button and Go Back handler.
- [Source view](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.InvalidPermissions.mvc.js#L147): blank-state rendering and actions.
- [Permission questions](../docs/specs/docs/functional-review.md): `AMB-F-005`.
- [Screen catalogue](../docs/specs/ui/screens/catalogue.yaml): destination Login is `SCR-002-003`.

No original-runtime test or browser validation has been performed. No canonical review approval is changed by this story.