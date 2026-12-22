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

## Combining dimensions

| Choice | Examples | Required distinction |
| --- | --- | --- |
| Object | if and elif sites, calls, distinct callers, code lines, function CCN | Define the unit and the identity used to remove duplicates. |
| Scope | Project, path set, version, Git range, changed lines | Separate full snapshots, touched files and added lines. Compare additions and removals on their own sides of a diff. |
| Group | Function, class, file, directory, module, project, revision or tuples of these | Qualify symbols by path and location. State the ownership map. Keep unassigned rows visible or report exclusions. |
| Denominator | None, code lines, functions, files, commits or another eligible population | State the multiplier and unit. A count per 100 lines is a density. Only a subset divided by its population is a share. |
| Aggregation | Total, pooled rate, mean, median, P90, P99, maximum | Name the sampling unit for a distribution, such as per-file rates within a module. State the quantile convention. |

Keep source identity and ownership on observations. Maintain a separate inventory of eligible units so zero-event groups survive filtering. Assign nested function bodies to the innermost owner for exclusive counts. A class or directory rollup must not count its children twice. Rebuild distinct sets at the requested grain. For example, a file containing five functions still counts once in a directory file denominator. Treat snapshots as separate populations unless the request explicitly pools them.

For a total rate compute the sum of event counts divided by the total eligible population, with the requested scale. For an equal-weight mean, median or percentile compute a value per sampling unit first, including valid zeros. Exclude undefined ratios with a reported count. For example, two files with 2 sites in 4 lines and 0 in 16 have a pooled density of 10 per 100 lines and an equal-file mean of 25. Both answer useful questions. When unspecified, label any chosen convention, such as linear interpolation at index (n − 1) × p on sorted observations. In small groups the upper tail can hinge on a single unit.

Do not invent a denominator or a module mapping. For example, if a change adds a call inside an existing function but no new declarations, calls per new function is undefined. Calls per touched function is a separate request. A per-function maximum cannot be recovered from file totals alone.
