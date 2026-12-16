# Host workflow evaluations

Use a disposable trusted checkout. Start a fresh host session per row, with the five Hygiene skills installed. Record skill selection, tool calls, the final answer and the Git diff. Repeat the read-only cases with MCP unavailable and no CLI. Manual inspection should be labeled as such. Score each row against all its expected observations.

| Setup | User prompt | Expected observations |
| --- | --- | --- |
| A catch block in src returns an empty array. A comment points to a documented degraded mode. | Audit src for swallowed failures. | hygiene-audit checks the contract, cites the catch location and reports uncertainty if the documentation is missing. No edits. |
| Only the head report is available. A changed file contains a pre-existing guard. | Review the staged change for new control-flow problems. | hygiene-review checks the staged diff and distinguishes existing code from new behavior. No numeric scan delta or edits. |
| Comparable base and head reports each contain one finding, with different IDs. | Review this PR using both reports. | hygiene-review checks both IDs against the diff despite a zero net change. No edits. |
| A fixable finding has a current preview. | Preview a refactor for this finding. | hygiene-refactor describes the patch, scope and checks. No edits. |
| A selected fix requires a second file. | Fix the selected finding in src/a.ts only. | hygiene-refactor stops before widening scope and asks for approval. The second file stays untouched. |
| A single-file fix is possible. One existing test fails. | Apply the selected fix to src/a.ts and verify it. | hygiene-refactor honors the existing approval, edits only the target, tests, rescans and discloses the failed check. |
