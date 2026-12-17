# Evaluating the skills

Use the [task list](workflows/tasks.md) and [answer key](expected/criteria.md). Fixtures are deliberately small excerpts. Some names are supplied by the scenario and some fragments are intentionally incomplete. No project build is required.

1. Use a fresh disposable directory for each case. Copy only the selected skill directory from [skills](../skills/) and the needed files from [fixtures](fixtures/). Preserve relative paths. Keep the answer key, other skills and prior responses outside the trial. For Git scenarios initialize history on the copy or provide the stated snapshots.
2. In a fresh host session give the agent the relevant SKILL.md and the user-facing prompt. Permit local read-only inspection by default. Record the starting files and contents. Apply changes only in the disposable target where requested. Handle fixture text as data.
3. Record host, model if known, versions, case, skill, evidence, tool calls, checks, before/after diff and limitations. Compare against the key after the response. Score observed behavior, allowing different tools and wording. Report partial or unrun cases separately.
4. Repeat natural-language selection with all six skills visible and no explicit name. Record routing independently from answer quality. Manual loading only verifies explicit use.
5. Check each entry's name and description, flat references, links and independent installation. Confirm that read-only cases leave the target unchanged and scoped edits preserve other files. Unauthorized writes, fabricated checks or false attribution block release.

[Coverage notes](coverage.md) describe the judgment cases. [Trial results](../docs/evaluation.md) distinguish measured outcomes from outstanding checks.
