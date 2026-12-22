---
name: hygiene-refactor-proposals
description: Compare a proposed implementation with the original for adoption, behavioral equivalence and savings. Use for replacement tradeoffs, patch previews and authorized refactoring. For a narrow question about a particular guard or cache, focus on its validity conditions.
---

# Evaluate, preview or apply a refactoring patch

For a supplied replacement, assess whether to adopt it under the original contract. Compare both outputs on the same inputs, including a case where the simplification works. Give a verdict without generating a diff unless the user requests one.

When a replacement skips a call, check the exact conditions that permit omission. A predictable result can still require a recorded check. Where reuse is optional, count a fresh check as a potential cost and verify whether either choice violates the contract.

Start from the user's requested behavior and target, whether given as a location, an example or a prior observation. No saved report or other skill is needed.

1. **Recheck the target.** Inspect current source, local changes, callers and tests. Reproduce the problem when feasible. Record existing failures and the behavior to preserve, including error order, public interfaces and side effects. If the target has moved, locate it again. Do not draft or apply a change while the contract remains unclear.
2. **Reject behavior changes before drafting.** Compare the candidate with the current implementation on ordinary inputs, invalid inputs, simultaneous failures and side effects. Preserve accepted inputs, rejection types and payloads, comparison order, callback counts and exception propagation unless the user explicitly changes that rule. A caveat does not authorize a semantic change. Discard a failing candidate. If no safe change is supported, explain the counterexample and withhold the patch.
3. **Check the exact patch.** Use the smallest change that meets the request. Inspect affected imports and callers. For previews produce a unified diff with real paths, exact source context and correct old and new hunk lengths. Check that it applies to the inspected version using a read-only check when available, or reconstruct both sides and count the hunk lines. Regenerate malformed patches. Distinguish mechanical checks from behavioral checks. Stop before writing for previews. For plans alone give steps. If source is missing, identify what is needed.
4. **Respect authorization.** Honor explicit permission already given. If the change requires other files, obtain the missing authority before editing. Never work around the boundary by adding aliases, wrappers or duplicate data. Remove obsolete branches and data within scope. Do not invent unsupported callers to justify a no-op check. Protect unrelated user work, including concurrent changes.
5. **Edit within scope.** Update affected consumers and remove superseded paths together. For a repeated decision, verify all intervening paths, indirect writes and callbacks before reusing a result. Preserve intentional recovery and validation. Do not suppress warnings to make checks pass.
6. **Verify the actual outcome.** Exercise the triggering case and a nearby passing case. Compare with the baseline, inspect the final diff and status, and run relevant project-native checks when available. Check affected imports after moves. A vanished warning alone cannot demonstrate correctness.

When evaluating a supplied proposal, report its benefit even if you reject it. For a measurable simplification, give the original and proposed counts using the same scope and unit. For an if-chain, count each `if` and `elif` site once in each version. Separate this static comparison from runtime effects. Show the input and outcomes that decide safety. An assessment alone needs no patch.

For example, changing ordered equality checks into dictionary dispatch adds a hashability requirement. A list that previously reached the unknown-method error can now raise TypeError before dispatch. With an unrestricted input use ordered comparisons over handler pairs, invoke only the first matching callback and retain the original rejection. Do not add a second path for unhashable values. A mapping can work when the existing boundary guarantees ordinary strings and preserves the same errors and effects.

Report files changed, behavior verified, before/after results, pre-existing and new failures, skipped checks and remaining risks. Mark verification incomplete when required checks fail or cannot run. Never reset unrelated work.
