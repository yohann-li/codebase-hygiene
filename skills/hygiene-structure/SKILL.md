---
name: hygiene-structure
description: Evaluate module ownership, cohesion, coupling, boundary violations and proposed file moves. Use to decide whether to split, merge, rename or retain code.
---

# Structure

Identify the responsibility a module hides, who uses it and which changes force coordination. Trace public entry points, imports and actual references. Inspect representative commits if history exists. Separate functional changes from formatting, generated code and bulk moves. If history is sparse or imports are dynamic, describe the uncertainty.

Use [decision criteria and actions](references/directions-and-actions.md) and [multi-language examples](references/examples-multilang.md) as needed. No specific tool or other skill is required.

For each proposal show the current and proposed dependency directions, evidence of ownership, affected paths and consumers, tradeoffs and a validation plan. Test a counterexample such as a narrow facade shielding a volatile dependency. Preserving a boundary is a valid outcome. Keep assessment read-only and do not assume authorization for edits.
