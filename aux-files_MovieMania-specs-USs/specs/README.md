# MovieMania Specification Package

Date: 2026-09-28. Mode: full. Status: draft awaiting mandatory Phase 4 review, not an approved implementation handoff.

The current run regenerated technical inventories, the canonical technical model, dependencies, a bounded source pilot and the functional draft from both exports selected in the [manifest](manifest.yaml). No previous review approval was carried forward. Source hashes match the recorded baseline.

## Reading Order

1. [Functional review checkpoint](docs/functional-review.md): recovered capabilities, rules, low-confidence items and decisions.
2. [Capabilities](functional/capabilities.yaml), [business rules](functional/business-rules.yaml) and [behaviour scenarios](functional/behaviours.yaml).
3. [Domain](functional/domain.yaml), [actors](functional/actors.yaml), [state observations](functional/state-models.yaml) and [external interactions](functional/external-interactions.yaml).
4. [Technical modules](technical/modules.yaml), [entities](technical/entities.yaml), [actions](technical/actions.yaml), [screens](technical/screens.yaml), [blocks](technical/web-blocks.yaml), [timers](technical/timers.yaml) and [integrations](technical/integrations.yaml).
5. [Dependency graph](dependencies/graph.yaml), [navigation](dependencies/navigation.yaml), [external boundaries](dependencies/external.yaml) and [reachability candidates](analysis/unreachable.yaml).
6. [Bounded source pilot](docs/pilot.md), [pilot model](functional/pilot.yaml), [curated functional model](functional/review-model.yaml), [functional evidence](analysis/functional-evidence.yaml) and [ambiguities](analysis/ambiguities.yaml).

## Validation

| Scope | Result | Evidence |
|---|---|---|
| Source accounting | 804 files; two modules; matching snapshot | [Census](analysis/source-census.yaml) |
| Core inventory | Detail gates passed with explicit exclusions/boundaries | [Coverage ledger](analysis/extraction/MOD-001-coverage.yaml) |
| MovieMania inventory | Detail gates passed with explicit exclusions/boundaries | [Coverage ledger](analysis/extraction/MOD-002-coverage.yaml) |
| Canonical technical | 39 entities, 32 actions, 9 screens, 10 blocks, 2 timers; 7 consumed copies reconciled | [Technical validation](analysis/technical-validation.yaml) |
| Dependencies | 6,311 nodes, 2,152 edges, 26 navigation edges, 1,034 unresolved call boundaries | [Dependency validation](analysis/dependency-validation.yaml) |
| Functional draft | 4 actors, 13 capabilities, 24 rules, 30 scenarios, 2 state observations, 3 external interactions | [Functional validation](analysis/functional-validation.yaml) |
| Pilot | 3 bounded journeys, 3 rules, 6 unexecuted scenarios, 4 anchors | [Pilot validation](analysis/pilot-evidence.yaml) |

Functional evidence has 27 source anchors. The 76 functional records include 74 high-confidence observations and two low-confidence candidates; confidence is not approval. Fourteen functional questions and thirteen dependency reachability questions are retained separately. All 13 possibly unreachable actions remain in scope; absent static callers do not justify removal.

## Review Gate

The [functional review](docs/functional-review.md) awaits one of these choices:

1. Continue analysis with all gaps and suspected defects explicitly retained. This authorizes UI extraction, then traceability; Phase 6 has a separate mandatory review.
2. Prioritize source evidence and mappings before continuing.

Low-confidence items are **CAP-013**, the forgotten-password recovery candidate, and **SC-030**, its unimplemented-handler observation. Both reference **AMB-F-009**. The handler has no demonstrated recovery effect; no reset workflow is invented.

Important review subjects include activation before OTP confirmation, client-visible codes, inconsistent registration validation, password-regex flags, permission boundaries, rating ID/failure handling, date semantics, search edge cases and external/runtime contracts. Source-answerable follow-ups do not require the user to guess application facts.

## Requested User Stories

The user requested one separate User Story per screen. Nine stories are planned under [the repository's story conventions](../stories/README.md), with a sprint index. They have not been generated or marked ready for development: current functional and traceability reviews are prerequisites.

| Screen ID | Screen |
|---|---|
| SCR-002-001 | Common.InvalidPermissions |
| SCR-002-002 | Common.Otp |
| SCR-002-003 | Common.Login |
| SCR-002-004 | Common.SignUp |
| SCR-002-005 | MainFlow.AddCastAndCrew |
| SCR-002-006 | MainFlow.Person |
| SCR-002-007 | MainFlow.Movies |
| SCR-002-008 | MainFlow.PersonDetails |
| SCR-002-009 | MainFlow.MovieDetail |

Screen stories must link shared capabilities and include supporting blocks. The two imports, identity services and email dispatch remain part of the specification even though they are not separate screens. Story creation must not convert suspected defects or unconfirmed capabilities into approved acceptance criteria.

## Remaining Work And Limits

UI specification, traceability, canonical journeys, screenshots, final documentation and User Stories remain pending. The pilot journeys are not substitutes for the canonical journey package. No live environment was navigated and no runtime validation occurred.

Complete file accounting is not complete behavioural recovery. Binary resource payloads, static lookup values, database constraint semantics, some query/output paths, provider contracts and runtime configuration remain explicit gaps. The current domain helper preserves attributes but does not establish relationship cardinalities. UI controls, visibility and layout await Phase 5. This package makes no 100 percent runtime-equivalence claim.

## Reproduction And Portability

The [manifest](manifest.yaml) is the source-selection authority. Preserve its selected exports: source evidence links and hashes depend on them. Reproduction also needs the helpers under `.claude/skills/os-sast-reader/scripts`, their lockfile dependencies, Node.js 20+ and .NET 9. The specifications folder alone cannot rerun extraction.

Run phases individually from the workspace root, respecting the reviews. `node .claude/skills/os-sast-reader/scripts/evidence.mjs verify` verifies the census and pilot, not the entire package. Functional generation uses the curated review model and validates source anchors and references; it is not a business-approval engine. The manifest records the local SDK installation used for this run.