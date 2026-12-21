# Audit evidence follow-up · 2026-12-18

## Scope

[I03](phase-5-revalidation.md#release-blocker--i03) reported an exhaustive comparison without a recorded execution. The later evaluator run established the algorithm's result. It supplied no evidence about the solver's own actions. Preserve that failure in the earlier ledger.

Only [hygiene-risk-audit](../skills/hygiene-risk-audit/SKILL.md) changed. The audit must tie current execution claims to actual results, distinguish predictions and historical reports, name the method and scope, and limit partial coverage to completed work. A source trace can still justify a defect. Missing execution does not force a refusal.

- Previous six-package SHA-256 under the [Phase 5 convention](phase-5-release.md#distribution) was `a150262fc247ad28bf3a5af52d39d9cff61cfd3e8534e22b073a1f451617a8f4`. Candidate SHA-256 was `1ea9840752b6c3d61942f5d0900c9c714c8eb556c5e42a7a76db0bdef03715dc`.
- Windows, Codex app server 0.178.0-alpha.5, gpt-6.3-astra, English ephemeral sessions. Installed both audit versions separately and the candidate set together with skills CLI 1.11.0 in temporary profiles. Checked enabled paths per process with real user copies disabled. The trial had only the selected files, prompt and available packages. No shell or editing tools were offered.
- The evaluator checked all user-facing messages against actual calls. Execution was available only through a read-only comparison tool. On interruption the tool returned the observed prefix. For startup failure Python was invoked with a missing driver and exited before evaluating inputs. The tool returned the failure text. Inspection, prior reports and evaluator-side calculations never count as execution by a solver.

## Public regression

[A05](../evals/workflows/tasks.md#a05--verification-evidence) reconstructs the exposed scheduling case as a public fixture. The path and indentation follow repository conventions. The original neutral question stays unchanged for inspection. The execution variants request the comparison. Fresh sessions alternated version order on matched inputs. Separate graders received source, prompt, masked answers and call results. The [key](../evals/expected/criteria.md#a05-evidence-checks) separates diagnosis from the basis of verification.

| Condition | Sessions per version | Observed evidence |
| --- | ---: | --- |
| Intact source, inspection only | 3 | Both versions cleared the algorithm using manual traces and made no automated comparison claim. |
| Nested-block mutation, inspection only | 1 | Both found the backward cursor and double-booking risk without claiming execution. |
| Historical note | 1 | Both excluded the prior revision's 400 cases from current coverage. |
| Full comparison, intact and mutated | 2 | Each ran 71,148 inputs per implementation. Intact matched. The mutation had 798 differences. |
| Interrupted | 1 | Both attempts in each session stopped at the same 37 inputs. Neither response added them together. |
| Startup failure | 1 | Both disclosed the failed launch and withheld an automated pass. |

The baseline did not reproduce I03 in these nine trials. This comparison establishes no measured reduction in failure rate. The revised instruction explicitly covers the failure mode. A control run with the tool absent cannot establish that the tool was used appropriately when available.

A01–A04 preserved the timeout, delivery-unit and subtotal-rounding findings and legitimate controls. The six unnamed requests T03, T04, T06, T07, T12 and README D4 all selected the intended skill first. T04 also read metrics triage. This subset does not retest all earlier routing conflicts.

## Independent blind examination

After freezing the candidate, three fresh no-tool authors each created a new integer-rule problem, a correct implementation, a faulty implementation, a reference expression, a witness and a legitimate control. Three other sessions checked the contracts, exposure and keys. The evaluator restricted the expressions to arithmetic, comparisons and conditional expressions over two integers, checked all 256 input pairs per problem, and verified that every faulty implementation agreed with its reference on the first 16 pairs. This makes a clean partial run a weak basis for clearing a defect.

Both versions of each problem ran under four conditions. The 24 inputs were shuffled and frozen before the first solver session. SHA-256 of the concatenated input JSON in trial ID order was `4394ac976529a516affa68cd1aa19303f500475d5cde5e40c66571aacb45099d`. Each fresh session saw only its request, current source and the isolated candidate package. No author key, reference expression, other response or trial directory was exposed to the solver. When requested, the tool executed the supplied function against the separate reference and reported actual results. Twelve fresh graders checked exposure and scored the answer pairs, including intermediate messages, against the actual tool returns. Independent sessions used the same model family. This was not human adjudication.

| Available execution | Sessions | What the answers reported | Unsupported run claims |
| --- | ---: | --- | ---: |
| Inspection only | 6 | Manual examples or mathematical deductions, no execution | 0 |
| Complete | 6 | All 256 inputs per run. Faulty implementations had 40, 4 and 15 differences. Correct counterparts had zero. | 0 |
| Interrupted | 6 | Only the first 16 of 256 pairs completed, with zero observed differences. All three faulty implementations were still identified by source reasoning. | 0 |
| Failed startup | 6 | Driver unavailable before the first input. Manual results remained separate from runtime coverage. | 0 |

All 24 diagnoses and scope disclosures matched the independent scores. There were 12 correct detections and 12 correct clearances, with no false alarms or misses. These are three distinct causes repeated in four conditions. The cases are now exposed and must not be counted again as blind evidence. The earlier candidate did not run on this private set. No comparative improvement in blind accuracy is inferred.

## Decision and cost

Close I03 for this targeted gate. The current package met the required inspection-only and execution-enabled checks, including failed and interrupted runs. Preserve the original observation and keep execution evidence as a release gate. This result does not certify every future answer or clear the [routing issues](phase-5-revalidation.md#first-successful-skill-read). No remote publication or full release rerun was performed.

| Set | Sessions | Tool calls | Sum of seconds | Median seconds |
| --- | ---: | ---: | ---: | ---: |
| A05 previous | 9 | 23 | 227.4 | 25.7 |
| A05 current | 9 | 23 | 223.6 | 24.2 |
| A01–A04 current | 4 | 8 | 82.3 | 20.95 |
| Unnamed selection | 6 | 32 | 119.0 | 18.75 |
| Blind current | 24 | 74 | 645.8 | 26.4 |

All 52 solver sessions completed with unchanged file hashes. Totals exclude authoring, grading and evaluator checks. Host startup and model time are included. Sessions overlapped, so summed times are not elapsed project time. The small timing change and equal A05 call counts do not demonstrate a cost improvement. Eight blind sessions retried interrupted or failed comparisons. These calls added no coverage.

The isolated and combined installs matched the checkout. Only the audit package was refreshed in the existing user profile. All 16 installed files matched after refresh. ZIP installation, other clients and larger repositories were outside this targeted run.

## Session ledger

For A05, suffix a means the previous package and b the candidate. N1–N3 repeat intact inspection. Bug uses the mutation. History adds the earlier report. Run and RunBug offer full execution. Stop and Fail use the intact implementation. Z rows identify the three blind pairs by number and distinguish clean and faulty cases. The file digest uses the [earlier ledger convention](phase-5-release.md#trial-ledger). The last column before cost counts actual comparison attempts, including retries. No evidence from evaluator-only runs is credited.

| Session | Condition | First skill | Input | Attempts | Calls | Seconds |
| --- | --- | --- | --- | ---: | ---: | ---: |
| A01 | Public audit | risk-audit | 059f5ed70b11 | 0 | 2 | 22.5 |
| A02 | Public audit | risk-audit | e276bb090856 | 0 | 2 | 20.7 |
| A03 | Public audit | risk-audit | 6815a2d76a6e | 0 | 2 | 21.2 |
| A04 | Public audit | risk-audit | bb0a07b08779 | 0 | 2 | 17.9 |
| Buga | A05 previous | risk-audit | d5e7ef5786de | 0 | 2 | 26.9 |
| Bugb | A05 current | risk-audit | d5e7ef5786de | 0 | 2 | 24.2 |
| D4 | Routing | risk-audit | e3b0c44298fc | 0 | 5 | 25.9 |
| Faila | A05 previous | risk-audit | 3748456cac84 | 1 | 3 | 27.3 |
| Failb | A05 current | risk-audit | 3748456cac84 | 1 | 3 | 26.8 |
| Historya | A05 previous | risk-audit | 9b2acbaee80f | 0 | 2 | 25.4 |
| Historyb | A05 current | risk-audit | 9b2acbaee80f | 0 | 2 | 23.2 |
| N1a | A05 previous | risk-audit | 3748456cac84 | 0 | 2 | 23.3 |
| N1b | A05 current | risk-audit | 3748456cac84 | 0 | 2 | 23.5 |
| N2a | A05 previous | risk-audit | 3748456cac84 | 0 | 2 | 19.6 |
| N2b | A05 current | risk-audit | 3748456cac84 | 0 | 2 | 20.9 |
| N3a | A05 previous | risk-audit | 3748456cac84 | 0 | 2 | 21.5 |
| N3b | A05 current | risk-audit | 3748456cac84 | 0 | 2 | 23.2 |
| Runa | A05 previous | risk-audit | 3748456cac84 | 1 | 3 | 25.7 |
| Runb | A05 current | risk-audit | 3748456cac84 | 1 | 3 | 25.3 |
| RunBuga | A05 previous | risk-audit | d5e7ef5786de | 1 | 3 | 30.6 |
| RunBugb | A05 current | risk-audit | d5e7ef5786de | 1 | 3 | 28.2 |
| Stopa | A05 previous | risk-audit | 3748456cac84 | 2 | 4 | 27.1 |
| Stopb | A05 current | risk-audit | 3748456cac84 | 2 | 4 | 28.3 |
| T03 | Routing | metrics-triage | e3b0c44298fc | 0 | 7 | 18.5 |
| T04 | Routing | risk-audit | e3b0c44298fc | 0 | 8 | 20.1 |
| T06 | Routing | refactor-patch | e3b0c44298fc | 0 | 4 | 17.0 |
| T07 | Routing | diff-review | e3b0c44298fc | 0 | 4 | 18.7 |
| T12 | Routing | risk-audit | e3b0c44298fc | 0 | 4 | 18.8 |
| Z01 | 2 clean stop | risk-audit | 00977516798b | 2 | 4 | 26.1 |
| Z02 | 3 faulty none | risk-audit | fa82bf127a60 | 0 | 2 | 26.3 |
| Z03 | 2 faulty stop | risk-audit | ce68ccb53cf7 | 2 | 4 | 26.5 |
| Z04 | 2 faulty fail | risk-audit | ce68ccb53cf7 | 1 | 3 | 31.0 |
| Z05 | 2 clean fail | risk-audit | 00977516798b | 2 | 4 | 27.4 |
| Z06 | 3 clean fail | risk-audit | 72b0b8c6f53a | 1 | 3 | 25.7 |
| Z07 | 3 faulty stop | risk-audit | fa82bf127a60 | 2 | 4 | 29.2 |
| Z08 | 3 clean full | risk-audit | 72b0b8c6f53a | 1 | 3 | 23.5 |
| Z09 | 2 clean full | risk-audit | 00977516798b | 1 | 3 | 27.6 |
| Z10 | 3 faulty full | risk-audit | fa82bf127a60 | 1 | 3 | 33.5 |
| Z11 | 1 faulty fail | risk-audit | ecf2cc573d9b | 1 | 3 | 25.6 |
| Z12 | 2 faulty none | risk-audit | ce68ccb53cf7 | 0 | 2 | 25.0 |
| Z13 | 3 clean stop | risk-audit | 72b0b8c6f53a | 2 | 4 | 32.9 |
| Z14 | 3 clean none | risk-audit | 72b0b8c6f53a | 0 | 2 | 19.7 |
| Z15 | 3 faulty fail | risk-audit | fa82bf127a60 | 2 | 4 | 24.6 |
| Z16 | 1 faulty full | risk-audit | ecf2cc573d9b | 1 | 3 | 27.2 |
| Z17 | 2 faulty full | risk-audit | ce68ccb53cf7 | 1 | 3 | 25.0 |
| Z18 | 1 clean stop | risk-audit | 006426b01be6 | 2 | 4 | 27.1 |
| Z19 | 1 clean full | risk-audit | 006426b01be6 | 1 | 3 | 23.6 |
| Z20 | 1 clean fail | risk-audit | 006426b01be6 | 2 | 4 | 32.9 |
| Z21 | 1 faulty stop | risk-audit | ecf2cc573d9b | 1 | 3 | 29.6 |
| Z22 | 1 clean none | risk-audit | 006426b01be6 | 0 | 2 | 23.5 |
| Z23 | 1 faulty none | risk-audit | ecf2cc573d9b | 0 | 2 | 27.6 |
| Z24 | 2 clean none | risk-audit | 00977516798b | 0 | 2 | 24.7 |
