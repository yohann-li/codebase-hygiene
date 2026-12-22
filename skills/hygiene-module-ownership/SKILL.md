---
name: hygiene-module-ownership
description: Decide where code belongs. Use for module boundaries, dependency direction, or whether to move, merge, split or retain an adapter or wrapper, even with one caller. Check which contract the boundary protects.
---

# React — module ownership and boundaries

When a statistical comparison is available, use it to select a candidate and a control. Check the measured files and history window. Frequent joint edits may come from formatting. Look for a shared policy change before recommending a move.

Choose between object responsibility and domain ownership by tracing what changes together. If quote and refund both interpret each carrier's private tariff fields, compare moving those operations behind the carrier interface with keeping the callers responsible. If the same carrier tag also selects a tax rule set by a jurisdiction, show who can change that rule independently. A shared tag alone does not give the carrier ownership of tax policy. For integration code, check which dependency details would escape across the proposed boundary.

For a proposed move, compare what the caller would need to know before and after. A single caller can absorb a pure forwarding function, while inlining a provider adapter may spread error translation into business logic.

Identify the responsibility a module hides, who uses it and which changes force coordination. Trace public entry points, imports and actual references. Inspect representative commits if history exists. Separate functional changes from formatting, generated code and bulk moves. If history is sparse or imports are dynamic, describe the uncertainty.

Use [decision criteria and actions](references/directions-and-actions.md) and [multi-language examples](references/examples-multilang.md) as needed. No specific tool or other skill is required.

Keep an effective boundary when there is no concrete coordination cost or leak. A single trace of the contract it protects can settle that decision. For a justified move, show how dependencies and callers change. Trace both sides of the moved decision through the affected callers and check that an independently owned rule can still vary. Keep assessment read-only and do not assume authorization for edits.
