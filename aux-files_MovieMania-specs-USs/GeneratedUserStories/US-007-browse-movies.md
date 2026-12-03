---
id: US-007
screen: SCR-002-007
title: Browse search and sort the movie catalogue
status: draft_review_required
implementation_readiness: blocked
confidence: medium
capabilities: [CAP-004]
business_rules: [BR-008]
scenarios: [SC-009]
ambiguities: [AMB-F-005, AMB-F-008, AMB-F-010]
source_snapshot: 0d69454989c02add44fcf4dac6afab3a816ea2b6927f9ac87951fb7254de5917
created_on: '2026-09-25'
---

# US-007 - Browse, Search and Sort the Movie Catalogue

## User Story

**As a** registered user, **I want to** browse movies, change the search and genre selection, sort and move between result pages, **so that** I can find and open movie details. **As an** administrator, I also want to start creating a movie from the catalogue.

Screen: **MainFlow.Movies**. Route: `Movies`. Home screen: **yes**. Capability: `CAP-004`.

This is a source-derived functional draft. Control wiring and sorting are directly evidenced; complete query predicates, stable ordering and edge cases are not yet reconciled, hence medium confidence.

## Preconditions and Displayed Data

- The client screen gate checks registered status. No screen-specific navigation inputs are declared.
- Movie and genre datasets and an administrator-check result are fetched.
- The table contains Title, Year, Plot Summary, Gross Takings Amount and Is Available On Dvd columns. The title links to MovieDetail using that movie's identifier.

| Control | Observed contract |
|---|---|
| Search | Optional search input; maximum 50 characters; prompt "Search Movie or Plot Details"; bound to the keyword value |
| Genre | Optional dropdown from the genre dataset; label/identifier pairs; empty label "Select Genre" |
| Column sorting | All five recovered column headers carry sort attributes |
| Pagination | Bound to fetched total count, maximum records and current start index |
| Create Movie | Visible when the administrator-check result is true; opens the movie creation context |

## Functional Requirements

| ID | Requirement | Evidence |
|---|---|---|
| FR-01 | Display the movie result table with the recovered columns and links to movie details. | UI table and bindings |
| FR-02 | Refresh the movie dataset when the search text or genre selection changes. Preserve both controls without claiming unverified matching semantics. | Shared change handler |
| FR-03 | On sorting, replace the sort key or select its descending expression when the same nonempty key is selected; reset the start index to zero and refresh. | `BR-008`, `SC-009` |
| FR-04 | On pagination, use the requested start index and refresh with the configured maximum records. | Pagination handler |
| FR-05 | Provide Create Movie to users for whom the administrator-check result is true. | Conditional button visibility |

## Acceptance Criteria

These are review candidates for the demonstrated interactions. Query-result accuracy requires the separate query contract before target sign-off.

| ID | Given | When | Then |
|---|---|---|---|
| AC-01 | The registered-user gate passes and movie data is available | The view renders | The result table displays the five recovered columns. |
| AC-02 | A movie row is displayed | Its title is selected | MovieDetail opens with that movie's identifier. |
| AC-03 | The search field value changes | Its change handler runs | The keyword value is updated and the movie dataset is refreshed. |
| AC-04 | A genre selection changes | Its change handler runs | The selected genre identifier is updated and the movie dataset is refreshed. |
| AC-05 | A new column key is selected | Sorting executes | That key replaces the sort expression, the start index becomes zero and the dataset refreshes. |
| AC-06 | The selected key equals the current nonempty sort expression | Sorting executes | The descending expression is selected and results refresh from start index zero. |
| AC-07 | Pagination requests a new start index | Navigation executes | The index is stored and the movie dataset refreshes using it and the configured maximum records. |
| AC-08 | The administrator-check result is true | Create Movie is selected | The control is visible and opens MovieDetail in its creation context. |
| AC-09 | The administrator-check result is false | The view renders | Create Movie is not visible. |

## Observed Behaviour Requiring a Decision

The search/genre change handler refreshes using the current start index; unlike sorting, it does not explicitly reset that index. Decide whether the target should return to the first page when filters change. Do not silently treat this difference as approved behaviour.

## Open Questions and Implementation Blockers

- **AMB-F-010:** Reconcile exact search fields/predicates, case/accent matching, genre-plus-keyword combination, empty selection, page size/defaults, count semantics and stable sorting. The placeholder text alone does not prove title-or-plot matching.
- **AMB-F-005:** Confirm server read/write permissions; Create Movie visibility is not proof of authorized persistence.
- **AMB-F-008:** Recover genre values and seed-data contracts rather than inventing an enumeration.
- **US-007-Q1:** Define filter-page reset, loading, empty-result and fetch-error behaviour. No delete operation is demonstrated by this screen.

## Evidence and Dependencies

- [Screen model](../docs/specs/ui/screens/SCR-002-007_MainFlow_Movies.yaml): controls, columns, bindings and navigation.
- [Search and genre controls](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.MainFlow.Movies.mvc.js#L255).
- [Sort handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.MainFlow.Movies.mvc.js#L735): `EF-012`.
- [Pagination handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.MainFlow.Movies.mvc.js#L792) and [filter-change handler](../docs/outsystems-exports/MovieMania.v10/scripts/MovieMania.MainFlow.Movies.mvc.js#L838).
- [Functional review](../docs/specs/docs/functional-review.md), [source scenarios](../docs/specs/functional/behaviours.yaml) and [screen catalogue](../docs/specs/ui/screens/catalogue.yaml): MovieDetail `SCR-002-009`.

No original-runtime test or browser validation has been performed. Background movie bootstrap is a separate requirement, not a user action on this screen.