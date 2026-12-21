---
name: hygiene-metrics-triage
description: Measure code or operational data and rank where to investigate first. Use for counts, percentages, co-change and comparisons across groups or workloads, including when the user asks which area deserves attention and why.
---

# Metrics and investigation priorities

Keep the target read-only. Do not edit files in the project, install dependencies, change configuration or initiate repairs. This skill runs independently of any particular CLI or other skill.

Start with the user's question, authorized paths, revision and budget. For a diff, separate new behavior from existing hotspots. For a broad review, choose signals that explain where maintenance effort might concentrate. For a specific measurement, honor the requested definition and stop after reporting the results and limitations.

- Choose comparable units and denominators using [metric definitions](references/metrics.md). Select only relevant measures. Explain exclusions, sampling and how you chose priorities.
- When ranking groups for a planned workload, compare the observed rates with rates weighted by the intended mix. A station with more difficult jobs may look worse overall even when it performs better within every category. Show the denominators, small samples and assumptions. If the future mix is missing, describe how the ranking could change.
- Use source, history, existing reports or [optional tools](references/tools.md). When useful, design and run a one-off calculation yourself using available runtimes. Prefer in-memory execution. If permitted, keep temporary files outside the project and clean up only your own artifacts. Never depend on a saved helper from a previous run.
- Cross-check a high value and an ordinary value against source when available. Check parsing failures, double counting and outliers. Correct errors and rerun or narrow the claim. Distinguish zero, unavailable and unmeasured results.
- For investigation, follow [signal combinations and counterexamples](references/analysis-patterns.md) into callers, contracts, tests and history. A high rank alone cannot establish a defect. When a pattern suggests a trigger, show an affected example and a comparable case without that trigger. Give the observed outcome for each, including what still works on the suspect path. If the data lacks a control, say what remains unresolved.
- Adapt the [report template](references/report-template.md) to the request. For a shortlist give reproducible locations, limits and the next question that could change the ranking. Stop once the priorities are supported.
