# Statistical analysis report

Use the user's requested format. Omit sections that do not apply.

**View definition** — State object, scope, grouping keys, denominator with scale and aggregation. For a distribution name the sampling unit and percentile convention. Keep these choices with exported results.

| Group | Numerator | Eligible denominator | Result and unit | Valid / excluded observations |
| --- | --- | --- | --- | --- |
| Path or symbol | Count | Population or none | Value or reason unavailable | Counts |

**Comparison across views** — Hold scope and object constant. Identify the changed dimension and show which groups move or tie. Explain one contrast using the original counts. Do not infer a defect from the ranking.

**Scope and coverage** — Identify the revision and local changes, paths, languages, observation window, eligible and analyzed counts, exclusions, sampling and failures.

**Tool results** — Identify the input and the operation that returned each reported measure. Include the tool or report version, effective settings and completion status. Distinguish direct observations, calculated results and manual interpretation. For a cross-check, state what it independently verified and whether it ran.

| Tool and settings | Files analyzed / eligible | Observed result and unit | Evidence or failure |
| --- | --- | --- | --- |
| Tool and parameters | Counts or unknown | Value or unmeasured | File and line, report field or failure reason |

**Comparison** — For analysis, give the population, baseline, distribution and difference in the same units. Include the formula and exclusions. For example, a maximum can stay unchanged even when the median rises. Show the source locations behind the contrast when available.

| Priority and location | Measured evidence | Comparison and reason to inspect |
| --- | --- | --- |
| File, line and symbol | Counts, denominators and units | Peer group, selection rule and relevant caveat |

For a suspected trigger, make the comparison concrete. For example, a parser dropped the last field in a quoted row but retained it in an otherwise identical unquoted row. Comparing two parsers on the quoted row alone leaves the effect of quoting unresolved.

**Limits** — Separate unmeasured items from measured zeroes. Note any unresolved paths, shallow history, missing tools or unverified assumptions and their effect. Stop here for statistics-only requests.

**Value for the question** — For a sample or usefulness review, lead with the decision each measure informs. Show a concrete contrast, the information gained and the limit. For example, two functions can have identical rounding expressions. The match helps find shared code patterns. It cannot establish a shared rounding rule when one contract applies to a subtotal and the other to individual items. If no comparison is possible, say what remains unknown. Stop here for a value review.

**Baseline for optimization** — When requested, connect the scope and method above to each target. For example, “In the supplied checkout.py snapshot, Python AST traversal of submit found four If nodes counting each if and elif once, including nested checks. Two paths check stock. Do they enforce identical rules? This count excludes callees and measures no runtime cost.”

**Next investigation questions** — For a ranking, identify the evidence that would distinguish a real maintenance burden from a legitimate pattern. For example, check whether the same policy drove both edits or a formatter touched both files.

**Incidental findings** — Briefly report a problem already demonstrated during ranking with its trigger, evidence and consequence. Leave a full inventory and repair plan outside a prioritization request.
