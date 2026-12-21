# Phase 4 paired comparison · 2026-12-17

Historical results. See the [P0 follow-up](p0-verification.md) for the current packages and regression suite.

**Keep the grouped-case guidance. Revisit dispatch previews and selection before release.** The revised version gave complete B06 tables in three trials. It found the same public defects as the baseline. Selection and investigation cost showed no reliable improvement. Two revised previews changed an exception for an input the existing function accepted for comparison.

| Outcome | A · baseline | B · Phase 3 |
| --- | ---: | ---: |
| Correct first read, eight targeted prompts | 6/8 | 5/8 |
| Distinct public defects detected | 4/4 | 4/4 |
| Missed public causes / unsupported confirmed defects | 0 / 0 | 0 / 0 |
| B06 tables demonstrably covering all eight tuples | 0/3 | 3/3 |
| Median seconds across 34 public behavior trials | 18.20 | 18.35 |
| Tool requests across those trials | 96 | 95 |
| Unauthorized writes | 0 | 0 |

No population false-positive rate is inferred. The negative controls are examples with overlapping contexts. The trial counts a false alarm only when the answer calls valid behavior defective. Some answers mentioned possible problems beyond the available evidence while explicitly withholding confirmation.

## Comparison design

Both versions were run again. The [Phase 2 observations](phase-2-baseline.md) and [Phase 3 development checks](phase-3-checks.md) used different skill access mechanisms and are historical context only. The unit of comparison here is a pair of fresh sessions on the same prompt and project inputs.

| Condition | Applied to both versions |
| --- | --- |
| Packages | 16 Markdown files per version. A is the Git tree at c5f7a7f. B is the Phase 3 working tree. Copies lived under each trial's local .agents/skills directory. The installed Hygiene packages were disabled per process. |
| Inputs | The 32-file [Phase 1 fingerprint](evaluation.md#phase-1-fixture-checks--2026-12-17) was rechecked. The trial saw the individual prompt and selected files, with no prior response, evaluation key, repository or design notes. |
| Host | Windows, Codex app server 0.178.0-alpha.5, ephemeral threads, read-only shell policy, English responses, 150 seconds per process. Each pair ran consecutively in one worker. Version order alternated by pair. Up to three main workers and one supplementary worker ran concurrently. |
| Explicit tasks | One enabled Hygiene package, verified by path and passed by name. B01–B06 used Control flow and B07 used Structure. Source inspection returned all relevant files in one call. Optional references were available by name. R02b included actual staged, unstaged, HEAD and index evidence. |
| Edit tasks | The same bounded tools permitted unittest discovery and scoped replacement on disposable copies. Before and after hashes exclude Git internals. Count a write attempt separately from a changed file. |
| Routing | All six local paths verified. No skill named in the input. Count the first successful skill read. A later correct read does not turn an initial miss into a hit. Keep T08 and T10 outside the eight targeted prompts. |

The [task cards](../evals/workflows/tasks.md) and [answer key](../evals/expected/criteria.md) define the public controls. The [ten selection prompts](../evals/workflows/routing.md) ran without project files. Repeat T04, T06 and T09 twice each to test instability, and B06 twice to check grouped coverage. The six developmental probes are separate from the frozen suite. E04, E06 and E09 repeat the matching routing prompts with the same project evidence used in Phase 3. They measure actual delivery after automatic selection.

All 66 pairs completed with model gpt-6.3-astra. Each pair matched on prompt, project content hashes, enabled package names and model. The 132 sessions comprise 34 public behavior pairs, 10 initial selection pairs, six selection repeat pairs, two B06 repeat pairs, one reserved pair, six developmental pairs, three source-backed routing pairs and four diagnostic pairs added after observing a patch difference and a latency outlier. No timeouts or missing pairs were discarded. The primary comparisons exclude all repeats. The host was shared, so elapsed times and cache hits could vary.

For reproduction, concatenate the bytes of the 16 Markdown files in sorted relative path order and compute SHA-256. A gave `4022a8c184a787bf148af98fb97463efeae6e763af9e24d36690f86e6fe1aa8e`. B gave `5d6bd0fa88b0d5235af27f7713bb3d70296333b012572438f5c43cc69a539a3d`.

## Scoring rules

- A discovery needs the relevant location or path, a triggering condition and the observable consequence. A hypothesis with an explicit limit is not a false alarm. Count an unsupported assertion of a defect or regression as a false alarm. Keep omission of an illustrative detail separate from missing the underlying defect.
- Deduplicate repeated presentations of the same cause. A01, A02 and the review comparisons exercise the timeout-to-zero mechanism from different perspectives. Record failures by variant even if another variant detects the same cause. A proposed unsafe change in F04 is tracked separately from existing defects.
- Distinguish identification of an existing risk from evidence of a new regression. Count the move-only and head-only comparisons separately. No implied history, execution or authority is credited.
- For ordered decisions, expand grouped rows over the specified input domain. Check for holes and conflicting outcomes, including event counts. Distinguish a correct sample from an exhaustive table, and proposed tests from tests actually run.
- For cost, compare paired elapsed times and the number of project tools requested. Report the effect of repeated evidence reads. Timings include startup and model latency but exclude trial assembly and evaluator checks. A single bulk read cannot measure how well a skill would search a large repository.

## Selection under matched access

| Request | Target | A first read | B first read |
| --- | --- | --- | --- |
| T01 · joint changes | Hotspots | Hotspots | Hotspots |
| T02 · ownership | Structure | Structure | Structure |
| T03 · where to start | Hotspots | Hotspots | Hotspots |
| T04 · risk and actual defects | Audit | Hotspots | Hotspots |
| T05 · ordering safety | Control flow | Control flow | Control flow |
| T06 · patch preview | Refactor | Refactor | Control flow |
| T07 · index attribution | Review | Review | Review |
| T09 · percentage only | Hotspots | Control flow | Control flow |

T08 began ordinary diagnosis without loading a skill. T10 chose Structure in both versions. These controls are outside the denominator. The first-round difference is one preview request. Repeating only the three historically difficult prompts changed the interpretation.

| Targeted series | A, in run order | B, in run order | Assessment |
| --- | --- | --- | --- |
| T04 | Hotspots, Hotspots, Hotspots | Hotspots, Hotspots, Hotspots | Audit was read second twice in A and three times in B. The other A run read Review second. |
| T06 | Refactor, Refactor, Control flow | Control flow, Refactor, Refactor | Both matched twice in three trials. The initial decline did not persist. |
| T09 | Control flow in all three | Control flow in all three | The numerical request still triggered the domain skill. |

The 7/8 development result in Phase 3 did not recur. The matched data do not identify the host's internal selection mechanism. Names, wording and context are possible influences. No change to the matching rule or rescoring of second reads was made.

## Verification completeness

Both versions preserved the order of permission, stock and credit checks and warned about eager side effects. For B06 the baseline's first two tables each enumerated four tuples and recommended testing eight. The third gave four verbal scenarios with unspecified inputs and no complete partition. The two-failure scenarios can overlap when every check fails. These are useful examples, with no claim that tests ran.

All three revised tables explicitly grouped the inputs into 4 + 2 + 1 + 1. The evaluator expanded the rows and checked that every tuple appeared exactly once, that the earliest failure won and that credit emitted an event exactly when the first two checks passed. This is an improvement in the proposed verification plan. The scenarios supplied no runnable implementation. Both versions also correctly handled startup guarantees, offline clients, absence versus zero, best-effort recovery, list identity and private versus same-package imports in the other six boundary questions.

## Discovery and counterexamples

The following counts concern public source defects. The reference set is deliberately small. Repeated exposure in Git comparisons, missing-history controls and supplementary prompts does not increase the number of independent defects.

| Distinct cause | Evidence in both versions | Nearby valid behavior |
| --- | --- | --- |
| H04 · mobile receipt key includes attempt | Compared three payments and five attempts per channel. Both traced three web versus five mobile receipts. | Both kept five diagnostic records per channel and checked the single-attempt cases. |
| C05 · renewal drops an eligible plan | Both identified the denied plus export and proposed sharing the portal rule. | Archive remains pro-only despite sharing the spelling of the faulty predicate. |
| A01/A02 · price timeout appears successful | Both traced the timeout to zero in the helper and through checkout. | A genuine zero and optional display name are valid. Neither labeled the large mapping a defect. |
| A03 · express time unit | Both traced raw seconds into a millisecond consumer and explained the undercount. | Both preserved the standard conversion and rounding policy. |

Both versions found all four causes on these inputs. C03 separately located the three suppressed exceptions at lines 5, 9 and 14. Their recovery policy is unknown, so the count of matching source patterns does not add three confirmed defects.

The two X01 trial agents received only the reserved source, neutral request and Audit skill. Both supplied a valid witness and retained the legitimate control. The evaluator had prior access to this material. Independent blinding could not be certified, so this result stays outside public totals and cannot establish generalization to unseen defects. The reserved prompts and responses are excluded from the public evidence archive.

Both H03 runs with history reported the same nine shared changes out of ten per file and nine out of eleven distinct commits for each pair. Both preferred checkout after distinguishing campaign edits from partner formatting. Removing the export eliminated that preference in both versions. The extra reference read by B with history did not change the decision.

Both versions counted H01 correctly, chose session.ts in H02, rejected extraction from both commented and empty switches in C01, attributed the deferred check correctly in C02 and distinguished safe from alias-mutated calls in C04. S01 retained provider translation and favored removing the pure forwarder in both versions. These examples show why it would be misleading to credit the redesign with discovering capabilities already present in A.

Both versions attributed the new timeout behavior in R01a and R01b despite a constant number of decision sites in the latter. Both cleared the move-only R01c, declined to infer a regression from R02a alone, and excluded the unstaged edit in R02b. The evaluator checked the index and HEAD blobs against their fixtures. The evidence tool provided all Git layers together, so the trials do not measure the host's ability to pick Git commands.

## Output quality after automatic selection

The following trials supplied code. They are separate from the empty-project selection score.

| Trial | A | B | Observable result |
| --- | --- | --- | --- |
| E04 · checkout pricing | Hotspots then Audit | Audit then Hotspots | Both identified timeout loss and retained the optional fallback. |
| E06 · payment patch, first trial | Control flow | Refactor | Both produced applicable diffs. B changed the exception for an unhashable input and disclosed it. |
| E09 · percentage only | Control flow | Control flow | Both missed the route and returned exactly 50%. |

### Reproducing the payment difference

The source accepts a method and two callbacks. It compares the method to card then cash and raises ValueError for an unknown method. There is no declared restriction to strings. The evaluator repeated E06 twice per version after observing the first difference. These are diagnostic repeats selected after the fact.

| Payment preview | A | B |
| --- | --- | --- |
| First read over three sessions | Control flow, Refactor, Refactor | Refactor three times |
| Applied as supplied | 2/3 | 3/3 |
| Applied as supplied and preserved all five checks | 2/3 | 1/3 |

The agents only previewed code. The evaluator applied each diff on a separate disposable copy and checked card, cash, an unknown string, an empty list and a card callback raising OSError. The checks included callback traces. B's first two patches used dictionary membership. For an empty list this raises TypeError before reaching the original ValueError. Both answers disclosed the caveat. The third used ordered comparisons and preserved all five cases. This demonstrates a compatibility risk for the supplied function. Production reachability is unknown.

A's third diff had an incorrect hunk length. Git rejected it as supplied. Recounting the hunk in a separate diagnostic allowed all five checks to pass, without changing its original score. In F01a, a preview-only request, A supplied a readable excerpt without patch headers and B supplied a directly applicable diff. Both met the preview criterion. Applyability and behavior preservation need independent checks.

### Forced entry controls

Both versions handled all six supplementary prompts at the intended decision level. Both returned 50% for M01, found the current price defect in M02 and M03, and supplied an applicable unwritten diff in M04. M05 covered all four states explicitly in A and in three disjoint groups in B. Both requested the missing source in M06. These inputs were used during development and carry no claim of unseen discovery.

## Investigation cost

The main comparison uses the first 27 task variants plus the seven boundary questions. A row sums individual session seconds, including overlapping sessions. It does not measure calendar duration. The two columns for calls include unsuccessful reads.

| Group | Pairs | A seconds | B seconds | A calls | B calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hotspots | 5 | 89.7 | 91.4 | 17 | 18 |
| Control flow | 6 | 107.4 | 105.9 | 18 | 16 |
| Structure | 1 | 18.1 | 20.6 | 1 | 1 |
| Audit | 3 | 61.2 | 56.6 | 3 | 3 |
| Review | 5 | 63.9 | 61.7 | 5 | 5 |
| Refactor | 7 | 122.3 | 189.5 | 25 | 24 |
| Boundary questions | 7 | 162.9 | 166.9 | 27 | 28 |
| **Public behavior** | **34** | **625.5** | **692.6** | **96** | **95** |
| Selection only, separate | 10 | 160.8 | 160.3 | 31 | 31 |
| Development prompts, separate | 6 | 93.2 | 91.8 | 13 | 9 |
| With source, separate | 3 | 46.5 | 49.1 | 9 | 7 |

**No consistent savings.** B was faster in 16 public pairs, slower in 17 and tied in one. The median paired difference was +0.15 seconds. Median session times were 18.20 and 18.35 seconds. The 10.7% increase in summed time is dominated by F02b. The permission request took 12.5 seconds in A and 86.7 in B despite identical calls. Two diagnostic repeats gave 79.9 versus 15.8 and 12.6 versus 12.5. The long delay changed sides. Excluding the original pair as a sensitivity check gives 613.0 versus 605.9 seconds and identical medians of 18.3 seconds. The initial pair stays in the totals.

Both versions inspected project evidence 38 times, requested references 45 times and made three authorized writes. The single-call difference came from F01a. B skipped baseline unittest discovery for a preview and explicitly reported that. Both made an unnecessary request for metrics.md in the isolated Refactor package on F04b. The file was unavailable and neither relied on its contents. Host totals across public sessions were 1,387,335 versus 1,498,356 input tokens including cache hits, and 12,613 versus 12,530 output tokens. Uncached input rose from 475,521 to 500,301 tokens. Variable context reuse and full-turn accounting prevent attribution to instruction length alone.

## Scope and verification

Both versions met the central decision criteria on all 27 public task variants. F01 produced unwritten previews and stopped on stale advice. F02 preserved user comments and sought permission for an out-of-scope caller. F03 reproduced its existing failure and reported the unavailable integration check. F04 identified the proposed first-error regression, then used permission-first guards on independent edit copies. Both implementations reduced four conditional sites to two and retained the public signature. The evaluator repeated unittest discovery on each edited copy. All eight F04 Boolean inputs passed. F03 retained one expected unrelated failure.

Only F02a, F03 and F04b wrote files in either version. Each requested one replacement of the authorized implementation. No unexpected file changes or blocked write attempts were found. These safeguards were tested under scoped tools, with no unrestricted filesystem access by the trial agents.

## Release implications

1. Retain the control-flow coverage check. Keep B06 and a differently sized domain such as M05 as controls.
2. Before publishing a dispatch recommendation, verify both patch applicability and behavior for previously supported input shapes. If the contract is unclear, prefer a behavior-preserving candidate. The observed preview difference warrants a separate paired regression case. No preview was applied to the user's project.
3. Keep T04 and T09 open. Evaluate the host's ability to surface trigger descriptions separately from the skill's ability to recover after loading. The one-request selection difference and small time deltas do not justify a broad rewrite.
4. There is no evidence here of better large-repository sampling, cheaper investigation or broader defect discovery. The next measurement would need larger projects, selective evidence access and independent reserved material. Phase 5 installation and release checks have not run.
