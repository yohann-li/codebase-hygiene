---
name: hygiene-refactor-proposals
description: Recommend which refactoring fits the requirements, including when to keep existing branches. Compare designs from code or metrics, assess a supplied replacement for equivalence and savings, preview patches or apply authorized changes.
---

# React — choose, evaluate, preview or apply a refactoring

For a supplied replacement, check both versions against the original contract on the same inputs. Include a passing case and the boundary most likely to expose a difference. Agreement between components that changed together can hide a contract violation. If a source trace or proof settles the verdict, label it as such and stop after answering the request. Claim execution only for checks with an observed call and result. Give a diff only on request.

When a replacement skips a call, check the exact conditions that permit omission. A predictable result can still require a recorded check. Where reuse is optional, count a fresh check as a potential cost and verify whether either choice violates the contract.

Start from the user's requested behavior and target, whether given as a location, an example or a prior observation. No saved report or other skill is needed.

When optimizing from statistical results or a user observation, match the location, snapshot, scope and counting rule to the current source. Recheck stale or missing scanner results with a compatible tool and settings when feasible. Explain discrepancies. Never substitute a model estimate for a scanner result. Use the current baseline for comparison. If measurements are incomparable, identify the gap and withhold unsupported savings. Check what causes the value and whether a change serves the stated goal. For example, merging repeated checks across a mutating callback can lower a count and reuse a stale decision.

## Choose perspectives for a design decision

Start with what the user needs to fix or make easier. A high count alone does not justify a change. If the code already meets the need, show why on a representative path. Stop once the requested comparison or decision is complete. Honor explicit requests for safe edits.

Choose the perspective that can change the decision. Check effect order for guards, valid states for types and rule ownership for shared behavior. Prefer a local correction when it solves the problem. Introduce a boundary or pattern only when a current requirement would otherwise remain unmet or force coordinated changes. Explain the concrete benefit against the added calls, indirection or maintenance. Recommend one course. Discuss alternatives only when requested or when a real tradeoff affects the choice.

See [perspective selection](references/design-perspectives.md), [conditional examples](references/conditional-logic.md) and [tradeoffs under changing requirements](references/tradeoff-examples.md) for optional detail.

Match verification to the risk. For a data mapping, trace a representative nonzero value through the calculation, a valid zero if supported and an absent key. For dispatch, distinguish selecting a handler from running it. Check which handlers run and whether their errors escape unchanged. Label source predictions and measured results separately.

## Validate and act within scope

1. **Recheck the target.** Inspect current source, local changes, callers and tests. Reproduce the problem when feasible. Record existing failures and the behavior to preserve, including error order, public interfaces and side effects. If the target has moved, locate it again. Do not draft or apply a change while the contract remains unclear.
2. **Reject behavior changes before drafting.** Compare the candidate with the current implementation on ordinary inputs, invalid inputs, simultaneous failures and side effects. Preserve accepted inputs, rejection types and payloads, comparison order, callback counts and exception propagation unless the user explicitly changes that rule. A caveat does not authorize a semantic change. Discard a failing candidate. If no safe change is supported, explain the counterexample and withhold the patch.
3. **Check the exact patch.** Use the smallest change that meets the request. Inspect affected imports and callers. For previews produce a unified diff with real paths, exact source context and correct old and new hunk lengths. Check that it applies to the inspected version using a read-only check when available, or reconstruct both sides and count the hunk lines. Regenerate malformed patches. Specify which artifact passed the check. If transport changes its contents, limit the claim to the representation actually checked. Mechanical application leaves behavior unverified. Stop before writing for previews. For plans alone give steps. If source is missing, identify what is needed.
4. **Respect authorization.** Honor explicit permission already given. If the change requires other files, obtain the missing authority before editing. Never work around the boundary by adding aliases, wrappers or duplicate data. Remove obsolete branches and data within scope. Do not invent unsupported callers to justify a no-op check. Protect unrelated user work, including concurrent changes.
5. **Edit within scope.** Update affected consumers and remove superseded paths together. For a repeated decision, verify all intervening paths, indirect writes and callbacks before reusing a result. Preserve intentional recovery and validation. Do not suppress warnings to make checks pass.
6. **Verify the actual outcome.** Tie each check to the baseline, the proposal or the edited source and to the result actually returned. A passing baseline test provides no evidence that the replacement ran. When reasoning from source, give a decisive trace and a nearby control. Support exhaustive claims with a covering argument or a completed comparison. If an edit was blocked, report what remains untested. After edits inspect the whole diff for unrelated changes, including formatting. Preserve surrounding text and existing user work. Check status, affected imports and relevant project-native tests when available.

For metric-driven work, compare the baseline with the candidate or edited source using the same definition, denominator policy and workload. Label estimates, rejected proposals and observed results separately. If no safe improvement is supported, recommend keeping the existing behavior.

For a proposed simplification, report its benefit even if rejected. Count each `if` and `elif` site once for a branch comparison. Separate static counts from runtime effects.

For example, changing ordered equality checks into dictionary dispatch adds a hashability requirement. A list that previously reached the unknown-method error can now raise TypeError before dispatch. With an unrestricted input use ordered comparisons over handler pairs, invoke only the first matching callback and retain the original rejection. Do not add a second path for unhashable values. A mapping can work when the existing boundary guarantees ordinary strings and preserves the same errors and effects.

After edits report changed files, checks, before/after results, failures and remaining risks. Mark verification incomplete when required checks fail or cannot run. Never reset unrelated work.
