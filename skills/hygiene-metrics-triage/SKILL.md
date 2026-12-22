---
name: hygiene-metrics-triage
description: Measure code and compare distributions, duplication, dependencies, change history or workloads. Use for reproducible statistics, metric usefulness and read-only investigation priorities.
---

# Statistical analysis

Keep the target read-only. Do not change dependencies, source or configuration. Keep reports and caches outside the target. No particular analyzer or companion skill is required.

Identify the evidence available for the requested measure before reporting a number.

- **Direct measurement.** Use a suitable open-source analyzer, language parser or matching machine report. If none is available, give the unmeasured scope and the missing prerequisite. Reading the source, knowing the formula or inferring a value from a related count cannot establish successful analysis or parsing coverage.
- **Derived results.** Complete the calculation before interpreting the result. Use a calculation tool to turn raw observations into the requested groups, counts and final values. Check that its output contains the statistic you intend to report. If calculation is unavailable, identify the gap.
- **Interpretation.** Separate what happened in the observed population from what could happen on different inputs. When using a hypothetical contrast, state the corresponding outcome on the supplied sample first, or identify the missing observation. Exclude rule checkers, violation counts, severity ratings and automated remediation from this workflow. If the only evidence is a list of warnings, report the missing measurements.

Describe each requested view with five independent choices. Identify the object to count, scope or snapshot, grouping keys, denominator and aggregation. Allow multiple values and nested keys such as revision and module. Evaluate the requested combinations from the same underlying observations where possible. Use a raw count without a denominator when requested. State inferred choices and preserve the user's definitions.

For a rate, align numerator and denominator within each group. Include eligible units with zero events. Report a missing or zero denominator as unavailable with the reason. For a distribution, name the observation unit, compute each observation's value before aggregation and show its sample count. Recompute pooled rates from totals. Keep equal-weight means and percentiles separate. Expose excluded units and incompatible combinations instead of silently changing the question.

When comparing views, vary one choice at a time. Show raw counts, denominators, ties and rank changes, including a case where the conclusion stays the same if available. Explain what each view emphasizes and how small groups, filters or weighting affect it. Retain the full view definition for React so that a later measurement is comparable.

For a broad analysis, choose relevant measures of size, complexity, repetition, dependency structure or change frequency. Use [tools and settings](references/tools.md) appropriate to the language. Compare like units within a defined population. Show the distribution or a meaningful baseline, the observed difference, where it occurs and what the data cannot tell us. For example, a function with CCN 6 among peers with median 2 merits a different comparison from one in a group where every function has CCN 6. Neither observation proves a defect.

Start with the user's question, authorized paths, revision and budget. For a diff, separate new behavior from existing hotspots. For a broad review, choose signals that explain where maintenance effort might concentrate. For a specific measurement, honor the requested definition and stop after reporting the results and limitations.

When the user wants to see what the metrics offer, give a small, source-backed sample they can judge on its own. Name the question each metric might answer. If the goal is open, label the assumed use and keep conclusions conditional. Separate accuracy from usefulness. Show what the metric distinguishes compared with a simple baseline or control, where it misleads, and what evidence would change that judgment. Say when it adds little or its value is unknown. Do not infer a need for optimization from interest in the report. Stop before repair advice, proposals or edits.

- Choose comparable units and denominators using [metric definitions](references/metrics.md). Select only relevant measures. Explain exclusions, sampling and how you chose priorities.
- When ranking groups for a planned workload, compare the observed rates with rates weighted by the intended mix. A station with more difficult jobs may look worse overall even when it performs better within every category. Show the denominators, small samples and assumptions. If the future mix is missing, describe how the ranking could change.
- For history and workload questions use version control or deterministic calculations over supplied records. Use one-off calculations to aggregate or compare machine data. Preserve source locations and report how derived values were computed. Keep temporary artifacts outside the target.
- For each measurement, retain the source, tool or report version, effective settings, completion status and eligible versus analyzed units. Match the actual returned values to the answer, including optional percentages and ranks. A result containing two rates does not supply their relative change. Compute it or omit it.
- Check coverage and a representative observation against source. A manual trace is sufficient for a sanity check. Stop when the requested measures are supported. In progress updates and the final answer, describe a separate check as executed only if you can point to its call and returned value.
- Resolve discrepancies before drawing conclusions. Keep the successful calculation distinct from earlier attempts and report any remaining coverage gap. Preserve measured zeros.
- For investigation, follow [signal combinations and counterexamples](references/analysis-patterns.md) into callers, contracts, tests and history. A high rank alone cannot establish a defect. When a pattern suggests a trigger, show an affected example and a comparable case without that trigger. Give the observed outcome for each, including what still works on the suspect path. If the data lacks a control, say what remains unresolved.
- Adapt the [report template](references/report-template.md) to the request. For a shortlist give reproducible locations, limits and the next question that could change the ranking. Stop once the priorities are supported unless the user also requested optimization.

Only when the user also requests a decision or optimization, pass the statistical comparison to React in the response or working context. Tie each observation to a source revision or snapshot, path and symbol, counting rule, measured value and unit, denominator where relevant, comparison and coverage limits. State what needs checking before a change. End measurement here. Keep the baseline available for comparison even when the candidate is rejected.
