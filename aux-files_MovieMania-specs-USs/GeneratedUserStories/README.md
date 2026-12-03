# Screen-Based Functional User Stories

Created on 2026-09-25 from the recovered functional requirements and UI evidence. This folder contains **nine User Stories, one for every screen in the current catalogue**, with **49 functional requirements and 59 Given/When/Then acceptance-criterion candidates**.

Status: **draft for review**. The user's request authorizes this screen-based documentation, not approval of unknown behaviour or completion of the pending traceability review. No implementation or original-runtime validation was performed.

## Story Index

| Story | Source screen | Functional scope |
|---|---|---|
| [US-001 - Access denied](US-001-access-denied.md) | `SCR-002-001` Common.InvalidPermissions | Denial message, previous-location navigation and conditional Login action |
| [US-002 - Confirm registration code](US-002-confirm-registration-code.md) | `SCR-002-002` Common.Otp | Enter a code, receive confirmation/error and proceed to Login |
| [US-003 - Sign in and register](US-003-sign-in-and-register.md) | `SCR-002-003` Common.Login | Credentials, remember-login choice, registration popup, validation and unresolved recovery entry |
| [US-004 - Standalone registration](US-004-register-account.md) | `SCR-002-004` Common.SignUp | Account fields, registration submission and navigation to confirmation or Login |
| [US-005 - Assign cast and crew](US-005-assign-cast-and-crew.md) | `SCR-002-005` MainFlow.AddCastAndCrew | Movie/person/role selection, administrator-only write and feedback |
| [US-006 - Browse people](US-006-browse-people.md) | `SCR-002-006` MainFlow.Person | People table, date display, person details and conditional creation entry |
| [US-007 - Browse movies](US-007-browse-movies.md) | `SCR-002-007` MainFlow.Movies | Movie table, search, genre selection, ordering, pagination and creation entry |
| [US-008 - Maintain a person](US-008-view-and-maintain-person.md) | `SCR-002-008` MainFlow.PersonDetails | Read-only/editable person details, date validation, persistence and return |
| [US-009 - Maintain and rate a movie](US-009-view-maintain-and-rate-movie.md) | `SCR-002-009` MainFlow.MovieDetail | Movie details/editing, ratings, average display and related people/assignment navigation |

The Login registration popup is included in US-003, not counted as another screen. MovieDetail intentionally includes several related capabilities to satisfy the requested one-story-per-screen organization. Implementation agents may later split an approved story into smaller tasks while retaining its requirements and traceability.

## How to Read the Stories

- Each story includes the actor/goal, fields and preconditions, functional requirements, Given/When/Then criteria, dependencies, source references and explicit blockers.
- `FR-xx` and `AC-xx` are local to their story. Use qualified identifiers such as `US-007/AC-03` when linking tests or tasks.
- Frontmatter links the screen and known canonical `CAP-*`, `BR-*`, `SC-*` and `AMB-F-*` IDs. A navigation reference to a capability is not proof that the screen implements the entire capability.
- `confidence` describes confidence in source interpretation, not target approval. US-001's inferred goal and US-007's incomplete query contract remain medium confidence. Password recovery remains low-confidence/unconfirmed even though other Login behaviour is well evidenced.
- All stories have `implementation_readiness: blocked` because the complete screen contract still has unresolved decisions. This does not mean every individual criterion lacks evidence; it means agents must not fill the gaps by guessing.
- Observed defects and disputed rules are separated from target acceptance candidates. Required flags and limits are explicitly described as UI evidence, not automatically approved server constraints.
- Local questions such as `US-004-Q1` are review notes for the story, not newly approved canonical ambiguities or business rules.

## Important Review Items

The [functional review](../docs/specs/docs/functional-review.md) remains the canonical list of twelve functional questions. The stories retain those questions and add local UI observations where needed, notably:

- Standalone SignUp's Name and Username fields share the same username binding (`US-004-Q1`). Do not implement that binding as an approved data requirement.
- MovieDetail's cast/crew link reads a person identifier from the production-talent dataset while displaying cast/crew data (`US-009-Q1`). The runtime consequence is unverified.
- Search and genre changes refresh with the current start index, whereas sorting resets it (`US-007-Q1`). The intended target pagination behaviour needs a decision.
- OTP comparison, pre-confirmation active accounts, registration-policy differences, permission mismatches, date sentinels and failed-rating handling remain unresolved as recorded in the canonical review.

The user has selected **React frontend + Java backend** and **preservation of all existing functionality**, with no approved feature exclusions. These decisions do not approve suspected defects or establish unconfirmed features.

## Scope Beyond Screens

Nine screen stories are not the entire application backlog. Do not omit the following because they do not have a dedicated screen story:

| Existing requirement area | Reference | Remaining treatment |
|---|---|---|
| Session termination and identity redirects | `CAP-003`, `BR-007`, `SC-007`, `SC-008` | Reconcile shared session controls and identity behaviour; include contract and integration tests |
| Independent initial movie and person imports | `CAP-010`, `BR-017`, `BR-018`, `SC-021`, `SC-022` | Retain the empty-table conditions and separate jobs; resolve resource contents, schedules and failures |
| Registration email delivery and verification boundary | `CAP-001`, `AMB-F-001`, `AMB-F-009` | UI outcomes are in US-002/003/004; trusted verification, delivery and atomicity still need backend contracts |
| Shared navigation, role checks and UI components | [UI blocks](../docs/specs/ui/web_blocks.yaml), [navigation](../docs/specs/ui/navigation.yaml) | Reuse the common requirements where applicable; do not infer complete authorization from visible controls |
| Data invariants and query behaviour | [Domain](../docs/specs/functional/domain.yaml), [functional review](../docs/specs/docs/functional-review.md) | Resolve relationships, uniqueness, ownership and exact queries before claiming functional equivalence |

These retained areas are not additional screen stories, nor approved exclusions. There is no new deletion recommendation or automatic approval of the unmapped technical elements.

## Evidence and Handoff

Source snapshot: `0d69454989c02add44fcf4dac6afab3a816ea2b6927f9ac87951fb7254de5917`.

Validation on 2026-09-25 confirmed that all 804 files recorded in that baseline are still present with unchanged hashes. The export directories now additionally contain 20 NuGet-generated files under `obj/` directories, so the strict whole-directory census check fails (824 current files). These additions are not evidence for the stories. No files were deleted and no new baseline was accepted; reconcile this workspace drift before resuming pipeline generation. Story references, screen coverage and document links were validated separately from that failed full-census gate.

Authoritative inputs are the [screen catalogue](../docs/specs/ui/screens/catalogue.yaml), [capabilities](../docs/specs/functional/capabilities.yaml), [business rules](../docs/specs/functional/business-rules.yaml), [behaviour scenarios](../docs/specs/functional/behaviours.yaml) and source-linked UI models. US-001 has direct UI evidence but no canonical capability association; it is retained rather than omitted.

Deliver **this complete folder together with `docs/specs/`**, keeping their relative workspace layout so links resolve. The [specification entry point](../docs/specs/README.md) records the selected target and current readiness. Direct source links additionally require `docs/outsystems-exports/`; reproducing extraction requires the repository's helper scripts and toolchain.

These stories were curated from the current artifacts; the existing extraction commands do not regenerate this folder. Review and refresh the stories if the source snapshot, canonical requirements or target decisions change. The canonical manifest and review approvals were not changed by this delivery.