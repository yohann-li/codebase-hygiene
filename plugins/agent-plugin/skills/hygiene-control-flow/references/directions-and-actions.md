# Control-Flow Governance: 5 Directions & 9 Mutually Exclusive Actions

## Audit Tiers

- **Tier A (High Confidence, Safe)**: Proven dead by type system or `baseline`, silent empty `catch`, or semantics-preserving guard-clause flattening.
- **Tier B (Verify or Observe)**: Legacy compatibility branches, external field fallbacks, or cross-file polymorphism awaiting human confirmation or runtime evidence.
- **Tier C (Keep)**: Valid core business rules or required entry-boundary validation (only `FLATTEN_ONLY` allowed if deeply nested).

## Decision tree

Use the directions in priority order. Cite the evidence for the chosen action.

- For defensive checks, trace callers and check `architecture.entryBoundaries`. If callers or types guarantee a valid value, consider `DELETE`. For untrusted HTTP, database, webhook or environment data, prefer `HOIST_TO_BOUNDARY`.
- For legacy compatibility, missing runtime hits (`runtimeHits30d` null or absent) are not proof of dead code. Use `OBSERVE_FIRST` or `QUARANTINE_ACL` until evidence supports removal.
- For swallowed errors, propagate failures unless a documented recovery policy warrants `EXPLICIT_DEGRADE`. Never add silent defaults such as `?? 0`, `|| []`, `opts = {}` or empty catches.
- For repeated decisions, prefer data modeling before abstraction. Require scanner evidence of the same axis in at least three independent files for `CONSOLIDATE_POLY`.
- For valid domain rules, preserve semantics. Only flatten where the nesting warrants it.
- After deletion, clean up orphaned helpers, imports and obsolete tests within the approved scope. Report any required out-of-scope cleanup.

## The 5 Progressive Directions

1. **Direction 1 — Deletion, Contract Enforcement & Boundary Normalization**
   - *Theory*: Parse, don't validate (Alexis King); Define errors out of existence (John Ousterhout); Design by Contract (Bertrand Meyer); Fail Fast (Fowler/Shore); Functional Core, Imperative Shell (Gary Bernhardt).
   - *Action*: Parse untrusted inputs once at `entryBoundaries` (HTTP handlers, DB mappers, webhooks, env loader). Fail Fast on invalid data. Keep core domain functions free of defensive `?.` / `??` / `opts = {}`.

2. **Direction 2 — Data Structures & Type System Absorb Branches**
   - *Theory*: Good Taste (Linus Torvalds); Make illegal states unrepresentable (Yaron Minsky).
   - *Action*: Replace boolean flag combinations (`isLoading && !hasError && data`) with discriminated unions or finite state machines; eliminate boundary special-cases via normalized arrays or sentinels.

3. **Direction 3 — Consolidation, Table-Driven Dispatch & Polymorphism**
   - *Theory*: Table-Driven Methods (McConnell); Nothing is Something (Sandi Metz); Refactoring (Fowler).
   - *Escalation ladder (lightest first)*:
     1. `Record` / `Map` lookup table (`MODEL_AS_DATA`)
     2. Null Object pattern (`MODEL_AS_DATA`)
     3. Strategy / Polymorphic factory (`CONSOLIDATE_POLY`, strictly requires `axis-occurrences >= 3` files)

4. **Direction 4 — Anti-Corruption Layer (ACL), Sunset Tracking & Explicit Degradation**
   - *Theory*: DDD Anti-Corruption Layer (Eric Evans); Seams (Michael Feathers); Release It! Stability Patterns (Michael Nygard).
   - *Action*: Move un-deletable dirty compatibility code into `architecture.legacyAclDir` with `@legacy-until` and tracking ticket; wrap intentional resilience fallbacks with explicit policy helpers and alert telemetry.

5. **Direction 5 — Control-Flow Flattening & Semantic Extraction**
   - *Theory*: Refactoring (Fowler / Kent Beck).
   - *Action*: Keep valid domain rules, flatten deep nesting with early-return guard clauses, merge branches with identical outcomes, and extract named domain predicates.

## 9 Mutually Exclusive Action Tags

| Action | When to Use |
| --- | --- |
| `DELETE` | Dead branch, expired baseline/compat check, or internal redundant fallback whose upstream contract guarantees non-null. |
| `PROPAGATE_ERROR` | Empty `catch {}` or catch block returning fake empty values without ability to recover; remove local catch or rethrow with context. |
| `HOIST_TO_BOUNDARY` | Validation/normalization of external untrusted data buried inside core logic; hoist to entry Parse boundary and Fail Fast. |
| `MODEL_AS_DATA` | Replace boolean combinations, null checks, or simple `switch` mappings with discriminated unions, lookup tables, or Null Object. |
| `CONSOLIDATE_POLY` | Same discriminant axis duplicated across `>= 3` independent files; unify at a single factory/router with strategy interface. |
| `QUARANTINE_ACL` | Required live dirty compatibility; isolate into `legacyAclDir` with `@legacy-until` date, ticket ID, and hit counter. |
| `EXPLICIT_DEGRADE` | Product-defined resilience fallback (e.g., recommendation timeout -> popular list); wrap explicitly and attach monitoring alert. |
| `OBSERVE_FIRST` | High-risk legacy fallback lacking runtime coverage/APM proof; instrument telemetry first, then transition to `DELETE` after 0 hits over `sunsetGraceDays`. |
| `FLATTEN_ONLY` | Valid complex business rule; flatten via guard clauses, merge identical outcomes, or extract intent-revealing predicates. |
