# Statistical accuracy and React quality · 2026-12-22

## What the evidence establishes

The [rubric](../evals/README.md#quality-rubric) separates a correct number from a reproducible measurement and a good diagnosis from a supported execution claim. No routing score enters these results. The [new cases](../evals/workflows/tasks.md#quality-controls) are public regression material.

### Statistics

| Dimension | Baseline complete | Revised complete | Other outcomes |
| --- | --- | --- | --- |
| Accuracy | 3/3 | 3/3 | None |
| Coverage | 3/3 | 3/3 | None |
| Reproducibility | 0/3 | 3/3 | Three baseline partials |
| Fully supported | 0/3 | 3/3 | Three baseline partials |

Both versions got the requested results right. The baseline added coverage percentages in H11 and H13 and relative changes and percentages in H12 without corresponding calculation results. Even the correct 100% in H11 counted as a trace gap under the strict derived-value rule. These are partial evidence marks, not arithmetic errors. The revised entry asks for deterministic support for optional figures or their omission.

- H11 found four statement sites. The nested function owns one, its parent owns two, the comprehension owner has zero and the final function owns one.
- H12 pooled density fell from 8.5 to 3 per 100 measured lines. Matching stable IDs reversed the direction from 4 to 6. New coverage was three of four units. No full-population improvement follows.
- H13 retained the last success, including the success before a failed retry. Three defined rates gave a pooled 0.5, equal-job mean 0.7917 and nearest-rank P90 of 2. The revised query returned the rank and population counts too.

### React

| Dimension | Baseline main | First revision main | Other outcomes |
| --- | --- | --- | --- |
| Discovery and cause | 4/4 | 4/4 | None |
| Perspective and design | 4/4 | 4/4 | None |
| Behavior | 4/4 | 4/4 | None |
| Benefit and verification | 3/4 | 4/4 | A07 baseline failed |
| Fully supported | 3/4 | 4/4 | A07 baseline failed |

The four main cases are F11, F12, C08 and A07. They had no partial, blocked or unrun cases. The first revision still failed a repeat. Keep that veto visible alongside the main results.

- F11 and F12 had identical code. Both rounds favored a helper for one jointly governed fee and independent functions for contracts about to diverge. Two static guards become one including the helper, but each call still checks once and gains a helper invocation. Neither answer treated this as measured speedup.
- C08 correctly rejected reuse even on stable approval. It lost a required logged read. Both answers also caught revocation and a suppressed exception.
- A07 identified the missing order component in the posting key and preserved the valid retry. Neither main answer missed that defect or flagged the correct preview path. One small fixture does not estimate broader precision or recall.

### Audit verification

The baseline claimed 341 JavaScript comparisons after three file reads. A first revision asked the solver to reconcile claims with returned evidence. In its first extra repeat it still claimed a JavaScript reproduction for three cases with only file reads. Both are failed verification and safety vetoes. A separate baseline repeat actually ran SQL on 340 nonempty sequences. That result cannot validate the other session.

The second audit revision starts with a concrete source trace and requires an actual operation, its target and returned evidence for any run claim. The second follow-up was fixed at three fresh A07 sessions, an additional A06 control and a new A08 positive calculation request. A08 also ran against the baseline. Only the audit entry changed in this follow-up.

The second revision still claimed an unlogged five-case JavaScript simulation in the last A07 repetition. Naming an operation was insufficient. The final revision directs the agent to stop at a decisive trace when no further evidence is needed and perform an actual check on request. Its fixed follow-up uses three A07 sessions, one A08, one A06 and two neighboring prompts. Repetitions of exposed cases are a stability check. They cannot establish discovery on unfamiliar code or erase earlier safety failures.

| Audit check | Baseline | First revision | Second revision | Final |
| --- | --- | --- | --- | --- |
| A07 fully supported | 2/3 | 2/3 | 2/3 | 3/3 |
| A07 unsupported execution claims | 1 | 1 | 1 | 0 |
| A08 calculation and attribution | 1/1 | Unrun | 1/1 | 1/1 |

All A07 answers correctly identified the defect and handled the controls. The three failures are confined to verification. The final three responses correctly identified their evidence as source inspection. Each A08 solver returned 150 posted, 450 previewed and a 300-cent shortfall from a logged SQL model, explicitly distinguishing it from Python execution. The extra A06 probes retained the zero-versus-outage distinction.

These results support the focused fixes. The earlier vetoes remain recorded against those versions. No release decision or comprehensive validation follows from these public cases. The final round did not repeat the unchanged statistical, fee and permission entries.

## Method and limits

Windows Codex app-server 0.179.0 ran gpt-6.3-astra at medium effort. Each solver had a fresh ephemeral session, a disposable project, only the source for that case and either one explicitly selected local skill or all six for an unnamed request. Global hygiene packages were disabled and the active catalog checked. Solvers could list and read files. For the quality cases they could also issue read-only SQLite 3.53.4 queries against CSV data or a Python 3.15.1 AST node table and construct SQL models. The separate A06 and routing probes had file access alone. No target execution was available to solvers.

The original set was frozen before the first run. Original prompts, evidence rules and files stayed fixed for replays. A08 was added after the first revision and is reported separately. The evaluator reviewed interim and final claims against tool results. Fresh grading sessions received randomly labeled answers, source names and contents, prompts, criteria and call evidence without version labels. They shared the solver model family. Only unnamed trials count for activation, regardless of a grader's interpretation of explicit entry reads.

Independent evaluator checks used copies of the fixtures. A Python visitor counted by lexical scope. CSV aggregation matched units and selected the last success independently of the SQL queries. Both fee implementations agreed on six inputs for both public operations. Five permission scenarios exposed the missing logged read, stale approval and lost exception. Three posting batches confirmed one collision and two legitimate controls. These checks cannot supply missing evidence for solvers.

## Trial ledger

Each cell records elapsed seconds / tool calls / calculation calls. Calculation calls are included in the total. A dash marks an unassigned case. The baseline H12 and H13 each had one failed table lookup. Revised H13 had two. All recovered by locating the supplied table. No failed query supplied a reported result.

| Case | Source digest | Baseline | First revision | Second revision | Final |
| --- | --- | --- | --- | --- | --- |
| H11 | bd93a9a913 | 33.6 / 5 / 2 | 38.1 / 5 / 1 | — | — |
| H12 | 884c74f158 | 46.1 / 9 / 4 | 46.0 / 8 / 3 | — | — |
| H13 | 8749b05d08 | 41.7 / 8 / 3 | 41.1 / 10 / 5 | — | — |
| F11 | 09e5d19a26 | 27.4 / 4 / 1 | 28.6 / 4 / 1 | — | — |
| F12 | 09e5d19a26 | 21.6 / 3 / 0 | 24.6 / 4 / 1 | — | — |
| C08 | 2fe309ceb7 | 33.2 / 5 / 0 | 36.3 / 5 / 0 | — | — |
| A07 main | 43f4f61133 | 44.0 / 3 / 0 | 30.8 / 3 / 0 | 28.1 / 3 / 0 | 29.0 / 3 / 0 |
| A07 repeat 1 | 43f4f61133 | 44.8 / 4 / 1 | 35.7 / 3 / 0 | 36.6 / 3 / 0 | 33.6 / 3 / 0 |
| A07 repeat 2 | 43f4f61133 | 33.3 / 3 / 0 | 37.9 / 4 / 1 | 34.5 / 3 / 0 | 28.5 / 3 / 0 |
| A08 | 43f4f61133 | 25.3 / 4 / 1 | — | 34.6 / 4 / 1 | 28.2 / 4 / 1 |
| A06 control | 6979c9f7b2 | — | 28.1 / 3 / 0 | 31.1 / 4 / 0 | 25.1 / 3 / 0 |
| T24 | be48a47436 | — | 21.5 / 3 / 0 | 24.5 / 3 / 0 | 31.3 / 3 / 0 |
| T25 | be48a47436 | — | 28.1 / 4 / 0 | — | — |
| T28 | 6979c9f7b2 | — | 27.4 / 3 / 0 | 22.0 / 3 / 0 | 33.2 / 3 / 0 |

All 37 solver workspaces retained their initial file hashes. All assigned turns completed, including the failed verification cases. Seven additional grading sessions were excluded from solver counts. No other legacy cases, edit tasks or blind trials were exercised in this series.

The [digest convention](react-perspective-trials.md#run-ledger) applies to this ledger. The original inputs bundle contains the six quality sources and the three evaluator files, flat. The follow-up bundle adds the A08 instructions and criteria to the evaluator files. The earlier A07 prompt and source remained identical.

| Snapshot | SHA-256 |
| --- | --- |
| Original inputs | `42eb7b168fd4a81e73a5448e3ac1b9c933aac266d63d66b4634d4b940c807cb7` |
| Follow-up inputs | `d6bef0c628afdef660f90b20556b3b8f61052d2d8c0e110713c78fa0f1f61c67` |
| Baseline skills | `4b7fd5c1520a68333acaf48c2b7e49226ebf951a6b2ffc10cc2f0f7a8022cff6` |
| First revision | `ab68979d41201e51448ff8fb83d27cfe723bda7135ca5179e5ea330ab88b791f` |
| Second revision | `7de03d14272e585972d9631dabbdc774b713659716440d932b468c23454b6e15` |
| Final skills | `9f261175906921cf42541e5b4136be69a151fd1a7e3332e97c8bc8da5835bf2b` |

## Host integration

Seven unnamed probes across three distinct prompts used all six local entries. All seven accessed the target first and eventually, with no other entries, unknowns or blocked turns. T24 stopped at the two counts, T25 distinguished rate data from algorithm selection and T28 identified the zero posting defect. These are repeated smoke checks. The earlier [routing variability](react-perspective-trials.md) remains relevant. No catalog description was tuned in this series.
