---
name: hygiene-diff-review
description: Identify failures introduced by a change. Use for staged or unstaged changes, commits, pull requests and comparisons between revisions where the user needs attribution to the change.
---

# React — regression review

When a statistical comparison is available, use it to select a candidate and a control. Match the measurement to the compared revisions. A higher branch count can reflect a new validation rule. Demonstrate a newly failing input before attributing a regression.

Establish which revision is the baseline and which change is under review. Two alternative implementations alone do not establish that a change shipped. Keep the checkout read-only. Do not switch branches, stage files or reset user work. No scan report or companion skill is required.

Choose the perspective from the changed assumption. A new type restriction calls for tracing existing producers, reordered guards call for simultaneous failures, and a new dispatch table calls for checking key semantics and when handlers execute. For example, replacing lazy handlers with a table of evaluated results can charge both providers even when the selected return value is unchanged. A table of callbacks invoking only the selected provider is a useful control. Report only consequences supported by the revision pair.

## Establish the comparison

- For a PR, compare the proposed tip to its merge base with the target. For explicit revisions honor the requested pair. Read files at those revisions rather than assuming the checkout represents them.
- For staged changes compare HEAD with the index and inspect the staged content. For unstaged tracked changes compare the index with the working tree. For all pending changes inspect both layers and untracked files, keeping unrelated edits separate. Account for renames.
- If only a patch or one side is available, state exactly what can be compared. Do not infer a measured delta from one snapshot. Use existing reports only with matching versions, paths and settings. Equal totals may hide one addition and one removal.

## Prove attribution

For each suspected regression, compare the triggering input and a nearby ordinary input through the same operation in both revisions. Vary the suspected cause while keeping the caller and other conditions fixed. Report what changed and what still works, including effects. A passing example in an unrelated function cannot bound the impact. If the change breaks every supported input or a control is unavailable, explain why.

Trace the changed behavior through callers, contracts and tests. Check error propagation, defaults, evaluation order, writes between decisions, changed imports and consumers outside the diff where authorized. A moved guard may be unchanged. A new caller can expose an old failure.

Keep the comparison tied to the reviewed artifacts. If inspection settles attribution, label the outcomes as predictions, give a regression assertion and stop there. Rewriting both versions in a different implementation can introduce different behavior and cannot verify the reviewed change.

When execution is requested or necessary, check the actual revisions within the read-only boundary when possible. For each run cite the operation, the artifact it exercised and the returned observation. If only a separate model ran, identify the narrower question it answered. If there is no corresponding result in the tool history, leave execution unverified.

Lead with confirmed regressions ordered by impact. Cite a changed path and line, the triggering scenario, previous and current outcomes, consequence, minimal correction and a verification case. Separate pre-existing issues, improvements and uncertainties. If none are confirmed, say so and report coverage, warnings, unreviewed areas and skipped checks. Stop without editing.
