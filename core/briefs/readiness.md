# Readiness (DoR)

Inputs: `contracts/functional/US-xxx.md`.

Check: US approved; ACs numbered and testable; target module named; contract impact (new, changed, none) stated; dependencies on other modules or events listed; Design System dependency flagged.

Output: `go` or `no-go` with a list of blockers. Missing information is a blocker, never an assumption.

Two levels. State which one you assess:
- **Ready to model** (before the Analyst): the US is approved, the module is named and the contract impact is known. ACs written at screen level, or missing backend-testable detail, are not a blocker at this level: list them as work for the Analyst.
- **Ready to implement** (after the model step): ACs are testable at the target layer (status codes, error codes, fields, ordering, authorization), the contract version is published, and nothing in the story contradicts the contract or another story.

Items already decided and recorded as an explicit `ASSUMPTION` with a stated default are decisions, not blockers; list those the owner still has to confirm.

Before implementation, read the mandatory coding-guidelines skill and record verifiable success criteria and explicit assumptions; Angular screens and Java business boundaries require Socket Pattern contracts. Read conventional-commit before preparing an authorized commit; this does not authorize one.
