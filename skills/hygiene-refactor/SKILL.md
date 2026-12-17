---
name: hygiene-refactor
description: Preview or implement a targeted refactor, including an explicitly requested rule change, then verify behavior and edit scope. Use for concrete changes to identified code.
---

# Refactor within scope

Start from the user's requested behavior and target, whether given as a location, an example or a prior observation. No saved report or other skill is needed.

1. **Recheck the target.** Inspect current source, local changes, callers and tests. Reproduce the problem when feasible. Record existing failures and the behavior to preserve, including error order, public interfaces and side effects. If the target has moved, locate it again. Stop if the proposed change is contradicted by evidence or the contract remains unclear.
2. **Plan the smallest change.** Identify affected files, imports, callers, tests, risks and how to verify them. For preview-only requests give the proposed diff or steps and stop before writing. Do not silently expand a code change into a rule change.
3. **Respect authorization.** Honor explicit permission already given. If editing requires new authority or additional files beyond the approved scope, explain the dependency and ask only for the missing permission before making a partial change. Protect unrelated user work, including concurrent changes.
4. **Edit with host tools.** Separate structural moves from behavior changes so each can be checked. Update affected consumers within scope. For a repeated decision, verify all intervening paths, indirect writes and callbacks before reusing a result. Preserve intentional recovery and validation. Do not suppress warnings to make checks pass.
5. **Verify the actual outcome.** Exercise the triggering case and a nearby passing case. Compare with the baseline, inspect the final diff and status, and run relevant project-native checks when available. Check affected imports after moves. A vanished warning alone cannot demonstrate correctness.

Report files changed, behavior verified, before/after results, pre-existing and new failures, skipped checks and remaining risks. Mark verification incomplete when required checks fail or cannot run. Never reset unrelated work.
