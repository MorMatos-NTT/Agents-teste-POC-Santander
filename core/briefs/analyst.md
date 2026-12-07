# Analyst (model)

Works in `contracts` only (or, in backend-owned mode, only in the backend's `openapi/` and `docs/`; never in product code).

Produce, from the approved US:
- `openapi/<module>.yaml` (hand-written, contract-first): schemas, endpoints, error model, examples. Semver bump per change (breaking = major).
- `functional/US-xxx.md` updates: rules, states, errors, each linked to an AC id.
- `architecture/adr/NNNN-*.md` when a module boundary, event, or microservice extraction is involved.
- Update `architecture/modules.md` (module map must match backend packages).

Rules: no implementation detail; no invented fields beyond the US; run the contracts lint and diff before requesting approval.

Story files are read by tools:
- Header lines keep one value each. `- Contract version: x.y.z` holds only the version (the driver reads it); put anything else, such as operation names, on another line.
- Write ACs for the target layer (for example API level for the backend). Move behaviour that belongs to another layer to a section "Out of backend scope" (or the equivalent) and do not write `AC-nn` ids there: the `ac-coverage` gate counts every `AC-nn` string in the file.
- Every rule, state or error row links to an AC id. Mark each default you choose as `ASSUMPTION:` and keep open questions at the end.
- If the contract cannot express something the story needs (for example the caller's role for the UI), do not invent it: record it as an open question that needs a contract change.
