# Choosing comparable measures

Use the user's definition first. Record the population, unit and denominator before computing ratios. Compare like languages, scopes, revisions and analyzer settings. Deduplicate overlapping roots. Separate generated code, tests, vendored files and declarations when they would skew comparisons. Explain the choice.

| Measure | How to measure | Check before interpreting |
| --- | --- | --- |
| File size | Count physical lines containing code, excluding blanks and comment-only lines. | Identify the tokenizer or use the tool's documented NLOC convention. |
| Function size | Measure code lines within each function range. | Say how nested declarations are treated. Overlapping ranges cannot be summed. |
| Cyclomatic complexity | Use a named analyzer's per-function CCN and record its version and options. | Token estimates and branch counts have different meanings. |
| Maximum nesting | Track control-flow depth within each function, resetting at nested functions. | Declare how loops, catches, switch cases and else-if chains count. |
| Duplication | Use the clone detector's reported percentage and thresholds. | When computing coverage yourself, union overlapping spans on both sides before dividing by eligible lines. |
| Repeated conditions | Group predicates within a function under a stated normalization. Count occurrences beyond the first per group. | Same spelling can refer to different bindings, times or objects. |
| Fan-in | Count distinct internal files directly depending on a file. | A scoped graph misses external callers. Symbol references can overcount files. |
| Fan-out | Count distinct internal files directly depended on, excluding self. | Resolve aliases, distinguish type-only and dynamic edges and list unresolved imports. |
| Cohesion | Inspect groups of symbols connected by shared state or references. | Describe the relation. Missing symbols do not imply a cohesive module. |
| Cross-module references | Count distinct outgoing edges across declared boundaries. | State the package or domain ownership rule. Mark unknown owners separately. |
| Change frequency | Count distinct commits touching each file in the same window. | State merge, rename and bulk-change handling. Check history depth. |
| Co-change | Count shared commits for a file pair. Show both file totals and any normalization. | Three shared changes out of three and out of a hundred tell different stories. |

## What does “if/else percentage” mean?

For **line share**, count distinct code lines containing an if or else keyword divided by code lines. For **statement share**, count if statements divided by executable statements under a stated syntax rule. An else-if counts as another if, a plain else adds none. A language with elif may require explicit handling. A same-line chain can contribute one line and several decisions.

Exclude comments and string contents using language-aware parsing. A text search can suggest candidates but cannot establish an exact syntax count. Report raw counts alongside the percentage. An empty denominator has no percentage. When aggregating across files use the sum of numerators over the sum of denominators unless the user asks for a mean of file ratios.
