---
name: hygiene-decision-safety
description: Judge whether a specific check, cached decision, fallback or evaluation order stays valid across calls, state changes or callbacks. Use when that safety question drives a proposal decision. Account for required effects and first-error precedence.
---

# Guard and cache safety

Trace an actual input from producer to consumer. Identify the contract, which state may change, the first observable failure and who owns recovery. Use source, tests, caller references, telemetry or history as available. No specific tool is required.

For common cases use [decision criteria and actions](references/directions-and-actions.md). Consult relevant examples for [TypeScript](references/examples-typescript.md), [Python](references/examples-python.md) or [Go](references/examples-go.md). Example libraries and tools are optional.

For cached checks, try two calls on the same instance with different inputs that produce the same key. Equal collection sizes can hide a change of membership. Check a harmless change such as reordering an unordered set as well.

For each reuse rule, compare the required result and the permitted call counts separately. Check both a stable result and a transition whose new result is predictable. If the contract permits reuse, a fresh check can still be correct. Report avoidable work separately. If a call records an event or is mandatory outside the reuse condition, preserve it even when the new answer is certain.

Check a counterexample before recommending any change. A valid optional address for a digital purchase cannot justify defaulting a missing payment amount to zero. A repeated predicate after an asynchronous operation can observe new state. If the evidence is missing, state what to check and withhold unsafe changes.

When claiming complete coverage, define the input domain and check that the union of the cases covers it. A grouped row can leave an input arbitrary only if varying it preserves the result and observable effects. Include simultaneous failures and early exits. Label a partial table as illustrative and distinguish proposed checks from executed tests.

Give the location, trigger, contract, evidence, tier and one primary action for each distinct problem. Explain the cost and a test that would catch a regression. Identify behavior to preserve separately. Stay read-only for assessment. A recommendation never grants permission to edit.
