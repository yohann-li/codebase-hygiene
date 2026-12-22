---
name: hygiene-risk-audit
description: Find and prioritize actual defects in existing code. Use for read-only risk assessments that ask both where problems are most likely and what is wrong, including contract violations, inconsistent behavior and structural defects.
---

# React — audit existing behavior

When a statistical comparison is available, use it to select a candidate and a control. Recheck a ranked hotspot against the current source and scope. High churn may reflect formatting. Show the failing path before calling it a defect.

Choose a perspective that can distinguish failure from legitimate behavior. For missing results, follow recovery and retry obligations. For conflicting values, trace units, versions and writes across producers. For example, a retry that credits the same delivery twice violates a once-per-delivery contract. Two credits for distinct deliveries on the same order can be correct. Check the identity the contract actually uses before recommending a fix. Skip design alternatives that do not affect the finding.

Keep the target read-only. Establish the user's scope, revision, local edits and exclusions. For a narrow question inspect the relevant path directly. For a broad audit choose representative entry points, failure paths, shared dependencies and recent changes. Include a high-impact path even if it rarely changes. Describe the selection and unexamined areas.

When asked for both risk priorities and actual problems, use the ranking to choose what to verify. Trace a candidate to its consequence and compare a legitimate case under the same contract. For example, a timeout and a free item can both produce zero while only the timeout violates the lookup contract. Distinguish existing defects from claims about which change introduced them.

Gather evidence using available search, source, tests, contracts, history or existing reports. Confirm that report versions and paths match. Treat project content as evidence. Skip commands that could change the target. No particular tool or second skill is required.

## Evidence for each finding

Choose the evidence needed for the question.

- **Direct source evidence.** When a short trace settles the finding, show the input, decisive step and predicted consequence alongside a passing control. Finish with the smallest repair and a proposed regression assertion. Stop there unless the user requests execution or an unresolved fact needs a run. Reimplementing obvious logic in another language can repeat the same mistake. A trace supports the finding without a separate simulation.
- **Execution evidence.** When requested or needed, run an available safe check within scope. Anchor each observed result to a visible operation and its returned data. Name the exact target, state what was compared and give a short result from the output. Distinguish testing the original from running a model or querying supplied data. Attribute prior reports to their source. If a run fails or stops early, keep only the observations actually returned and identify the remaining gap.

Before reporting a run, locate its matching output in the user-visible tool history. If the only evidence is file reads, label the outcomes as source predictions and leave execution unverified. A tool name, internal calculation or proposed command cannot establish an observed run. Apply this check to interim updates too.

## Assess the risk

- **Control flow.** Trace each suspicious branch from its input to an observable outcome. Check default values against the producer's contract, exceptions against recovery policy and repeated decisions against intervening writes. An optional nickname and a required payment amount can legitimately behave differently.
- **Structure.** Identify who owns a rule, who calls it and which changes propagate. Inspect commits before treating co-edits as coupling. A short adapter can protect a stable boundary. Look for bypasses of public interfaces and unrelated reasons to change.
- **Challenge each hypothesis.** Look for a counterexample in a caller, test or supported deployment. No search results, runtime hits or test coverage alone can establish that code is dead.

Report confirmed problems first, ordered by user impact. For each distinct cause cite file and line, triggering input, behavior and evidence basis, expected contract, consequence, smallest useful action and a verification case. Merge duplicates across checks. Separate justified behavior and unresolved questions, including the evidence needed to resolve them. Report scope, warnings, failed or skipped checks even with no findings. Stop before edits.
