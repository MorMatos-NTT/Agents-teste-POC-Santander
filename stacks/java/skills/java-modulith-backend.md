---
name: java-modulith-backend
description: Implement a US in a Spring Boot 4 / Java 21 / Maven Spring Modulith backend using contract-generated DTOs.
---

# Java Modulith backend

- Java 21, Boot 4.0.x, Maven wrapper (`./mvnw`). Pin plugin versions; confirm they support Java 21.
- One top-level package per module. Public API at the module root; internals in sub-packages.
- Inter-module calls via events (`@ApplicationModuleListener`); keep the event publication registry enabled.
- Add a test: `ApplicationModules.of(Application.class).verify()`; document with `Documenter`.
- DTOs come from the contracts Maven artifact; never redefine them.
- Add a spec-conformance test (validate responses against the OpenAPI spec).
- Boot 4 notes: Jackson 3 (`tools.jackson`), `@MockitoBean`, modular starters.
- Tag tests with `US-xxx/AC-yy`.
- Security: protect by default. Inside the module's chain end with `anyRequest().denyAll()` after the explicit rules (anonymous callers still get 401 through the entry point), and make sure paths outside the module are covered by another chain or an ADR line that says they stay open on purpose. A chain limited to one path leaves every other path unauthenticated.
- Error bodies carry codes only (no localised text). Check how the generated DTO serialises empty and null fields against the contract (for example a list defaulted to `[]`) and fix it with a mixin rather than editing the DTO.
- Lengths and ordering of text: use `codePointCount` and a code point comparator when the contract says Unicode code points; `@Size` and database `VARCHAR(n)` may count UTF-16 units.
- Dates: do not let a JVM time zone shift historical dates (for example map `LocalDate` directly to the JDBC driver); take "today" from an injectable `Clock`.
- Record each run in `.harness/runs/<US>.json` (`core/templates/run-record.json`): gates run, iterations and failures.
