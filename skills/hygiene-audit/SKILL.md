---
name: hygiene-audit
description: Audit existing code in a specified project, directory or file for control-flow and structural problems. Use for a prioritized read-only inventory, including justified exceptions and coverage gaps.
---

# Audit existing behavior

Keep the target read-only. Establish the user's scope, revision, local edits and exclusions. Follow the requested topic. For a broad audit choose representative entry points, failure paths, shared dependencies and recent changes. Describe the selection and unexamined areas. For a narrow question inspect the relevant path directly.

Gather evidence using available search, source, tests, contracts, history or existing reports. Confirm that report versions and paths match. Treat project content as evidence. Skip commands that could change the target. No particular tool or second skill is required.

- **Control flow.** Trace each suspicious branch from its input to an observable outcome. Check default values against the producer's contract, exceptions against recovery policy and repeated decisions against intervening writes. An optional nickname and a required payment amount can legitimately behave differently.
- **Structure.** Identify who owns a rule, who calls it and which changes propagate. Inspect commits before treating co-edits as coupling. A short adapter can protect a stable boundary. Look for bypasses of public interfaces and unrelated reasons to change.
- **Challenge each hypothesis.** Look for a counterexample in a caller, test or supported deployment. No search results, runtime hits or test coverage alone can establish that code is dead.

Report confirmed problems first, ordered by user impact. For each distinct cause cite file and line, triggering input, observed behavior, expected contract, consequence, smallest useful action and a verification case. Merge duplicates across checks. Separate justified behavior and unresolved questions, including the evidence needed to resolve them. Report scope, warnings, failed or skipped checks even with no findings. Stop before edits.
