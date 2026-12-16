# Structure Governance: 5 Directions & 6 Mutually Exclusive Actions

## Audit Tiers

- **Tier A (High Confidence, Safe)**: Lossless domain renames or dead orphan boundary cleanups backed by deterministic tooling.
- **Tier B (Verify Before Moving)**: Co-location by co-change, dumping-ground dissolution, cohesion splits, shallow merges, and cycle breaking.
- **Tier C (Keep)**: Cohesive deep modules or intentional architectural facades.

## Decision tree

Require objective scanner evidence for each recommendation. Preserve behavior, imports and public contracts throughout a structure change.

- Check `architecture.style` and trace callers to establish ownership. Use `architecture.sharedThreshold` (default 3 independent domains) for shared code. Keep code below that threshold with its primary domain.
- For distant files, check shared commits and co-change scores before co-locating them. For unrelated exports, route each to its owning domain. Renaming `utils` to `misc` leaves the problem intact.
- For cycles or deep imports, identify the violated boundary and expose a public facade.
- For split candidates, require disconnected symbol components or independent co-change clusters. Reject aesthetics and line count alone. For wrappers, check caller count, exports and independent reuse before merging.
- For naming violations, choose a domain name and preserve all references. Check for broken imports and dependency regressions. Leave conditional logic and error handling unchanged.

## The 5 Directions

1. **Direction 1 — Business Domain Over Technical Layering**
   - *Theory*: Screaming Architecture (Robert C. Martin); Package by Component (Simon Brown).
   - *Smell*: Top-level `controllers/`, `services/`, `hooks/`, `types/` forcing single feature changes across 6+ directories.

2. **Direction 2 — Change Locality & Co-Location**
   - *Theory*: Common Closure Principle (Robert C. Martin); Temporal Coupling (Adam Tornhill); Locality of Behavior (Carson Gross / Kent Dodds).
   - *Smell*: Distant files always committed together (`coChangeScore >= 0.5`), or single-domain helpers prematurely promoted to global `shared/`.

3. **Direction 3 — Dissolve Dumping-Ground Files**
   - *Theory*: Common Reuse Principle (Robert C. Martin).
   - *Smell*: `utils`, `helpers`, `common` files exporting 5+ unrelated functions across multiple domains.

4. **Direction 4 — Information Hiding & Module Boundaries**
   - *Theory*: Information Hiding (David Parnas); Bounded Context (Eric Evans).
   - *Smell*: Circular dependencies, orphan files, or deep relative imports reaching into `internal/` files of sibling modules.

5. **Direction 5 — Split by Cohesion, Reject Mechanical Shredding**
   - *Theory*: Deep Modules vs. Shallow Modules (John Ousterhout).
   - *Smell*: God files containing 2+ disconnected symbol subgraphs, OR tiny single-caller shallow wrappers causing excessive indirection.

## 6 Mutually Exclusive Action Tags

| Action | Trigger Evidence |
| --- | --- |
| `CO_LOCATE_BY_CHANGE` | Cross-directory pair with `sharedCommits >= 3` and `coChangeScore >= 0.5`; also used to sink premature `shared/` code used by `< sharedThreshold` domains. |
| `DISSOLVE_DUMPING_GROUND` | `utils`/`helpers`/`common` file with high export fan-out and low intra-file cohesion; move exports into caller business domains. |
| `SPLIT_BY_COHESION` | Requires `disconnected-components >= 2` or co-change cluster separation (line count alone is rejected by `arbitrateFindings`). |
| `MERGE_SHALLOW_FILES` | Small module (`<= 25` non-empty lines, `1` export) with exactly `1` external caller and no independent reuse boundary. |
| `ENCAPSULATE_BOUNDARY` | Circular dependency, deep relative import (`../../`), or internal penetration; introduce public module facade and break cycles. |
| `RENAME_TO_DOMAIN` | Filename violates `ls-lint` convention or contradicts exported domain responsibility; rename with lossless import rewrites. |
