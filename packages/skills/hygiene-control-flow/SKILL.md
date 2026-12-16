---
name: hygiene-control-flow
description: Assess defensive branches, repeated decisions, legacy fallbacks and swallowed errors in TypeScript, Python and Go.
---

# Control flow

Identify the contract that makes a branch necessary. A caller that guarantees a parsed value can justify removing an internal default. Missing runtime data leaves the question open. For a swallowed failure, establish whether callers expect propagation, retry or an explicit degraded result. Preserve observable side effects and the order of evaluation.

**Counterexample** — An optional shipping address can be valid for digital goods. Replacing that branch with an unconditional assertion would break a supported checkout. A default currency on an unvalidated payment request can instead hide malformed input.

## Optional evidence

Source, tests, contracts, telemetry and history can answer different questions. A caller query can identify a boundary. A control-flow scan can locate repeated discriminants. Check whether the axis really has the same meaning in at least three independent files before proposing a common strategy. An edit preview describes a possible change. No tool is required.

Separate observations from recommendations. Respect audit-only requests. Obtain explicit approval before changing source or rules and stay within the authorized files. Report uncertainty and any unchecked assumptions.

[Decision criteria and actions](references/directions-and-actions.md) · [TypeScript](references/examples-typescript.md) · [Python](references/examples-python.md) · [Go](references/examples-go.md)
