---
name: hygiene-diff-review
description: Identify failures introduced by a change. Use for staged or unstaged changes, commits, pull requests and comparisons between revisions where the user needs attribution to the change.
---

# Regression review

Establish which revision is the baseline and which change is under review. Two alternative implementations alone do not establish that a change shipped. Keep the checkout read-only. Do not switch branches, stage files or reset user work. No scan report or companion skill is required.

## Establish the comparison

- For a PR, compare the proposed tip to its merge base with the target. For explicit revisions honor the requested pair. Read files at those revisions rather than assuming the checkout represents them.
- For staged changes compare HEAD with the index and inspect the staged content. For unstaged tracked changes compare the index with the working tree. For all pending changes inspect both layers and untracked files, keeping unrelated edits separate. Account for renames.
- If only a patch or one side is available, state exactly what can be compared. Do not infer a measured delta from one snapshot. Use existing reports only with matching versions, paths and settings. Equal totals may hide one addition and one removal.

## Prove attribution

Trace changed inputs through callers, contracts and tests. Compare the same scenario before and after. Check error propagation, defaults, evaluation order, writes between decisions, changed imports and consumers outside the diff where authorized. A moved guard may be unchanged. A new caller can expose an old failure.

Lead with confirmed regressions ordered by impact. Cite a changed path and line, the triggering scenario, previous and current outcomes, consequence, minimal correction and a verification case. Separate pre-existing issues, improvements and uncertainties. If none are confirmed, say so and report coverage, warnings, unreviewed areas and skipped checks. Stop without editing.
