---
id: US-005
screen: SCR-002-005
title: Assign a person to a movie cast or crew
status: draft_review_required
implementation_readiness: blocked
confidence: high
capabilities: [CAP-008]
business_rules: [BR-012, BR-013]
scenarios: [SC-017, SC-018]
ambiguities: [AMB-F-005, AMB-F-008, AMB-F-011]
source_snapshot: 0d69454989c02add44fcf4dac6afab3a816ea2b6927f9ac87951fb7254de5917
created_on: '2026-09-25'
---

# US-005 - Assign a Person to a Movie Cast or Crew

## User Story

**As an** administrator, **I want to** select a person and their role for a movie, **so that** its cast and crew associations can be maintained.

Screen: **MainFlow.AddCastAndCrew**. Route: `AddCastAndCrew`. Capability: `CAP-008`.

This is a source-derived functional draft. The administrator restriction is directly evidenced in the core write action; complete data constraints and failure navigation still need approval.

## Preconditions and Fields

- The screen receives `MovieId` and fetches the corresponding movie to display its title.
- People and person-role datasets populate two selection controls.
- The client screen checks the administrator role. Independently, the core association action checks administrator permission before writing.

| Field/control | Observed contract |
|---|---|
| Movie title | Read from the movie identified by the screen input |
| Person | Dropdown bound to the association's person identifier and the people dataset; widget declares `mandatory: false` |
| Role | Dropdown bound to the association's person-role identifier and the role dataset; widget declares `mandatory: false` |
| Back | Opens MovieDetail for the movie context |
| Save | Submits the person/movie/role association |

## Functional Requirements

| ID | Requirement | Evidence |
|---|---|---|
| FR-01 | Display the movie context and allow selection of a person and a role from supplied datasets. | UI model and aggregates |
| FR-02 | Submit the association through the save operation and enforce administrator permission at the write boundary. | `BR-012`, `SC-017` |
| FR-03 | On a successful permitted write, return success with "Added Successfully" and display success feedback. | `SC-017`, `BR-013` |
| FR-04 | On denied write permission, return failure, roll back pending transactions and display warning feedback instead of treating the write as successful. | `BR-012`, `SC-018` |
| FR-05 | Provide navigation back to the movie details. | Back control and save continuation |

## Acceptance Criteria

These candidates preserve the evidenced write and feedback outcomes. Failed-save navigation and selection constraints remain blocked decisions.

| ID | Given | When | Then |
|---|---|---|---|
| AC-01 | A valid movie context and selection datasets are available | The screen opens | Its title and the person/role selectors are displayed. |
| AC-02 | The administrator check succeeds and the supplied association can be persisted | Save executes successfully | The association is saved, success feedback is displayed and MovieDetail opens for the movie. |
| AC-03 | The core administrator check fails | A write is attempted | No association write is performed by the denied branch; pending transactions are rolled back and failure is returned. |
| AC-04 | A failure result reaches the client | The result is handled | Warning feedback is displayed rather than a success notification. |
| AC-05 | The assignment screen is open | Back is selected | MovieDetail opens for the movie context. |

## Observed Behaviour Requiring a Decision

- `BR-013`: the exported client navigates to MovieDetail after both success and returned failure. This failure-navigation choice is not automatically approved for the target.
- The current dropdowns are not declared mandatory. This does not establish that missing identifiers are valid domain data or that server constraints are absent.

## Open Questions and Implementation Blockers

- **AMB-F-011:** Define duplicate-association handling, uniqueness and whether a failed save retains the form and selections.
- **AMB-F-008:** Recover approved role values; do not invent a fixed list of cast/crew roles.
- **AMB-F-005:** Complete the operation-level permission matrix and denied-route behaviour, while retaining the evidenced administrator write check.
- **US-005-Q1:** Define missing/deleted movie or person handling, empty option lists and required selections. Confirm whether editing an existing association is exposed through this screen; a create-or-update service alone does not establish an edit UI.

## Evidence and Dependencies

- [Screen model](../docs/specs/ui/screens/SCR-002-005_MainFlow_AddCastAndCrew.yaml): input, title, dropdowns, role gate and navigation.
- [Save handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.MainFlow.AddCastAndCrew.mvc.js#L590): `EF-009`.
- [Core association action](../docs/outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionPersonMovieRoleCreateOrUpdate.cs#L51): `EF-010`.
- [Business rules](../docs/specs/functional/business-rules.yaml): `BR-012`, `BR-013`; [source scenarios](../docs/specs/functional/behaviours.yaml): `SC-017`, `SC-018`.
- [Functional questions](../docs/specs/docs/functional-review.md) and [screen catalogue](../docs/specs/ui/screens/catalogue.yaml): MovieDetail `SCR-002-009`; people are maintained through `SCR-002-008`.

No original-runtime test or browser validation has been performed. Target: React and Java; implementation remains blocked on the listed decisions.