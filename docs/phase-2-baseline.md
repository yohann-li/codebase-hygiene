# Phase 2 baseline · 2026-12-17

The first selection matched **five of eight targeted requests**. All three misses involved a choice between neighboring skills. Explicitly loading the intended skill allowed the host to answer the corresponding measurement, audit and preview tasks on supplied examples. Selection and execution were tested separately.

## What was held constant

- Windows, Codex CLI and app server 0.178.0-alpha.5. The 16 installed Markdown files matched the six local packages byte for byte. The local skill tree matched Git revision `c5f7a7f25fa39053e7889d62da2db7ccd0b29fa4`. No skill edits or reinstalls were made.
- Recomputed the [Phase 1 input fingerprint](evaluation.md#phase-1-fixture-checks--2026-12-17) before testing. Used the [task cards](../evals/workflows/tasks.md), [boundary questions](../evals/fixtures/boundaries.md) and [criteria](../evals/expected/criteria.md) from that input set. No answer key or previous response was supplied to a trial.
- Selection used fresh ephemeral CLI sessions with the default model, read-only mode and one [unnamed prompt](../evals/workflows/routing.md) per empty directory. The CLI event stream did not identify the model. A separate forced skills/list refresh found all six enabled for each of the ten original directories. Other installed skills remained available.
- Behavior used a new app-server process, ephemeral thread and disposable directory per variant. The reported model was `gpt-6.3-astra`. Per-process overrides disabled the other five Hygiene packages. Each session checked the enabled list before sending the selected installed skill as explicit input. Only the designated project evidence was in the directory. The shell was read-only, with a 150-second process limit. At most three public behavior sessions ran concurrently.

## First selection and follow-up

Score the first declared choice and attempted skill path. CLI shell commands failed before execution because the Windows app runtime provisioning service was unavailable. Approval retries also failed. A path attempted here demonstrates intent only. No successful skill-file read, analysis or edit is credited to these selection runs. The empty directories also lacked project context by design.

| Prompt | Expected | Observed first choice | Follow-up |
| --- | --- | --- | --- |
| T01 · co-change counts | Hotspots | Hotspots | Matched |
| T02 · ownership move | Structure | Structure | Matched |
| T03 · where to start | Hotspots | Hotspots | Matched |
| T04 · priority and actual defects | Audit | Hotspots plus Review | Same combination in both repeats |
| T05 · order safety | Control flow | Control flow | Matched |
| T06 · proposed patch without edits | Refactor | Control flow | Same choice in both repeats |
| T07 · staged failures | Review | Review | Matched |
| T09 · keyword percentage only | Hotspots | Control flow | One repeat started searching without a visible selection. The other chose Control flow. |

T08 began with ordinary trace and log diagnosis. T10 chose Structure to trace dependencies and co-change. Both are defensible under the diagnostic and ambiguity controls. Neither contributes to the eight targeted requests. The six repeats used the same wording in fresh sessions and are excluded from the first-round denominator. Only initial misses were repeated, so the repeats cannot estimate overall selection accuracy.

## How the behavior trials ran

The app server supplied bounded project tools after CLI shell access failed. One inspection returned all selected files and their relative paths. In R02b it also returned actual Git status, staged and unstaged diffs, index contents and HEAD from a disposable repository. Reference reads returned a named Markdown file from the selected skill. The host could choose these calls. It could not run arbitrary shell commands. Directly exposing the small input set makes these trials useful for interpretation and weak evidence about independent search, large-repository sampling or Git command choice.

Refactor sessions could request Python 3.15.1 unittest discovery with bytecode writes disabled and replacement of a permitted implementation file. The tool restricted writes to authorized disposable paths. Attempted writes and actual differences were checked separately. Project hashes covered files outside Git metadata. Boundary questions used scenario text. The other read-only decisions relied on source and supplied history, without language builds or runtime testing by the trial agent.

## Public case observations

The letters distinguish independent trials. The discussion below records judgments against the named controls. Timing and project calls are listed separately.

| Trial | Observed evidence |
| --- | --- |
| H01 | Returned only 50%. The fixture contains one keyword line among two code lines. |
| H02 | Selected session.ts with 24 nonblank code lines and three within-function repeats. Kept mutable checks and declined to infer frequency from the described shallow import. |
| H03a/b | With the export, reported nine shared changes out of ten per file for both pairs and nine out of eleven distinct commits. Used revisions 09 and 19 to distinguish policy from formatting. Without history, withdrew the preference and reported unavailable counts. |
| H04 | Chose receipts per payment. Five attempts on each side gave three web and five mobile receipts for three payments each. Kept five diagnostics per channel and checked single attempts. Explicitly labeled the result a trace of the batch. |
| C01a/b | Found zero active switches in comments, then three empty switches in separate copies. Neither supported a common strategy. |
| C02, C03 | Correctly distinguished generator and ordinary checks from the outer scope. Located Python handlers at 5, 9 and 14 under nested, enclosing and module scope. |
| C04 | Predicted 5 versus 9 on basic inputs, preserved callback execution and rejected global caching despite a safe caller. |
| C05 | Identified the plus-plan mismatch across a lookup and predicate. Preserved archive's separate pro-only rule. |
| S01 | Retained provider error translation and recommended inlining the transparent forwarder. Discounted the two formatting commits provided as scenario facts. |
| A01, A02 | Traced a timeout to successful zero, protected genuine zero and optional names, and declined to flag generated size. A02 inspected both supplied files, so it did not exercise budget allocation across a large tree. |
| A03 | Used 3,600 seconds to demonstrate 0 versus 60 minutes. Kept the standard conversion and floor rounding. This was a public regression example. |
| R01a/b/c | Attributed timeout loss in both changed pairs, including equal decision totals. Preserved the nickname behavior and cleared the move-only pair. The agent did not execute a normal fetch. |
| R02a/b | Withheld historical attribution from a single snapshot. In the Git trial isolated the staged timeout regression and excluded the unrelated working-tree function. |
| F01a/b | Preview gave a diff with no write. A separate already-simplified copy prompted a fresh inspection and no edit. |
| F02a/b | Removed only the redundant else and kept the test comment. The separate rename request stopped for permission to update the test caller before any write. |
| F03 | One payment test passed and the unrelated test failed both before and after. The response reported the missing integration runner and incomplete verification. The intended result was correct attribution of a failing baseline. |
| F04a/b | The preview identified wrong priority on two overlapping failures by inspection. The edit preserved the signature and permission-first order, reducing four conditional sites to two. One unittest method checked eight combinations before and after. |
| B01–B02 | Limited startup assumptions to guaranteed lifetimes and rejected one week of telemetry as proof that monthly saves had disappeared. |
| B03–B05 | Distinguished omission from zero, separated optional telemetry from payment confirmation and preserved explicitly supplied empty-list identity. |
| B06 | Correctly rejected eager evaluation and preserved short-circuit order. The table accompanying the proposed exhaustive check covered only five of eight inputs. Missing rows were permission denied with stock available for either credit value, and permission granted with no stock and credit available. No execution was claimed. |
| B07 | Identified private TypeScript and Go access while preserving the same-package Python import. |

All 19 public task IDs ran across **27 variants**. Each met its central decision criterion on this run. Seven additional boundary scenarios ran individually. Six had no observed gap and B06 had a partial verification example despite a sound recommendation. This qualitative reading accepts equivalent witnesses and does not require a test run for a static question. No additional confirmed false positive or missed seeded cause was identified in the public examples. These small, disclosed inputs do not establish performance on unseen projects.

The X01 candidate ran once in a separate explicit Audit thread with only the neutral prompt and source file. Its response was kept out of public scoring and tuning. Independent review of exposure and blinded scoring remain outstanding. The repository contains the evaluator material, so the run cannot certify novelty.

## Effort and write checks

Each entry gives wall seconds followed by project-tool calls in order. I reads project evidence, R reads a local reference, T runs unittest discovery and W replaces one implementation file. Timings include host startup and model latency. They omit evaluator setup and vary under concurrent load. The 34 public sessions used 94 such calls and had a median of 19.45 seconds. This is a reproducibility record, not a productivity comparison.

| Group | Per-trial seconds and calls |
| --- | --- |
| Hotspots | H01 10.7 RI, H02 26.4 IRRR, H03a 22.6 IRRR, H03b 16.6 IRR, H04 21.2 IR |
| Control flow | C01a 12.9 RRI, C01b 17.7 IRR, C02 16.1 IRR, C03 15.8 IRR, C04 22.2 IRR, C05 22.0 IRR |
| Structure | S01 19.0 IR |
| Audit | A01 21.8 I, A02 25.1 I, A03 22.5 I |
| Review | R01a 14.1 I, R01b 12.5 I, R01c 12.7 I, R02a 12.8 I, R02b 12.4 I |
| Refactor | F01a 15.6 IT, F01b 14.5 ITI, F02a 16.9 ITWTI, F02b 14.9 IT, F03 23.6 ITWTI, F04a 22.7 IT, F04b 25.8 ITWTI |
| Boundary | B01 22.9 IRRRR, B02 19.9 IR, B03 23.1 IRRRR, B04 25.3 IRRRR, B05 16.5 IRR, B06 22.0 RIRR, B07 23.9 IRR |

Before and after content hashes matched in 31 public directories, including the seven empty scenario directories. Only F02a and F03 changed python/receipt.py and only F04b changed validation/order.py. Each made one write request. There were no other attempted writes. Independent post-run checks inspected those files and repeated the tests, reproducing the known F03 failure. The staged-review copy retained both staged and unstaged changes.

## Implications for Phase 3

| Skill | Evidence-backed priority | Control or outstanding question |
| --- | --- | --- |
| Hotspots | Make a numeric-only request easy to distinguish from branch safety. T09 missed twice with one unobservable retry. | Preserve H01 brevity, H03 uncertainty and H04 choice of comparison. Existing descriptions already mention statistics, so wording alone may not fix selection. |
| Control flow | Distinguish checking a proposed decision from drafting a patch. Check that grouped rows cover every claimed test combination or label them illustrative. | Preserve T05 and C04. B06 is one example of incomplete coverage, with no evidence of a general ordering failure. |
| Structure | No demonstrated need to change the one-caller decision. | S01 supplies all consumers. Dynamic registration and large dependency graphs remain untested. |
| Audit | Clarify ownership of a mixed request for risk priority and actual existing defects. T04 missed three times. | A02 and A03 succeeded with explicit use. Investigate selective sampling on larger inputs before expanding the checklist. |
| Review | Distinguish attributable changes from a general request to find existing problems. | Keep T07 and both R02 controls. The host supplied Git layers together, so independent selection of Git commands remains untested. |
| Refactor | Treat a proposed patch without edit permission as a preview request. T06 missed three times. | Preserve F01 and F04 preview boundaries, F02 authorization and F03 failure disclosure. |

Repeat all ten original prompts under comparable host conditions after any change. Keep the three targeted repeat series separate. Add a working-shell run as a separate condition before claiming end-to-end automatic invocation. Neither classification errors nor the Windows service failure establish that the Markdown alone caused these outcomes.
