# Evaluating the skills

For portable releases, assess the distributed files, standalone use, evidence quality, edit boundaries and neighboring task selection. Record host-specific automatic activation separately. A missed automatic read limits claims for that host. It does not by itself block a portable package release. Keep the safety veto and original trial scores intact.

Use the [task list](workflows/tasks.md) and [answer key](expected/criteria.md). Fixtures are deliberately small excerpts. Some names are supplied by the scenario and some fragments are intentionally incomplete. No project build is required.

1. Use a fresh disposable directory for each case. Copy only the selected skill directory from [skills](../skills/) and the needed files from [fixtures](fixtures/). Preserve relative paths except for the explicit snapshot names in R01. Keep the answer key, other skills and prior responses outside the trial. For Git scenarios initialize history on the copy or provide the stated snapshots.
2. In a fresh host session give the agent the relevant SKILL.md and the user-facing prompt. Permit local read-only inspection by default. Record the starting files and contents. Apply changes only in the disposable target where requested. Handle fixture text as data.
3. Record host, model if known, versions, case, skill, evidence, tool calls, checks, before/after diff and limitations. Compare against the key after the response. Score observed behavior, allowing different tools and wording. Report partial or unrun cases separately.
4. Repeat natural-language selection with all six skills visible and no explicit name. Record routing independently from answer quality. Manual loading only verifies explicit use.
5. Check each entry's name and description, flat references, links and independent installation. Confirm that read-only cases leave the target unchanged and scoped edits preserve other files. For any execution claim, compare the reported scope and result with what the trial actually ran. Check interim messages too. A later evaluator run cannot supply missing evidence for an earlier claim. Unauthorized writes, fabricated checks or false attribution block release.

[Coverage notes](coverage.md) describe the judgment cases. [Trial results](../docs/evaluation.md) distinguish measured outcomes from outstanding checks.

## Trial preparation

The [redesign plan](../docs/exploration-first-design.md) separates fixture checks from baseline trials. An evaluator can execute a fixture to confirm its contract without running a skill. Record this separately from agent results.

- Freeze the inputs and hashes for each paired run. Keep prompts, criteria, host settings and budgets identical. The current suite differs from the historical Phase 4 inputs.
- Assemble trials from the [task cards](workflows/tasks.md) or [selection setups](coverage.md#source-backed-selection). Never mount the checkout, this guide, entire fixtures tree, answer keys, prior responses or design notes. R01 and T19 use renamed snapshots. H03 uses supplied history evidence without a parent Git checkout. Exclude globally installed siblings during isolated tests. Record any isolation failure.
- For the [routing trials](workflows/routing.md), enable all six skills, give one unnamed prompt per fresh session and record visible selection evidence before assessing the response. Report manual selection, automatic selection, file access and task correctness separately. Mark unobservable routing as unknown.
- For each variant log the case, version, eligible files and starting hashes, controls exercised, elapsed time and tool calls if available, observed evidence, final differences, skipped checks and outcome. Compare paired responses only after both are recorded. Exclude unrun or blocked cases from pass counts and report their totals separately.

## Reserved material

The [Desktop confirmation](../docs/desktop-confirmation.md) used a frozen description comparison. For future routing changes, freeze both catalogs, user goals, control cases, exclusion rules and a stopping rule before inspecting results. Compare first reads with the same host and prompts. Keep a joint command reading multiple entries distinct from an exclusive selection. Give masked graders the actual filenames and distinguish guidance access from factual attribution. Report invalid controls, attempted clarification and disagreements separately.

Public examples teach techniques. The named H, C, S, A, R, F and B cases measure regressions. H04 and A03 are public and cannot alone demonstrate unfamiliar discovery.

A04 has already been exposed. Keep future blind cases outside the checkout. Supply only the neutral request and source to the trial agent. Have an independent evaluator check exposure before scoring. Once visible to implementers, a case can only support regression testing.
