---
id: US-009
screen: SCR-002-009
title: View maintain and rate a movie
status: draft_review_required
implementation_readiness: blocked
confidence: high
capabilities: [CAP-005, CAP-008, CAP-009]
business_rules: [BR-009, BR-011, BR-014, BR-015, BR-016]
scenarios: [SC-010, SC-011, SC-012, SC-019, SC-020]
ambiguities: [AMB-F-003, AMB-F-004, AMB-F-005, AMB-F-006, AMB-F-008]
source_snapshot: 0d69454989c02add44fcf4dac6afab3a816ea2b6927f9ac87951fb7254de5917
created_on: '2026-09-25'
---

# US-009 - View, Maintain and Rate a Movie

## User Story

**As a** registered user, **I want to** view movie information, associated people and ratings and submit my rating, **so that** I can consult and evaluate the movie. **As an** administrator, I also want to create or update movie details and start assigning cast and crew.

Screen: **MainFlow.MovieDetail**. Route: `MovieDetail`. Capabilities: `CAP-005`, `CAP-009`; entry point to `CAP-008`.

This is a source-derived functional draft covering the complete screen rather than separate implementation-sized stories. Source confidence is high for the inspected UI/save/rating paths; permission combinations, rating integrity and several data contracts remain unresolved.

## Preconditions and Fields

- `MovieID` identifies the selected movie; the catalogue also opens this screen in a creation context.
- The client gate checks registered status. The inspected server screen gate accepts registered OR administrator status; the core rating action specifically checks registered status (`BR-015`). Do not collapse these into an assumed equivalent role set.
- The screen fetches movie details, genres, the user's rating, average rating, production talent, cast/crew and role-check results.

| Field/control | Observed UI contract |
|---|---|
| Title | Required text; maximum 50 characters |
| Year | Required integer-type numeric input |
| Gross Takings Amount | Optional currency-valued numeric input; client amount rules below |
| Genre | Optional dropdown from the genre dataset |
| Plot Summary | Optional multiline text; maximum 250 characters |
| Is Available On Dvd | Boolean checkbox |
| Editing and Save | Field editing and Save visibility follow the administrator-check result |
| Personal rating | Star control bound to the current user's fetched rating; clicking follows the registered-role result |
| Average rating | Separate non-clickable star display; supplied value is the truncated aggregate average |
| Associated people | Production and cast/crew lists show names and role labels with PersonDetails links |
| Add Cast & Crew | Visible only when the administrator-check result is true and a non-null movie identifier exists |
| Back | Returns to Movies |

The related-content branch is conditional on a non-null movie identifier. Creation does not establish a persisted movie that can already be rated or assigned cast/crew.

## Functional Requirements

| ID | Requirement | Evidence |
|---|---|---|
| FR-01 | Display the movie fields and, for an existing movie, its associated people and rating controls. | UI bindings and existing-record condition |
| FR-02 | Enable field editing and show Save according to the administrator-check result; preserve a non-editable view for other permitted viewers. | UI conditions |
| FR-03 | Reject negative gross takings in the client form and reject nonzero takings when year is later than the current year. | `BR-009`, `SC-010`, `SC-011` |
| FR-04 | Save a valid movie through create-or-update and, after successful persistence, display feedback and return to Movies. | `SC-012` |
| FR-05 | For an existing movie and an allowed registered user, submit the selected rating for the current movie/user and refresh the average after the service continuation. | `CAP-009`, `SC-019` |
| FR-06 | Enforce the registered-user check at the core rating-write boundary; denial returns failure and the registered-user message with rollback. | `BR-014`, `SC-020` |
| FR-07 | Offer Add Cast & Crew only in the demonstrated administrator/existing-movie context and open the assignment screen for that movie. | UI condition and navigation |
| FR-08 | Present production and cast/crew names and roles, with access to PersonDetails; resolve the discrepant cast-link binding before accepting its target identifier behaviour. | UI lists; local question below |
| FR-09 | Provide Back navigation to Movies without invoking Save through that control. | Back handler |

## Acceptance Criteria

These candidates cover demonstrated outcomes. Disputed returned-ID, failed-rating, date/year semantics and cast-link behaviour are not silently promoted to approved requirements.

| ID | Given | When | Then |
|---|---|---|---|
| AC-01 | An existing movie and its related datasets are available | The screen renders | Movie fields, related people, the personal rating and the separate average display are presented. |
| AC-02 | The administrator-check result is false and viewing is permitted | The form renders | Movie fields are not editable and Save is not visible. |
| AC-03 | The administrator-check result is true | The form renders | Movie fields are editable and Save is visible. |
| AC-04 | Gross takings are negative | Save validation runs | The amount field is invalidated and invalid form data does not reach the save call. |
| AC-05 | The year is later than the current year and takings are nonzero | Save validation runs | The amount field is invalidated with the zero-value requirement. |
| AC-06 | The form is valid and persistence succeeds | Save completes | Feedback is displayed and Movies opens. |
| AC-07 | An existing movie is selected, the registered-role check passes and rating persistence succeeds | The user selects a rating | The movie/user rating is submitted, the local rating is updated and the average dataset refreshes. |
| AC-08 | The core registered-user check fails | A rating write is attempted | The denied branch does not write; rollback occurs and failure with "You need to be registered to give a rating" is returned. |
| AC-09 | Average rating is displayed | The user interacts with that average display | It is configured as non-clickable, separate from the personal-rating control. |
| AC-10 | The administrator-check result is true and the movie has an identifier | Add Cast & Crew is selected | The assignment screen opens with that movie context. |
| AC-11 | No movie identifier exists or the administrator-check result is false | The view renders | Add Cast & Crew is not visible. |
| AC-12 | The details screen is open | Back is selected | Movies opens without this control invoking Save. |

## Observed Behaviour Requiring a Decision

- `BR-011`: the inspected movie core-save method does not repeat the client amount checks. Java invariants must follow the approved policy, not reliance on React validation alone.
- `BR-016`: the rating action returns the incoming identifier, not its saved-ID variable. The client does not branch on the returned success flag before updating its state and refreshing the average. This is not a requirement to show success after a denied write.
- The average stars use a truncated value. This does not establish the intended average precision, rounding or no-ratings display.
- The cast/crew row label uses the cast/crew dataset, but its PersonDetails URL reads a person identifier from the production-talent dataset. The actual runtime consequence is unverified; do not preserve this mismatch as intended navigation.

## Open Questions and Implementation Blockers

- **AMB-F-003 / AMB-F-004:** Resolve saved rating identifiers, allowed scores, per-user/movie uniqueness, ownership, repeat updates, aggregate filtering and failed-write UI behaviour. Do not infer a rating scale merely from the control's name.
- **AMB-F-005:** Approve the full read/edit/rate permission matrix and resolve differences between client, screen-server and core checks.
- **AMB-F-006:** Confirm server amount invariants and what a future-year movie means; the source does not supply an exact release-date rule.
- **AMB-F-008:** Recover genre and person-role values, seed contents and defaults.
- **US-009-Q1:** Reconcile cast/crew link identifiers and the predicates separating production talent from cast/crew; confirm the correct selected-person navigation.
- **US-009-Q2:** Define missing/deleted movie handling, empty related lists, no ratings, loading/save failures, unsaved changes and rounding. No delete control is established in this screen.

## Evidence and Dependencies

- [Screen model](../docs/specs/ui/screens/SCR-002-009_MainFlow_MovieDetail.yaml): fields, controls, datasets, conditions and navigation.
- [Rating handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.MainFlow.MovieDetail.mvc.js#L1408): `EV-009`.
- [Movie save handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.MainFlow.MovieDetail.mvc.js#L1479): `EF-005`.
- [Server screen gate](../docs/outsystems-exports/MovieMania.v10/ScreenServices.MovieMania_MainFlow_MovieDetail_Controller.cs#L84): `EV-011`.
- [Core rating action](../docs/outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionUserMovieRatingCreateOrUpdate.cs#L53): `EV-014`.
- [Cast/crew link and label](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.MainFlow.MovieDetail.mvc.js#L1073): local binding discrepancy.
- [Business rules](../docs/specs/functional/business-rules.yaml), [source scenarios](../docs/specs/functional/behaviours.yaml) and [functional review](../docs/specs/docs/functional-review.md).
- [US-007: movie catalogue](US-007-browse-movies.md), [US-005: cast/crew assignment](US-005-assign-cast-and-crew.md), [US-008: person details](US-008-view-and-maintain-person.md).

No original-runtime test or browser validation has been performed. React and Java are the selected stack; this story does not approve the unresolved behavioural contracts.