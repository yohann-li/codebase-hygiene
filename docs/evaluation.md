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

The [13 cases](../evals/workflows/tasks.md) were exercised with the following limits. The history constraints in H02 and S01 were supplied as scenario facts. A head-only comparison was assessed as a question about missing evidence. Python and Go excerpts were reviewed as samples, not built as complete applications.

## Integrity and routing

- Compared all 14 source fixture hashes per read-only skill with the repository copies. All 70 matched. The refactor trial kept the test file's setup comment, and only the authorized implementation changed during the edit. No changes were applied to the repository fixtures.
- An independent session chose the intended skill for six out of six natural-language requests using only frontmatter. This tests description clarity. It does not establish automatic discovery by any installed client.
- A separate inspection of the live skill tree counted 16 Markdown files. Control flow had the most nonblank lines, concentrated in its optional examples. Reviewing those examples revealed a changed ordering of Go discounts. The example now preserves promotional priority and the default shipping fee. The language examples were not compiled as complete programs.
- No third-party desktop client or marketplace was tested. There was no time-matched comparison against unaided review. No accuracy or productivity improvement is inferred.

## Installed Codex follow-up · 2026-12-17

Installed all six skills from the local checkout with npx skills 1.11.0 on Windows. After uninstalling the old plugin and removing the marketplace, Codex CLI 0.178.0-alpha.5 returned six distinct enabled entries from the user skills directory on a forced refresh of the app server's skills/list. All 16 installed files matched the source bytes.

An initial mixed prompt routed an if/else percentage question to control flow. After clarifying both descriptions and reinstalling, a fresh thread selected hotspots, audit, review, refactor, control flow and structure respectively for six unnamed requests about measurement, existing defects, regressions, preview, decision reuse and ownership.

The read-only CLI sandbox could not start its shell service, so automatic selection followed by file access did not complete. To test invocation separately, fresh app-server threads received installed skill inputs and inline fixture text without answer keys. Hotspots returned 50%, audit identified the invalid zero price, review isolated the new timeout regression and refactor previewed only the redundant else removal. The two domain skills handled the boundary questions together. This verifies discovery, selection and explicit invocation separately. Desktop auto-invocation remains unverified.

## Boundary cases

All seven [questions](../evals/fixtures/boundaries.md) met the qualitative criteria of a trigger, a counterexample and a verification method. B05 and B06 also had independent in-memory execution checks. The remaining five results are scenario judgments.

| Case | Observed decision and check |
| --- | --- |
| B01 | Move only guaranteed, stable assumptions to startup. Vary successive requests to catch invalid caching of browser versions. |
| B02 | Keep monthly offline saves despite a week of empty logs. Check support dates and replay data over a complete sync cycle. |
| B03 | Reject missing required amounts and tiers, preserve valid zeroes and optional options. Test missing, zero and explicit inputs separately. |
| B04 | Surface unconfirmed payment failures. Documented best-effort telemetry may recover differently. Inject failures and check the reported outcome. |
| B05 | Two omitted arguments shared the same list and leaked the previous ID. A fresh list per omitted argument isolated calls while retaining an explicitly supplied empty list by identity. |
| B06 | Preserve permission, stock and credit order. For all eight input combinations in each of Python and TypeScript, nested and guard forms returned the same result and fired the credit event equally often. |
| B07 | Trace private cache and pricing dependencies back to public interfaces. A relative import within one Python package alone did not justify a change. |
