# Source-Grounded Migration Pilot

Status: source-reviewed, runtime-unverified. This is a bounded pilot, not the full application specification.

Source snapshot: `099d47c43ec2337b3531bb475b391a74dd1c934cc372144a51f27a13645d4e03`.

Generated from ../functional/pilot.yaml. Source locations and hashes are validated in ../analysis/pilot-evidence.yaml.

Acceptance scenarios describe recovered behaviour, not approved future requirements or executed application tests.

## PILOT-J-001: Register and compare confirmation code

Actor: Prospective account holder

Preconditions: Registration caller supplies a user record.

Inputs: User record; Entered code; Navigation code input

Observed outcomes: User creation precedes code dispatch. Code comparison can navigate to sign-in.

### Source-Derived Steps

1. Encrypt the supplied password and create the user. Evidence: [EV-P-001](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionSignUp.cs#L55).
2. Generate a code, request email dispatch and return the code to the caller. Evidence: [EV-P-001](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionSignUp.cs#L55).
3. Compare entered code with navigation input and navigate to Login only on equality and valid form. Evidence: [EV-P-002](../../outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Otp.mvc.js#L342).

### Rules and Observations

- **PILOT-R-001**: User creation occurs before email dispatch and code comparison; the code is returned to the client. (direct; confidence: high; migration: investigate). Evidence: [EV-P-001](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionSignUp.cs#L55), [EV-P-002](../../outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Otp.mvc.js#L342).
  Review: PILOT-Q-001.

### Acceptance Scenarios

#### PILOT-S-001: Matching code

Given The OTP form is valid.

When Entered code equals the navigation code input.

Then Success feedback is shown and navigation goes to Login; no activation write is present in this handler.

Evidence: [EV-P-002](../../outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Otp.mvc.js#L342). Confidence: high. Migration: investigate.

Review: PILOT-Q-001.

#### PILOT-S-002: Mismatching code

Given The OTP form is valid.

When Entered code differs from the navigation input.

Then Invalid OTP feedback is shown without success navigation.

Evidence: [EV-P-002](../../outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Otp.mvc.js#L342). Confidence: high. Migration: preserve_candidate.

## PILOT-J-002: Persist a movie rating

Actor: Registered user

Preconditions: Caller supplies a rating record.

Inputs: Rating record

Observed outcomes: A registered caller reaches the persistence operation. A rejected caller receives failure outputs.

### Source-Derived Steps

1. Check Registered before persisting and return success or handle NotRegistered with rollback. Evidence: [EV-P-003](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionUserMovieRatingCreateOrUpdate.cs#L53).

### Rules and Observations

- **PILOT-R-002**: Registered permission is checked; both success and handled rejection return the input rating ID. (direct; confidence: high; migration: investigate). Evidence: [EV-P-003](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionUserMovieRatingCreateOrUpdate.cs#L53).
  Review: PILOT-Q-002.

### Acceptance Scenarios

#### PILOT-S-003: Registered rating

Given Registered permission succeeds.

When Rating persistence succeeds.

Then Success is true and the input ID is returned, not the newly saved-ID variable.

Evidence: [EV-P-003](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionUserMovieRatingCreateOrUpdate.cs#L53). Confidence: high. Migration: investigate.

Review: PILOT-Q-002.

#### PILOT-S-004: Rejected rating

Given Registered permission fails.

When The rating action is invoked.

Then NotRegistered is handled with rollback and failure outputs; the persistence call is not reached.

Evidence: [EV-P-003](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionUserMovieRatingCreateOrUpdate.cs#L53). Confidence: high. Migration: preserve_candidate.

## PILOT-J-003: Populate an empty movie catalogue

Actor: Background execution

Preconditions: Movie bootstrap action is invoked.

Inputs: Embedded workbook resource

Observed outcomes: Import is attempted only if the movie query is empty.

### Source-Derived Steps

1. Test table emptiness, read the Movie table from the workbook, validate column types and create each row. Evidence: [EV-P-004](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionBootstrapMovies.cs#L49).

### Rules and Observations

- **PILOT-R-003**: Nonempty movie data skips the import; empty or incompatible workbook content raises an exception. (direct; confidence: high; migration: preserve_candidate). Evidence: [EV-P-004](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionBootstrapMovies.cs#L49).
  Review: PILOT-Q-003.

### Acceptance Scenarios

#### PILOT-S-005: Initial import

Given The movie query is empty and a valid workbook is available.

When Bootstrap executes.

Then Each converted row supplies title, year, plot summary, gross takings and DVD availability to CreateMovie.

Evidence: [EV-P-004](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionBootstrapMovies.cs#L49). Confidence: high. Migration: preserve_candidate.

Review: PILOT-Q-003.

#### PILOT-S-006: Existing movies

Given The movie query returns at least one record.

When Bootstrap executes.

Then Workbook conversion and row creation are skipped.

Evidence: [EV-P-004](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionBootstrapMovies.cs#L49). Confidence: high. Migration: preserve_candidate.

## Open Questions and Suspected Defects

- **PILOT-Q-001 (high)**: Client-side code comparison is not evidence of secure server-side account verification. Decision needed: Review intended activation, expiry, attempt limits and code handling before target implementation. Evidence: [EV-P-001](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionSignUp.cs#L55), [EV-P-002](../../outsystems-exports/MovieMania.v10/scripts/MovieMania.Common.Otp.mvc.js#L342).
- **PILOT-Q-002 (medium)**: Returning the input rating ID may leave a newly created record unidentified to its caller. Decision needed: Review the saved-ID contract; do not silently preserve or fix the suspected defect. Evidence: [EV-P-003](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionUserMovieRatingCreateOrUpdate.cs#L53).
- **PILOT-Q-003 (medium)**: Seed row contents and production scheduling are not established by this source walkthrough. Decision needed: Obtain resource and operational evidence before accepting import equivalence. Evidence: [EV-P-004](../../outsystems-exports/OSMDb_Coremodule.v1/Actions.ActionBootstrapMovies.cs#L49).

## Limits

- This is a bounded source pilot, not a complete application specification or canonical user-journey package.
- No scenarios were executed against the original application.
- Database transactions, external identity, email delivery and resource payloads remain boundaries.
- Observed behaviour and suspected defects are not approved target requirements.
