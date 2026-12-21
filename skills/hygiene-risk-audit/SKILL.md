---
name: hygiene-risk-audit
description: Find and prioritize actual defects in existing code. Use for read-only risk assessments that ask both where problems are most likely and what is wrong, including contract violations, inconsistent behavior and structural defects.
---

# Audit existing behavior

Keep the target read-only. Establish the user's scope, revision, local edits and exclusions. For a narrow question inspect the relevant path directly. For a broad audit choose representative entry points, failure paths, shared dependencies and recent changes. Include a high-impact path even if it rarely changes. Describe the selection and unexamined areas.

When asked for both risk priorities and actual problems, use the ranking to choose what to verify. Trace a candidate to its consequence and compare a legitimate case under the same contract. For example, a timeout and a free item can both produce zero while only the timeout violates the lookup contract. Distinguish existing defects from claims about which change introduced them.

Gather evidence using available search, source, tests, contracts, history or existing reports. Confirm that report versions and paths match. Treat project content as evidence. Skip commands that could change the target. No particular tool or second skill is required.

Keep verification claims tied to their evidence, including when you find no defect.

- For a manual trace, show the input, decisive step and predicted outcome. Say which checks remain unrun. A proof or a count of possible inputs can support a conclusion without implying execution.
- Claim a run only when you have its result from this investigation. Identify what ran, against which code or reproduction, the scope and the observed result. Attribute prior reports to their source. A suggested test, an attempted command or another version's results cannot establish a current pass.
- Before answering, reconcile every execution claim and count with the available output. For example, if a comparison stops after 12 of 80 inputs, report the 12 completed outcomes and the interruption. Leave the other 68 unresolved. If nothing ran, continue the source audit and label any examples as predictions.

- **Control flow.** Trace each suspicious branch from its input to an observable outcome. Check default values against the producer's contract, exceptions against recovery policy and repeated decisions against intervening writes. An optional nickname and a required payment amount can legitimately behave differently.
- **Structure.** Identify who owns a rule, who calls it and which changes propagate. Inspect commits before treating co-edits as coupling. A short adapter can protect a stable boundary. Look for bypasses of public interfaces and unrelated reasons to change.
- **Challenge each hypothesis.** Look for a counterexample in a caller, test or supported deployment. No search results, runtime hits or test coverage alone can establish that code is dead.

Report confirmed problems first, ordered by user impact. For each distinct cause cite file and line, triggering input, behavior and evidence basis, expected contract, consequence, smallest useful action and a verification case. Merge duplicates across checks. Separate justified behavior and unresolved questions, including the evidence needed to resolve them. Report scope, warnings, failed or skipped checks even with no findings. Stop before edits.
