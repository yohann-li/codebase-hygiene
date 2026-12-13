---
name: hygiene-structure
description: Audit and govern physical directory structure, temporal coupling, dumping-ground files, module boundaries, and cohesion-based file splitting/merging.
---

# Hygiene Structure Governance

Use this skill when reorganizing directories, breaking dependency cycles, dissolving `utils`/`helpers`/`common` dumping grounds, or splitting/merging modules based on objective engineering evidence.

## Strict Serialization Rule

**NEVER mix `hygiene-structure` changes with `hygiene-control-flow` logic edits in the same PR or verification batch.**
Complete, verify, and merge structural moves/splits first before running control-flow refactoring.

## Trigger Conditions

Activate this workflow when the user asks to:
- Align top-level folders with `architecture.style` (e.g., `feature-sliced`, `ddd`) instead of horizontal technical layers.
- Dissolve bloated `utils` / `helpers` / `common` dumping-ground files into caller domains.
- Eliminate circular dependencies, orphan files, or deep relative imports penetrating module internals.
- Split multi-responsibility god files or merge over-fragmented single-caller shallow modules.

## Mandatory Execution Order

Follow these steps strictly in sequence:

1. **Scan First**: Call `hygiene_scan_structure` (or run `npx @hygiene/cli scan --pack structure --format json`) to collect `ls-lint` violations, Git co-change pairs, dependency cycles/boundary violations, dumping-ground files, and symbol connectivity graphs.
2. **Require Objective Evidence**: Never propose moving, splitting, or merging files based on aesthetics or raw line counts alone. Every recommendation must cite scanner evidence (co-change score, dependency violation, export fan-out, or disconnected symbol components).
3. **Present Audit Report & Wait for Approval**: Group findings by Tier (`A`, `B`, `C`) and assign exactly one mutually exclusive action tag. Wait for explicit user confirmation of approved Finding IDs before modifying files.
4. **Deterministic Moves First**: Call `hygiene_apply_deterministic` for `autofixable: true` moves/renames so TypeScript (`ts-morph`) or LSP rewrites all imports losslessly across the repository.
5. **Apply Scoped Structural Refactors**: Execute remaining approved boundary encapsulations, dumping-ground dissolutions, or cohesion splits within the approved file scope.
6. **Mandatory Verification**: Call `hygiene_verify` (or `npx @hygiene/cli verify --format json`). Confirm zero broken imports, passing typecheck/tests, and non-regressing dependency violations.
7. **Lock CI Fitness Rules**: Call `hygiene_lock_rules` to enforce directory naming (`ls-lint`) and module boundary rules (`dependency-cruiser` / `tach` / `depguard`) in CI.

## Non-Negotiable Engineering Guardrails

1. **Anti-File-itis (No Line-Count-Only Splitting)**:
   - Never propose `SPLIT_BY_COHESION` solely because a file has many lines.
   - A split requires proof of `disconnected-components >= 2` in the symbol graph or independent Git co-change clusters.
2. **Shared Promotion Threshold (>= 3 Domains)**:
   - Respect `architecture.sharedThreshold` (default `3`). Code used by only 1 or 2 domains must live inside its primary domain or caller directory, never in global `shared/`.
3. **Dissolve Dumping Grounds by Caller Ownership**:
   - Do not rename `utils.ts` to `misc.ts`. Inspect callers via symbol references and move each function into the business domain that owns it.
4. **Enforce Information Hiding**:
   - Eliminate cross-module deep relative imports (`../../other/internal/...`) by exposing an explicit module facade (`index.ts` / public API) and banning internal penetration.
5. **Merge Over-Fragmented Shallow Modules**:
   - When a tiny wrapper file has a single export and a single external caller with no independent reuse value, recommend `MERGE_SHALLOW_FILES` to reduce jump-around cognitive load.
6. **Preserve Behavior During Structure Passes**:
   - Do not rewrite conditional branches, add error handling, or change runtime semantics during a structure batch.

## Audit Tiers

- **Tier A (High Confidence, Safe)**: Lossless domain renames or dead orphan boundary cleanups backed by deterministic tooling.
- **Tier B (Verify Before Moving)**: Co-location by co-change, dumping-ground dissolution, cohesion splits, shallow merges, and cycle breaking.
- **Tier C (Keep)**: Cohesive deep modules or intentional architectural facades.

## 6 Mutually Exclusive Action Tags (Quick Reference)

| Action | Trigger Evidence |
| --- | --- |
| `CO_LOCATE_BY_CHANGE` | Cross-directory pair with `sharedCommits >= 3` and `coChangeScore >= 0.5`, or premature `shared/` module. |
| `DISSOLVE_DUMPING_GROUND` | `utils`/`helpers`/`common` file with high export fan-out and low intra-file cohesion. |
| `SPLIT_BY_COHESION` | God file with `disconnected-components >= 2` or independent Git co-change clusters. |
| `MERGE_SHALLOW_FILES` | Tiny single-export wrapper (`<= 25` lines) referenced by exactly `1` external caller. |
| `ENCAPSULATE_BOUNDARY` | Circular dependency, deep relative import (`../../`), or internal penetration. |
| `RENAME_TO_DOMAIN` | Filename violates `ls-lint` convention or contradicts exported domain responsibility. |

## CLI Fallback (When MCP Is Not Configured)

```bash
npx @hygiene/cli scan --pack structure --format json
npx @hygiene/cli apply-deterministic --findings report.json --ids id1,id2
npx @hygiene/cli verify --format json
npx @hygiene/cli lock-rules --findings report.json --apply
```

## Output Format

Present findings as a concise Markdown table before editing:

```markdown
| ID | Tier | Action | Target | Objective Evidence |
| --- | --- | --- | --- | --- |
```

## Pre-Edit Verification Checklist

Before moving, splitting, or merging any file, confirm every item below:
- No `hygiene-control-flow` logic edits are mixed into this PR or verification batch.
- Every `SPLIT_BY_COHESION` finding includes `disconnected-components >= 2` or co-change separation evidence.
- Any module placed in `shared/` is referenced by `>= architecture.sharedThreshold` (default `3`) independent domains.
- Dumping-ground functions (`utils` / `helpers` / `common`) are routed to their caller business domains, not renamed.
- Cross-module relative imports (`../../other/internal/...`) are replaced by explicit public module facades.
- File moves/renames run through `hygiene_apply_deterministic` first to preserve all imports losslessly.

## Progressive References

Load `references/directions-and-actions.md` when reviewing detailed criteria for the 5 structure directions, 6 action tags, or anti-file-itis thresholds, and `references/examples-multilang.md` for Python and Go boundary/split examples.

## Post-Edit Verification Reminder

Always run `hygiene_verify` immediately after structural moves and follow with `hygiene_lock_rules` to persist boundary checks in CI.
