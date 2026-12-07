---
name: java-testing-boot4
description: Write and review tests for a Java 21 / Spring Boot 4 / Spring Modulith backend. Covers unit, module and spec-conformance tests, and AC traceability.
---

# Java testing (Boot 4, Modulith)

## Layers
- **Unit**: plain JUnit + Mockito + AssertJ for domain logic. No Spring context.
- **Module**: `@ApplicationModuleTest` boots one module; other modules are mocked. Assert published events with `Scenario`.
- **Structure**: one test calls `ApplicationModules.of(Application.class).verify()`.
- **Web slice**: `@WebMvcTest` + `MockMvc` for validation and error mapping.
- **Spec conformance**: validate real responses against the contracts OpenAPI (e.g. `swagger-request-validator` with MockMvc). A mismatch fails the build.

## Rules
- Boot 4: use `@MockitoBean` / `@MockitoSpyBean` (not `@MockBean`); Jackson 3 (`tools.jackson`) types in test helpers.
- One behaviour per test; names like `shouldRejectOrderWithoutItems`.
- Tag every test with the US and AC: `@Tag("US-012/AC-03")` or a comment `US-012/AC-03`. The `ac-coverage` gate fails if an AC has no test.
- Error paths are tested, not only the happy path.
- Real databases through Testcontainers when persistence matters; no H2 as a stand-in for the production DB, no `Thread.sleep`, no unexplained `@Disabled`.
- Exception: where Docker is unavailable, H2 in the production database's compatibility mode (for example `MODE=PostgreSQL`) is allowed only if an accepted ADR in `contracts/architecture/adr/` records it. Without such an ADR the rule above applies. Do not use database-specific SQL that H2 cannot run.
- Never skip tests or hooks to make a gate green.
- Isolation: every Spring context gets its own database. With H2 use a unique name per context (`jdbc:h2:mem:${random.uuid};MODE=PostgreSQL` or `spring.datasource.generate-unique-name=true`), never a fixed name with `DB_CLOSE_DELAY=-1`: contexts of different test classes share a JVM, so a fixed name leaks rows and identity sequences between them. Tests must not depend on execution order.
- An ordering test must prove the rule: to tell numeric from text order of ids, use ids that cross a digit boundary (9 and 10) with deterministic setup, not creation order.
- Cover the defaults of generated DTOs: a generated list or optional field can default to `[]` or `null` and break "present only when" rules; assert the real JSON, not the Java object.
- The `ac-coverage` gate reads the story id from the US title and requires the qualified reference (`US-006/AC-01`); a bare `AC-01` does not count.

## Gate
`./mvnw verify` must pass, then `node .harness/gates.mjs`.
