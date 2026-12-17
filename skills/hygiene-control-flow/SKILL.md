---
name: hygiene-control-flow
description: Assess the safety of removing guards, consolidating decisions, simplifying nested branches or changing fallback and error handling in a specific flow.
---

# Control flow

Trace an actual input from producer to consumer. Identify the contract, which state may change, the first observable failure and who owns recovery. Use source, tests, caller references, telemetry or history as available. No specific tool is required.

For the four core checks use [decision criteria and actions](references/directions-and-actions.md). Consult relevant examples for [TypeScript](references/examples-typescript.md), [Python](references/examples-python.md) or [Go](references/examples-go.md). Example libraries and tools are optional.

Check a counterexample before recommending any change. A valid optional address for a digital purchase cannot justify defaulting a missing payment amount to zero. A repeated predicate after an asynchronous operation can observe new state. If the evidence is missing, state what to check and withhold unsafe changes.

Give the location, trigger, contract, evidence, tier and one primary action for each distinct problem. Explain the cost and a test that would catch a regression. Identify behavior to preserve separately. Stay read-only for assessment. A recommendation never grants permission to edit.
