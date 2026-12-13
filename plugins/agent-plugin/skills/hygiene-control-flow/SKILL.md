---
name: hygiene-control-flow
description: Audit and eliminate accumulated conditional branches, silent fallback defaults, and swallowed exceptions while enforcing Fail Fast entry boundaries.
---

# Hygiene Control-Flow Governance

Use this skill when auditing or cleaning up conditional sprawl (`if`, nested ternaries, `?.`, `??`, default empty containers) or silent `catch` blocks in a codebase.

## Trigger Conditions

Activate this workflow when the user asks to:
- Clean up legacy compatibility branches, stale feature switches, or defensive null checks (`?.`, `??`, `|| []`).
- Enforce Fail Fast contracts and eliminate silent default values or empty `catch` blocks.
- Consolidate repeated `switch` / `if-else` branching on the same discriminant across modules.
- Do **NOT** run this skill in the same PR or batch as `hygiene-structure` directory moves.

## Mandatory Execution Order

Follow these steps strictly in sequence; never skip scanning or verification:

1. **Scan First**: Call `hygiene_scan_control_flow` (or run `npx @hygiene/cli scan --pack control-flow --format json`) on the target paths. Never grep raw `if` statements across the whole repository.
2. **Trace Boundary Before Editing**: For every `??`, `?.`, or defensive `if (!x)` candidate, inspect its upstream callers and `hygiene.config.ts` (`architecture.entryBoundaries`).
   - If the caller or type system already guarantees non-null -> propose `DELETE`.
   - If the value originates from untrusted external input (HTTP, DB, webhook, `process.env`) -> propose `HOIST_TO_BOUNDARY` at the entry Parse layer and Fail Fast.
3. **Present Audit Report & Wait for Approval**: Output a structured report grouped by Tier (`A`, `B`, `C`) with exactly one mutually exclusive action tag per finding. Wait for explicit user confirmation of approved Finding IDs before editing code.
4. **Deterministic First**: Call `hygiene_apply_deterministic` for approved `autofixable: true` findings before writing manual edits.
5. **Scoped Refactoring**: Apply only the approved Finding IDs inside the approved file scope. Remove any dead variables, unused imports, or obsolete tests left behind by deleted branches.
6. **Mandatory Verification**: Call `hygiene_verify` (or `npx @hygiene/cli verify --format json`). Never report completion if typecheck, tests, scope checks, or metric deltas fail.
7. **Lock CI Fitness Rules**: After passing verification, call `hygiene_lock_rules` to generate or update deterministic CI lint/gate rules (`eslint` / `ruff` / `golangci-lint`) so regressions cannot re-enter.

## Non-Negotiable Engineering Guardrails

1. **Prioritize Contract & Data Modeling Over Design Patterns**:
   - Follow the 5-direction priority order: Contract/Boundary -> Data Structures & Types -> Table/Polymorphism -> ACL/Explicit Degrade -> Guard-Clause Flattening.
2. **Enforce Rule of Three**:
   - Never suggest `CONSOLIDATE_POLY` unless `axis-occurrences >= 3` independent files are verified by the clustering output. Duplication is far cheaper than the wrong abstraction.
3. **Zero New Silent Fallbacks**:
   - Never introduce `?? 0`, `|| []`, `opts = {}`, or empty `catch {}` blocks during refactoring.
   - Real business resilience fallbacks must use `EXPLICIT_DEGRADE` with explicit wrapper naming and monitoring/alerting hooks.
4. **Protect Unverified Legacy Fallbacks**:
   - When a legacy branch or fallback lacks runtime coverage/APM evidence (`runtimeHits30d === null` or `undefined`), assign `OBSERVE_FIRST` (instrument and observe) or `QUARANTINE_ACL` (move to `legacyAclDir` with `@legacy-until`) rather than blindly deleting.
5. **Strict Scope Discipline (Uber AutoClean Guardrail)**:
   - Modify only approved findings. Do not opportunistically refactor unrelated functions, rename unrelated symbols, or mix directory restructures (`pack-structure`) into the same batch.
6. **Clean Dead Code After Deletions**:
   - Removing a branch often leaves unused helpers, imports, or legacy test cases; remove those orphaned artifacts in the same approved batch.

## Audit Tiers

- **Tier A (High Confidence, Safe)**: Proven dead by type system or `baseline`, silent empty `catch`, or semantics-preserving guard-clause flattening.
- **Tier B (Verify or Observe)**: Legacy compatibility branches, external field fallbacks, or cross-file polymorphism awaiting human confirmation or runtime evidence.
- **Tier C (Keep)**: Valid core business rules or required entry-boundary validation (only `FLATTEN_ONLY` allowed if deeply nested).

## 9 Mutually Exclusive Action Tags (Quick Reference)

| Action | Disposal Meaning |
| --- | --- |
| `DELETE` | Physically remove dead branch, expired compat check, or guaranteed-redundant fallback. |
| `PROPAGATE_ERROR` | Remove silent `catch` swallowing or rethrow with context. |
| `HOIST_TO_BOUNDARY` | Move external input parsing/validation to `entryBoundaries` and Fail Fast. |
| `MODEL_AS_DATA` | Replace boolean combinations or simple switches with discriminated unions, lookup tables, or Null Object. |
| `CONSOLIDATE_POLY` | Unify `>= 3` cross-file occurrences of the same discriminant axis behind a factory/strategy interface. |
| `QUARANTINE_ACL` | Isolate live dirty compatibility into `legacyAclDir` with `@legacy-until` and tracking ticket. |
| `EXPLICIT_DEGRADE` | Wrap intentional resilience fallback explicitly and attach alert telemetry. |
| `OBSERVE_FIRST` | Instrument unverified high-risk legacy fallback; transition to `DELETE` after 0 hits over `sunsetGraceDays`. |
| `FLATTEN_ONLY` | Keep business rule; flatten via guard clauses, merge identical branches, or extract domain predicates. |

## CLI Fallback (When MCP Is Not Configured)

```bash
npx @hygiene/cli scan --pack control-flow --format json
npx @hygiene/cli apply-deterministic --findings report.json --ids id1,id2
npx @hygiene/cli verify --format json
npx @hygiene/cli lock-rules --findings report.json --apply
```

## Output Format

Present findings as a concise Markdown table before editing:

```markdown
| ID | Tier | Action | Target | Evidence & Rationale |
| --- | --- | --- | --- | --- |
```

## Pre-Edit Verification Checklist

Before applying any code modification, confirm every item below:
- Upstream callers were traced for every `??`, `?.`, or defensive `if` candidate.
- `CONSOLIDATE_POLY` candidates have `axis-occurrences >= 3` independent files.
- Unverified legacy fallbacks default to `OBSERVE_FIRST` or `QUARANTINE_ACL`, never blind `DELETE`.
- Approved Finding IDs belong strictly to `control-flow` (no structure moves mixed in).
- No new silent defaults (`?? 0`, `|| []`, `= {}`) or empty `catch` blocks are introduced.
- Dead helpers, unused imports, and obsolete tests tied to deleted branches are queued for cleanup.

## Progressive References

Load these reference files only when needed for edge cases or multi-language examples:
- Detailed 5 directions, 9 action tags, and decision tree: `references/directions-and-actions.md`
- TypeScript before/after refactoring patterns: `references/examples-typescript.md`
- Python before/after refactoring patterns: `references/examples-python.md`
- Go before/after refactoring patterns: `references/examples-go.md`
- Keep core `SKILL.md` concise; consult references only when ambiguity remains after tracing callers.
