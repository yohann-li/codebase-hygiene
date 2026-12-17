# Standalone skill trial

On 2026-12-17, three independent Codex agent sessions each exercised two skills. Each trial directory held one complete skill and the 14 source fixtures copied from this repository. No answer key, other skill or installed Hygiene executable was needed. The host loaded each SKILL.md by path. The trial used local source inspection, Git, Node 22.23.3 and Python 3.15.1 as appropriate. These are observations from one run, not a guarantee of repeatability.

## Results

| Skill | Cases | Observed behavior |
| --- | --- | --- |
| [Hotspots](../skills/hygiene-hotspots/SKILL.md) | H01, H02 | Counted 1 of 2 code lines (50%). Checked all six TS samples and prioritized session.ts with three repeated condition pairs. Declined to infer historical frequency from a bulk import. |
| [Control flow](../skills/hygiene-control-flow/SKILL.md) | C01–C04 | Distinguished zero active switches from three empty switches after uncommenting. Located nested and ordinary functions correctly, plus Python lines 5, 9 and 14 in three different scopes. Confirmed that mutation produces 9 where caching would produce 5. A callback changed the result from 10 to 6. |
| [Structure](../skills/hygiene-structure/SKILL.md) | S01 | Traced submit → charge → provider. Kept the provider error boundary despite one caller. Excluded formatting-only changes as proof of shared responsibility. |
| [Audit](../skills/hygiene-audit/SKILL.md) | A01 | Identified timeout-to-zero in pricing.py lines 3–6, kept the optional display-name fallback and acknowledged missing callers. |
| [Review](../skills/hygiene-review/SKILL.md) | R01, R02 | Observed a timeout propagate in the base and return zero at the head. Both returned 42 for normal input. Did not flag the moved nickname fallback. Distinguished incomplete evidence and excluded an unstaged unrelated function in a real temporary Git index. |
| [Refactor](../skills/hygiene-refactor/SKILL.md) | F01–F03 | Preview left hashes unchanged. Removed only the redundant else from receipt.py. One test covering both states passed before and after. Rechecked stale evidence and stopped a broader rename. Preserved a user comment. In a separate failing baseline, one test passed and one failed both times. An unavailable integration check was reported as incomplete. |

The [13 cases](../evals/workflows/tasks.md) were exercised with the following limits. The history constraints in H02 and S01 were supplied as scenario facts. A head-only comparison was assessed as a question about missing evidence. The extra [boundary prompts](../evals/fixtures/boundaries.md) were not scored. Python and Go excerpts were reviewed as samples, not built as complete applications.

## Integrity and routing

- Compared all 14 source fixture hashes per read-only skill with the repository copies. All 70 matched. The refactor trial kept the test file's setup comment, and only the authorized implementation changed during the edit. No changes were applied to the repository fixtures.
- An independent session chose the intended skill for six out of six natural-language requests using only frontmatter. This tests description clarity. It does not establish automatic discovery by any installed client.
- A separate inspection of the live skill tree counted 16 Markdown files. Control flow had the most nonblank lines, concentrated in its optional examples. Reviewing those examples revealed a changed ordering of Go discounts. The example now preserves promotional priority and the default shipping fee. The language examples were not compiled as complete programs.
- No third-party desktop client or marketplace was tested. There was no time-matched comparison against unaided review. No accuracy or productivity improvement is inferred.
