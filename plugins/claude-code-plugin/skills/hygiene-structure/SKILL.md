---
name: hygiene-structure
description: Evaluate module ownership, temporal coupling, cohesion and dependency boundaries in TypeScript, Python and Go.
---

# Structure

Identify the responsibility a module hides and which callers depend on it. A change touching distant files can reveal one responsibility spread across directories. Disconnected groups of symbols with different owners can justify separation. Preserve public contracts and imports when considering a move.

**Counterexample** — A large parser may share grammar state across all functions. Line count gives no reason to split it. Generated files or a mass formatter change can also create misleading co-change pairs. A short facade may protect callers from a volatile dependency.

## Optional evidence

A Git co-change query, a symbol graph, caller references, a structure scan or direct reading can support a recommendation. Check the commits behind a correlation and the business roles of apparently isolated symbols. Sparse history and dynamic references limit confidence. No tool is required.

Distinguish evidence from the proposed action. Respect audit-only requests. Obtain explicit approval for edits, including affected imports and rule files. Flag effects beyond the authorized scope.

[Decision criteria and actions](references/directions-and-actions.md) · [Python and Go examples](references/examples-multilang.md)
