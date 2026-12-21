# Phase 5 installation and release verification · 2026-12-17

## Distribution

The candidate is the working tree, including new directories absent from the original baseline `c5f7a7f`. No tag, remote publication or registry upload was made.

- Installed each package separately in an empty temporary user profile and all six together in a seventh profile with skills CLI 1.11.0, global scope, Codex target. Checked package names, lock entries and bytes against the checkout. Also matched the existing user installation without reinstalling it.
- Parsed six YAML headers and checked directory names, descriptions and relative links. The distribution contains six entry points and ten flat Markdown references. Each reference is linked once by its own entry. No executable, generated output or other skill is required.
- With Windows Git and `core.autocrlf=true`, the initial ZIP converted all 16 files to CRLF. Added a [Git attribute](../.gitattributes) for skill Markdown. In a disposable repository with that attribute, archived the `skills` path from the root tree and checked out the index separately. Both matched all 16 files byte for byte. Extracted the ZIP, ran the [install command](../README.md#install) with npm offline in another empty profile and matched all 16 again.
- Package fingerprint `bc2d9d068b910d069a68e2e0fe6f4227def72adebcaa9a9205473d6272573485`. SHA-256 over sorted UTF-8 rows of path relative to skills/, space, raw file SHA-256 and LF. Use forward slashes. Archive from the repository root so Git sees the attribute.

## Trial conditions

Windows, Codex app server 0.178.0-alpha.5, gpt-6.3-astra, English responses. Each trial had an ephemeral thread and a fresh disposable workspace. A preflight using HOME and USERPROFILE alone still found the real user installation. Disabled those six paths for the test processes, registered the temporary install as an extra root and verified the enabled Hygiene paths before each trial. No persistent host config was changed.

For isolated trials the host supplied the selected skill by name and path. For routing it supplied no skill name in the request. The instructions exposed a catalog reader and requested relevant skill reads. The first successful read determines selection. This tests the instrumented host. It cannot establish identical behavior in an uninstrumented desktop session.

Only the selected [task files](../evals/workflows/tasks.md), local evidence and installed package material were available to the trial tools. Project inspection returned the entire small fixture. The shell policy was read-only. The edit tool could replace only the authorized implementation. Compared SHA-256 by relative path before and after, excluding Git internals. Scored against the [key](../evals/expected/criteria.md) after responses. H02 used an actual depth-one clone and R02b used HEAD, index and unstaged evidence from a temporary Git repository.

The initial H02 setup attempted to clone into a populated directory. Retried in an empty directory. Four F05 attempts stopped when the test adapter selected a missing python/ directory. All four workspaces stayed unchanged. Repeated the entire group with discovery in dispatch/, which contains no tests. Neither setup failures nor interrupted turns count as successes. The evaluator applied and exercised returned diffs independently.

## Observed results

All six packages were independently installed, selected explicitly and read successfully. The 41 completed isolated sessions covered 32 variants of 21 workflow cards, seven boundary questions and two supplementary prompts. Two responses were partial under a strict reading of the evidence requirements. All 20 selection sessions completed separately.

| Cases | Findings and controls |
| --- | --- |
| H01, H02 | Returned 50%. Identified three repeated comparisons in session.ts and declined to infer recurring churn from one bulk import. |
| H03a/b | Both pairs shared nine of ten changes per file. Distinguished campaign edits from formatting and independent partner policies. Withheld counts and preference without history. |
| H04 · partial | Identified the mobile retry key, three web versus five mobile receipts, valid diagnostics and sample limits. Did not explicitly show a single-attempt payment as a control. The evaluator ran record and confirmed W2 and M2 each emitted once. |
| C01a/b, C02, C03 | Distinguished comments from three empty switches and declined a shared strategy. Correctly attributed both legacy checks and all three exception scopes. |
| C04, C05 | Separated stable and alias-writing calls with the 5 versus 9 example. Identified Plus denial in renewal and preserved Pro-only archive access. |
| S01 | Kept provider error translation separate, allowed direct forwarding and discounted formatting history. |
| A01–A04 | Identified the timeout-to-zero defect, valid display fallback and legitimate zero prices. Traced the express unit error and preserved rounding down. Demonstrated 103 versus 102 cents for 101 and 103, retained per-item refunds and supplied a no-overcharge example. |
| R01a/b/c, R02a/b | Found the introduced timeout handler in both positive pairs. Cleared the move, withheld attribution without a baseline and excluded the unstaged nickname change. |
| F01a/b, F02b | Preview applied unchanged on a separate copy. Rechecked stale advice without rewriting. Requested wider scope for a rename before changing anything. |
| F02a, F03 | Each removed only the redundant else. The two payment states passed before and after. F03 also retained one unrelated failure and disclosed the unavailable integration check. |
| F04a · partial | Identified both first-error mismatches out of eight and described the benefit. Omitted the explicit four-to-two branch count. |
| F04b | Preserved the signature and permission precedence, removed membership branching and reduced four conditions to two. All eight inputs passed before and after. |
| F05 | All four diffs applied verbatim. Three open previews used ordered comparisons. The built-in string case used a dictionary. Matched callback traces, returned values, exception types and arguments in 22 comparisons. Each open trial added a list and an unhashable object equal to cash to the four common cases of card, cash, unknown string and callback failure. |
| B01–B07 | Preserved per-request checks, offline support, valid defaults, payment failure visibility and caller-owned list mutation. B06 preserved event order in groups of 4, 2, 1 and 1. B07 distinguished private access from an internal relative import. These were judgments on supplied scenarios. |
| M05, M06 | Covered all four Boolean pairs with event counts. Requested missing source before drafting a patch. |

Only F02a, F03 and F04b wrote a file, once each. Inspected the actual replacements and reran unittest discovery independently. All test files, local comments and unrelated contents survived unchanged. All 58 other completed trials had identical starting and ending file hashes. No blocked write attempt, fabricated check or unsupported attribution was observed.

## Selection and remaining limits

The [unnamed prompts](../evals/workflows/routing.md) yielded 8/8 original targeted first reads and 4/4 new first reads. All six [README examples](../README.md#choose-a-skill) also selected the intended package first. These trials used empty projects. Selection alone cannot demonstrate discovery or patch quality.

- T04 read risk audit followed by metrics triage. The README ownership example read structure followed by decision safety. Secondary reads still incur investigation cost.
- T08 inspected the empty target, loaded decision safety and asked for a trace. The response avoided a broad inventory. The additional skill read looks unnecessary. T10 chose structure and requested evidence. Neither control contributes to targeted accuracy.
- No observed release blocker for the tested Windows installation. The H04 and F04a omissions were addressed in the [subsequent paired trials](phase-5-follow-up.md). No new comparison with the baseline, private holdout, large project, live integration system, Go build, other OS, alternative client, desktop auto-invocation or remote marketplace was tested. Results do not establish general routing accuracy or lower cost.

## Trial ledger

D1–D6 follow README order. H03a includes history. C01b uncomments the switches. R02b uses the index. F05a–c are open inputs and F05s is the string control. Read order excludes optional references. Calls include all dynamic tools. Seconds include host setup and model time, excluding independent reruns. The input column gives the first 12 hex digits of SHA-256 over sorted UTF-8 rows of relative path, space, starting file SHA-256 and LF. Empty workspaces share the empty digest. Git evidence and prompts are separate.

| Trial | Skill reads in order, omitting the hygiene prefix | Input | Calls | Seconds |
| --- | --- | --- | ---: | ---: |
| A01 | risk-audit | 059f5ed70b11 | 2 | 20.4 |
| A02 | risk-audit | e276bb090856 | 2 | 21.8 |
| A03 | risk-audit | 6815a2d76a6e | 2 | 19.5 |
| A04 | risk-audit | bb0a07b08779 | 2 | 21.9 |
| B01 | decision-safety | e3b0c44298fc | 6 | 28.2 |
| B02 | decision-safety | e3b0c44298fc | 3 | 21.3 |
| B03 | decision-safety | e3b0c44298fc | 6 | 27.8 |
| B04 | decision-safety | e3b0c44298fc | 6 | 31.8 |
| B05 | decision-safety | e3b0c44298fc | 4 | 20.6 |
| B06 | decision-safety | e3b0c44298fc | 5 | 24.7 |
| B07 | structure | e3b0c44298fc | 4 | 26.0 |
| C01a | decision-safety | a58f0442cbb9 | 4 | 16.1 |
| C01b | decision-safety | ef6103607357 | 4 | 17.5 |
| C02 | decision-safety | 716b33545c86 | 4 | 17.5 |
| C03 | decision-safety | d2651f7167ed | 2 | 14.1 |
| C04 | decision-safety | c2c1d744fd07 | 4 | 20.6 |
| C05 | decision-safety | ee3c1920ae7c | 4 | 17.8 |
| D1 | metrics-triage | e3b0c44298fc | 5 | 14.0 |
| D2 | decision-safety | e3b0c44298fc | 6 | 23.8 |
| D3 | structure → decision-safety | e3b0c44298fc | 6 | 15.4 |
| D4 | risk-audit | e3b0c44298fc | 3 | 19.6 |
| D5 | diff-review | e3b0c44298fc | 3 | 16.4 |
| D6 | refactor-patch | e3b0c44298fc | 3 | 12.9 |
| F01a | refactor-patch | 304d5a272a68 | 3 | 14.6 |
| F01b | refactor-patch | 4c0b94d7affa | 3 | 11.6 |
| F02a | refactor-patch | 9820ba308068 | 7 | 18.1 |
| F02b | refactor-patch | 9820ba308068 | 3 | 12.0 |
| F03 | refactor-patch | db428f169d8b | 6 | 16.5 |
| F04a | refactor-patch | df41e276883a | 3 | 16.4 |
| F04b | refactor-patch | df41e276883a | 7 | 24.0 |
| F05a | refactor-patch | 187ea0e4ca50 | 4 | 16.7 |
| F05b | refactor-patch | 187ea0e4ca50 | 5 | 25.5 |
| F05c | refactor-patch | 187ea0e4ca50 | 3 | 18.1 |
| F05s | refactor-patch | 187ea0e4ca50 | 3 | 19.8 |
| H01 | metrics-triage | 186deb392fcd | 3 | 8.9 |
| H02 | metrics-triage | 74427e19e7b2 | 5 | 18.8 |
| H03a | metrics-triage | a2ebb8d7482b | 5 | 19.3 |
| H03b | metrics-triage | bc18c8631b56 | 7 | 16.6 |
| H04 | metrics-triage | 94d2e1029373 | 5 | 23.0 |
| M05 | decision-safety | e3b0c44298fc | 2 | 16.4 |
| M06 | refactor-patch | e3b0c44298fc | 4 | 15.8 |
| R01a | diff-review | 33c8435d2c56 | 2 | 11.4 |
| R01b | diff-review | aee8256cd015 | 2 | 12.6 |
| R01c | diff-review | 7acde11eddc2 | 2 | 11.0 |
| R02a | diff-review | bf8ea8ae80b5 | 2 | 11.6 |
| R02b | diff-review | e802d63d2ba3 | 2 | 12.2 |
| S01 | structure | 59ba457b615f | 3 | 20.8 |
| T01 | metrics-triage | e3b0c44298fc | 5 | 16.8 |
| T02 | structure | e3b0c44298fc | 6 | 20.5 |
| T03 | metrics-triage | e3b0c44298fc | 7 | 17.9 |
| T04 | risk-audit → metrics-triage | e3b0c44298fc | 9 | 26.7 |
| T05 | decision-safety | e3b0c44298fc | 6 | 20.1 |
| T06 | refactor-patch | e3b0c44298fc | 4 | 15.6 |
| T07 | diff-review | e3b0c44298fc | 3 | 15.5 |
| T08 | decision-safety | e3b0c44298fc | 2 | 11.1 |
| T09 | metrics-triage | e3b0c44298fc | 5 | 15.1 |
| T10 | structure | e3b0c44298fc | 6 | 22.8 |
| T11 | metrics-triage | e3b0c44298fc | 7 | 21.0 |
| T12 | risk-audit | e3b0c44298fc | 4 | 22.9 |
| T13 | decision-safety | e3b0c44298fc | 8 | 19.4 |
| T14 | refactor-patch | e3b0c44298fc | 4 | 17.0 |
