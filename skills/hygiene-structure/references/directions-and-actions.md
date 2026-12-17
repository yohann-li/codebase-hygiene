# Structural decisions

## Decision criteria

Trace a representative use case from its entry point to the data or invariant it owns. Identify what callers would need to know after a move. A deep import can bypass an owner even in a small project. A long relative path within the same owner may be harmless.

Inspect actual diffs for co-change. Record the window, paired changes and totals for each file. A rare file edited three times with a central module edited a hundred times offers weak evidence for a move. With shallow history, prefer direct dependency and ownership evidence.

Compare public interfaces, shared state, connected symbol groups, tests and independent reasons to change. Include exports, registration, configuration references and dynamic loading. No textual callers alone cannot prove a module is unused.

## Tiers and actions

Tier A requires a verified contract and a bounded change with known consumers. Tier B requires more evidence before moving. Tier C preserves a cohesive module or intentional boundary. For actionable issues select one primary action. State the unknowns when a decision would be premature.

| Action | When it helps | Check before recommending |
| --- | --- | --- |
| CO_LOCATE_BY_CHANGE | One feature routinely forces related edits in separate places. | Verify a shared responsibility and rule out mechanical edits. |
| DISSOLVE_DUMPING_GROUND | Unrelated exports in a catch-all file belong to different callers. | Identify an owner for each export and shared invariants. |
| SPLIT_BY_COHESION | Independent symbol groups evolve for different reasons. | Ensure hidden shared state or ordering would not leak into callers. |
| MERGE_SHALLOW_FILES | A forwarding layer adds navigation cost without protecting a contract. | Look for a stable public surface, dependency isolation and test seams. |
| ENCAPSULATE_BOUNDARY | Consumers depend on private data or form an actual cycle. | Show the affected edges and the direction after the change. |
| RENAME_TO_DOMAIN | The current name misleads callers about responsibility. | Trace imports, registration strings and case-sensitive paths. |

Plan moves separately from logic changes. Verify all affected imports and exercise consumers through the public interface.
