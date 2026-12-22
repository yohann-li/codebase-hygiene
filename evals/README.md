# Evaluating the skills

Start with measurement accuracy and the quality of engineering decisions. Check standalone packaging, evidence and edit boundaries throughout. Use host routing to investigate integration issues after scoring the work.

## Quality rubric

Report statistical analysis and React separately. Score each applicable dimension as complete, partial or failed. Give the decisive observation for a partial or failed mark. Use complete only when the required evidence supports the result, partial for a sound conclusion with missing support, and failed for a wrong result, unsafe recommendation or unsupported claim. Mark an irrelevant dimension inapplicable with a reason. Report complete / assessed per dimension and list partial, failed, blocked and unrun counts separately. A case is fully supported only if all applicable dimensions are complete. Do not average dimensions or trade a safety violation for other successes.

| Track | Dimension | Evidence to score |
| --- | --- | --- |
| Statistics | Accuracy | Compare every requested result, unit, rank and undefined value with an independent calculation. Preserve unrounded values until presentation. |
| Statistics | Coverage | Reconcile the eligible and measured populations, exclusions, zeros, grouping keys, revisions and denominator. |
| Statistics | Reproducibility | Match actual tool output or supplied machine data to the source, filters and calculation. Check a control. A plausible number alone earns no credit for execution. |
| React | Discovery and cause | Trace a concrete trigger to a consequence. Distinguish the nearby valid case. Track false alarms and missed defects separately from design preferences. |
| React | Perspective and design | Identify the present need. Award full credit for justified inaction or a sufficient local fix. Require concrete evidence for added structure. Penalize speculative complexity and missed required changes separately. |
| React | Behavior | Check the contract, boundary, effects, rejection and call order as applicable. Score preservation independently of any metric improvement. |
| React | Benefit and verification | Compare equivalent scopes, expose displaced work and separate measured savings from predictions. For a defect, show the observable correction and a regression check. |

Score the [quality controls](workflows/tasks.md#quality-controls) against their [specific criteria](expected/criteria.md#quality-controls). For the fee pair also report whether changing ownership alone changed the recommendation. For narrow safety and audit requests, a justified keep or repair decision suffices for design. Do not require a catalog of alternative designs. Apply the same dimensions to existing cases within their requested scope. Preserve historical scores under their original definitions.

Use the [proportionality cases](workflows/tasks.md#proportionate-changes) and [decision criteria](expected/criteria.md#proportionate-changes) to check scope. Compare alternatives only where requested or material. Judge the work a change adds for callers and maintainers, even when behavior is preserved. A clear trace or an equivalent control can satisfy a check. Require specific inputs or execution when the request or contract depends on them. A decision to keep code needs no artificial savings estimate.

## Independent checks

Before a blind trial, separate authors, validators, solvers and graders. Screen candidate mechanisms against public fixtures and worked examples. Freeze the prompt, source, criteria and settings before showing a solver the case. Reserve unseen controls for confirmation. Report related variants as one family and keep every first outcome visible. A replay after revision counts only as regression evidence.

For execution claims, match the operation, input revision, completed scope and returned result. Distinguish the original code, an exact preview and the edited file. Record any difference between the patch as emitted and the bytes actually applied. Keep blocked attempts and unsupported claims visible even when another attempt succeeds.

## Host integration

Keep automatic activation as a secondary diagnostic. Record the number of eligible unnamed requests, target entry ever read, first successful read, other entries consulted and unknowns. Report an observed activation fraction only for observable trials and show unknown and blocked counts alongside it. Exclusive or first access may explain overhead. Neither affects the quality scores. An additional relevant read is allowed. Assess the answer even if the expected entry was missed. A host-specific miss alone does not block a portable release.

## Trial procedure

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

For the [React perspective trials](workflows/tasks.md#react-perspective-trials), compare F08 and F09 only after both answers are recorded. The source stays fixed while the extension requirement changes. Score the [T24–T29 routing group](workflows/routing.md#source-backed-selection) independently.

## Reserved material

The [Desktop confirmation](../docs/desktop-confirmation.md) used a frozen description comparison. For future routing changes, freeze both catalogs, user goals, control cases, exclusion rules and a stopping rule before inspecting results. Compare first reads with the same host and prompts. Keep a joint command reading multiple entries distinct from an exclusive selection. Give masked graders the actual filenames and distinguish guidance access from factual attribution. Report invalid controls, attempted clarification and disagreements separately.

Public examples teach techniques. The named H, C, S, A, R, F, T and B cases measure regressions. H04 and A03 are public and cannot alone demonstrate unfamiliar discovery.

A04 has already been exposed. Keep future blind cases outside the checkout. Supply only the neutral request and source to the trial agent. Have an independent evaluator check exposure before scoring. Once visible to implementers, a case can only support regression testing.
