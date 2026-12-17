---
name: hygiene-hotspots
description: Prioritize files and functions for maintenance review or measure code hotspots such as branch density, duplication, dependency concentration and change frequency. Use for repository triage or targeted code statistics.
---

# Code hotspots

Keep the target read-only. Do not edit files in the project, install dependencies, change configuration or initiate repairs. This skill runs independently of any particular CLI or other skill.

Start with the user's question, authorized paths, revision and budget. For a diff, separate new behavior from existing hotspots. For a broad review, choose signals that explain where maintenance effort might concentrate. For a specific measurement, honor the requested definition and stop after reporting the results and limitations.

- Choose comparable units and denominators using [metric definitions](references/metrics.md). Select only relevant measures. Explain exclusions, sampling and how you chose priorities.
- Use source, history, existing reports or [optional tools](references/tools.md). When useful, design and run a one-off calculation yourself using available runtimes. Prefer in-memory execution. If permitted, keep temporary files outside the project and clean up only your own artifacts. Never depend on a saved helper from a previous run.
- Cross-check a high value and an ordinary value against source when available. Check parsing failures, double counting and outliers. Correct errors and rerun or narrow the claim. Distinguish zero, unavailable and unmeasured results.
- For investigation, follow [signal combinations and counterexamples](references/analysis-patterns.md) into callers, contracts, tests and history. A high rank alone cannot establish a defect. Look for evidence that would justify keeping the code.
- Adapt the [report template](references/report-template.md) to the request. Give reproducible locations and label unverified assumptions. An empty list of confirmed issues is valid.
