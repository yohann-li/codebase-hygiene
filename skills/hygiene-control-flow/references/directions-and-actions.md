# Four control-flow checks

## Decision criteria

1. **Compatibility and reachability.** Trace old schemas, version checks, environment flags, migrations and registration tables, including dispatch without a branch. Who still produces this input? Verify support dates, offline users and stored data. No hits in a short window cannot establish removal safety. When a contract explicitly drops support, check that obsolete paths and callers disappear together.
2. **Repeated decisions.** Compare identity, meaning and effective time. Trace every intervening path, direct and indirect writes, aliases, callbacks, async gaps and reads of external state. Include predicate side effects. If a write is intentional, retain reevaluation. If any relevant path is unknown, withhold caching, hoisting and consolidation. For fixed state, consider selecting behavior once while executing each effect at its original time.
3. **Complex branches.** Separate ordered steps from independently varying behavior. Compare a local extraction, a data mapping and explicit dispatch against an actual change. Preserve first-error precedence, short-circuiting, evaluation count and cleanup. A multi-step authorization check may need its order. Verify comments and string literals are excluded before comparing real decision sites.
4. **Fallback and recovery.** Follow defaults, truthiness, destructuring, ignored errors and exception handlers through to consumers. Distinguish absent, zero, empty and failed. Check whether recovery is intentional, observable and bounded. A missing optional nickname can be valid. A failed lookup must not silently become a successful empty result if its contract requires failure.

## Tiers and actions

Tier A means the contract and counterexample checks support a specific change. Tier B means significant uncertainty remains. Tier C means keep the behavior. None grants write access. Select one primary action per issue, or keep a justified behavior without forcing a change.

| Action | Evidence needed |
| --- | --- |
| DELETE | Every supported path makes the guard redundant or the old contract has conclusively ended. |
| PROPAGATE_ERROR | Local recovery cannot fulfill the caller's contract. Preserve context and the original cause. |
| HOIST_TO_BOUNDARY | Untrusted input can be validated once at a proven common boundary. Check alternative entry points. |
| MODEL_AS_DATA | A finite mapping preserves all cases, defaults and evaluation timing. Never eagerly evaluate effectful branches. |
| CONSOLIDATE_POLY | The same decision controls related behaviors that must change together. Verify actual independent sites and a missed or costly coordinated change. |
| EXPLICIT_DEGRADE | The product specifies a recovery value, visibility and retry or expiry policy. |
| OBSERVE_FIRST | Consumers, execution paths or operational evidence remain unknown. Name the missing evidence. |
| FLATTEN_ONLY | A simpler layout preserves domain rules, error order, cleanup and side effects. |
