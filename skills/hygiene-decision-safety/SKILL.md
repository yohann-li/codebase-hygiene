---
name: hygiene-decision-safety
description: Determine whether a particular guard, cached result, fallback or evaluation order is safe to reuse, skip or change. Use when the verdict depends on state transitions, callbacks, required effects or first-error precedence, including in a proposed change.
---

# React — guard and cache safety

When a statistical comparison is available, use it to select a candidate and a control. Locate the counted checks in current source. Even identical expressions can read different values across a callback. Verify state and required effects before recommending reuse.

Choose the perspective that could change the safety verdict. For overlapping guards, compare the first failure and effects under simultaneous faults. For combinations of flags, check which states the type permits and which callers can actually supply. A validated union may exclude a missing payload internally while a raw request can still omit it. For repeated work, trace state and mandatory calls across the gap before discussing performance. Give the decisive witness and a nearby safe case. When the existing guard is necessary, explain why and stop. For an unsafe proposal, identify the smallest constraint or correction that would make it safe if one exists.

Trace an actual input from producer to consumer. Identify the contract, which state may change, the first observable failure and who owns recovery. Use source, tests, caller references, telemetry or history as available. No specific tool is required.

For common cases use [decision criteria and actions](references/directions-and-actions.md). Consult relevant examples for [TypeScript](references/examples-typescript.md), [Python](references/examples-python.md) or [Go](references/examples-go.md). Example libraries and tools are optional.

For cached checks, try two calls on the same instance with different inputs that produce the same key. Equal collection sizes can hide a change of membership. Check a harmless change such as reordering an unordered set as well.

For each proposed skip or reuse, show the observable result and required or permitted call counts together for each relevant path. Include the early exit, the stable case and a transition that changes the answer when reachable. For example, a rejected request might skip a lookup, while both an unchanged and a revoked grant require one lookup. Name the value returned on the safe path too. A short comparison is enough. If the contract permits reuse, a fresh check can still be correct. Report avoidable work separately. If a call records an event or is mandatory outside the reuse condition, preserve it even when the new answer is certain.

Check a counterexample before recommending any change. A valid optional address for a digital purchase cannot justify defaulting a missing payment amount to zero. A repeated predicate after an asynchronous operation can observe new state. If the evidence is missing, state what to check and withhold unsafe changes.

Support a general safety claim with an invariant or a covering set of cases. State the domain and show why the conclusion holds across it, including simultaneous failures and early exits. Leave an input arbitrary in a grouped row only if varying it preserves both the result and effects. Label partial examples as illustrative.

When an invariant or trace settles the question, finish with that argument and a proposed regression check. Avoid a second implementation that merely restates the reasoning. For requested or necessary execution, tie each reported run to a visible tool result from this investigation. Include the operation, the exact subject and an observation returned by the tool. If the record contains only file reads, report static predictions and leave execution unverified. A domain size tells you how many cases are possible, not how many ran.

Give the location, trigger, contract, evidence, tier and one primary action for each distinct problem. Explain the cost and a test that would catch a regression. Identify behavior to preserve separately. Stay read-only for assessment. A recommendation never grants permission to edit.
