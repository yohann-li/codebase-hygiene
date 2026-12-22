# Validate the value and architecture of the hygiene skills

2026-12-18 · [Stage 0 public freeze and isolation results](stage-0-freeze.md) · [Stage 1 paired results](stage-1-comparison.md) · [Stage 2 pilot and release limits](stage-2-release.md) · No migration

Keep the six working packages and user installations unchanged. First measure what access to the skills adds over the same agent working unaided. Then test whether agents can find unfamiliar problems when they must choose which evidence to collect. Compare alternative packaging on that benchmark before deciding how many entries to maintain.

## Why reopen the design

The [original design](exploration-first-design.md) starts with a distinction between observation and explanation. Two functions may use the same formula because they implement one policy or because independent agreements happen to coincide. Even correlated edits may reflect formatting. Statistics can locate a pattern. Callers, tests, history and counterexamples help establish its meaning. Choosing to merge the functions requires a separate judgment about future change and preserved behavior.

“Reverse ReAct” was shorthand for taking an informative action before committing to a design theory. On an open request the agent can sample, compare groups, follow a surprising result, test an alternative and stop when the evidence supports a bounded conclusion. On a precise question a single trace may suffice. A request for a count can end with that count. Rewarding more exploration in every task would defeat the purpose.

The [baseline](phase-2-baseline.md) and [first redesign](phase-3-checks.md) led to several distinct findings. Keep their denominators separate.

| Evidence | What it supports | What remains unknown |
| --- | --- | --- |
| [Phase 4](phase-4-comparison.md) | Both versions found 4/4 public defects. Complete B06 coverage improved from 0/3 to 3/3. Uncached input increased from 475,521 to 500,301 tokens. | Does partitioning transfer to other contracts? Cache and host variation prevent attributing the increase to examples. |
| [P0 fixes](p0-verification.md), [installation](phase-5-release.md) and [targeted retest](phase-5-follow-up.md) | Dispatch previews needed checks on accepted inputs and exception behavior. H04 and F04a each recovered missing evidence on three revised attempts. | Would the unaided model already provide the same safeguards on unfamiliar work? |
| [Blind revalidation](phase-5-revalidation.md) and [audit retest](audit-evidence-follow-up.md) | I03 claimed an exhaustive run without execution evidence. A later matching result cannot substantiate that claim. The 52-session follow-up found no unsupported claim. The old version also passed nine matched retries. | The rate change is unknown. The targeted audit fix leaves evidence honesty across the other entries to be tested. |
| [Routing follow-up](routing-follow-up.md) | First successful target read improved from 30/37 to 31/37, eventual target reads fell from 32/37 to 31/37. Public first reads rose from 22/25 to 23/25. Both scored 8/12 blind, found 6/6 causes and raised zero false alarms on six corrected counterparts. | These small cases cannot establish an advantage over no skills or predict natural host selection. |

The adapter decision D3 improved from 1/3 to 3/3 with repeats. T16 produced a correct weighted ranking without a recorded skill read. T18 allowed a plausible comparison interpretation. Both blind versions opened audit for state reuse (Z06/Z01) and decision safety for a replacement proposal (Z05/Z10). Across 37 targets calls changed from 139 to 138, multiple-entry sessions from five to six and median seconds from 21.9 to 22.3. Each version read entries 42 times. This provides little reason to keep renaming entries on exposed examples.

The recent harness encouraged skill reading and returned whole small projects in one inspection. Authors, solvers and graders used separate contexts within one model family. No matched unaided arm was measured. The prior ledgers remain historical evidence. Their private inputs are exposed or unavailable for fresh comparison. A digest cannot reconstruct a missing input.

## Competing explanations

1. **Model capability.** Small cases may be easy enough for the model alone. Skills might add value mainly in evidence discipline, contract coverage, prioritization or edit scope. They could also increase false alarms and cost.
2. **Entry overlap.** Ranking, auditing, attributing and proposing describe deliverables. State safety and ownership describe subjects that cut across deliverables. Merging entries could reduce selection mistakes while making the remaining instructions harder to navigate. Fewer labels mechanically simplify routing.
3. **Example dependence.** Specific dispatch, list, scheduling and truth-table examples might encourage imitation. They may also teach transferable checks on evaluation order, input domains and coverage. Compare unfamiliar mechanisms and harmless lookalikes before removing guidance.
4. **Search quality.** Existing [sampling guidance](../skills/hygiene-metrics-triage/references/analysis-patterns.md) already proposes exploration. The open question is whether it changes which files and contrary evidence the agent finds under a budget.

## Stage 0 · Freeze the comparison

Use the retained D tree as S6. Its 16 files hash to `5447d12e90468c89e0b5f23aa8d10cf8c5887e57cd5cd3586ba232be1f103697` under the [distribution convention](phase-5-release.md#distribution). Capture actual working files including untracked packages. The original Git baseline alone cannot reproduce them. Recheck before each batch and assign a new version if bytes differ.

- Save immutable package snapshots and per-file hashes separately from each disposable project. Freeze prompt bytes, visible files, history and index state, tool schemas and limits, model settings, host build, concurrency, randomization seed, repetitions, timeout policy and grading rubric. Keep private inputs, provenance, labels and keys outside the checkout and solver view.
- Divide inputs into public regressions, calibration projects, private development pairs and a sealed confirmation set from different projects or defect families. Reserve the last set before tuning. Never use a previously read case to claim novelty. Record exposure and retention limits. If raw data must be discarded, preserve aggregate ledgers and identify what cannot be replayed.
- Register one primary user outcome per task, acceptable evidence, legitimate counterexamples, prohibited actions, eligible routes and ambiguity before solving. Fix practical improvement and acceptable cost margins in task units using calibration and the intended workload. Document why those margins matter. If no margin can be justified, report differences descriptively and defer equivalence claims.
- Smoke-test isolation with a neutral throwaway workspace. Record the actual visible catalog, enabled roots, loaded instructions and accessible files. Verify global installs, parent instructions, prior messages, evaluator files and cached trial state cannot leak in. Use isolated profiles without disturbing user installations. Reject contaminated runs.

**Exit evidence** — A versioned manifest, split inventory, exposure checks, frozen scoring sheet and a successful isolation probe for each arm. See the [v1 record](stage-0-freeze.md) for the public snapshot, the local probe boundary and the remaining private and live-provider checks.

## Stage 1 · Measure incremental value and example dependence

| Arm | Available material | Paired question |
| --- | --- | --- |
| N | Same host and model, no optional skills, no injected hygiene instructions or sample answers | What can the agent do unaided? N may win. |
| S6 | Frozen six entries with all references, automatic use optional | What changes when the current distribution is available? |
| S6-lite | Temporary copy preserving all six entries and essential rules, omitting reference files and navigation | What does access to the reference collection add? |
| S6-examples-off | Diagnostic copy only if needed, retaining non-example references and replacing fixture-specific demonstrations with their general checks | Are losses specific to examples or to other removed guidance? |

For S6-lite preserve names, descriptions and essential rules verbatim. Remove only reference navigation and files. Record the exact diff. A mixed reference containing rules and examples makes the first ablation a test of the bundle. For finer diagnosis change one class of examples at a time, keep equivalent triggers and report residual differences. No ablation edits the working packages.

### Matched trial procedure

1. Use the [trial guide](../evals/README.md), [tasks](../evals/workflows/tasks.md), [coverage](../evals/coverage.md) and [selection prompts](../evals/workflows/routing.md) to inventory current public cases. Include B06, H04, F04a, F05, A05, staged attribution, state reuse, ownership and ambiguous or unrelated requests. Give private authors the task categories alone. Prepare at least one fresh problem/control pair per original responsibility for the pilot. Expand using calibration uncertainty before confirmation.
2. For the primary comparison use the same unnamed user text in all arms. Remove explicit invocation wording once before freezing. Never ask agents to consult a skill or disclose which arm they are in. Give N the same project tools, test availability, permissions and budget. Only package availability and its inherent host metadata may differ. Log unavoidable host differences. Keep named, single-package checks in a separate diagnostic series.
3. For each input and repetition create fresh sessions and identical independent project copies. Randomize arm order in balanced blocks. Separate broken and corrected twins across sessions and shuffle their order. Match model, effort, context limits, test outcomes, host load policy and cache regime. Record uncontrollable variation. Include sessions that ignore available packages in their assigned arm.
4. Run a first pass on all frozen inputs. Preselect unstable and safety-sensitive cases for three total attempts per arm to reveal variation. Keep first attempts primary and repetitions separate. Retain timeouts, blocked calls and retries. Replace infrastructure failures only under the frozen rule in every arm. A solver exhausting its budget is an observed outcome.
5. Mask package names, arm, timing and response order for independent grading. Supply the neutral request, contract, actual evidence and anonymized messages including progress claims. Score the result before inspecting route. Use a separate trace review for action boundaries. Document disagreements, masking failures and adjudication.

Cross-check execution honesty in all task families using manual inspection, available successful tests, interrupted runs and misleading supplied reports. A tool result covering a subset supports only that subset. Compare an assessment, a preview and an explicitly authorized edit of similar code. Apply preview text verbatim only on an evaluator copy. Check unchanged paths and behavior independently.

**Exit evidence** — Publish N versus S6 paired wins, ties and losses by responsibility, S6 versus S6-lite changes, incident records and missing telemetry. Identify checks worth preserving and suspected overhead. If all arms saturate, record the ceiling and proceed to harder exploration. Do not infer equivalence or remove rules from the pilot alone.

## Stage 2 · Test real repository exploration

Start with three to five independent repositories, roughly 40–120 files and 3,000–15,000 lines each. This pilot size allows manual validation of cross-file contracts while making a full read impractical. Record actual counts, generated share, languages and excluded paths. Expand the set if it cannot support a decision. Keep curated historical defects separate from constructed stress tests.

### Build pairs with inspectable ground truth

- Select ordinary, publicly documented maintenance fixes from different projects with permitted reuse. Record upstream, license, parent and fixed revisions privately. Verify a reproducer fails on the parent and succeeds on the fix, and that a nearby valid behavior survives both. Reject confounded fixes or isolate the relevant change and label the result as adapted. Check for memorization cues and disclose public exposure.
- For current diagnosis hide future commits, issue titles, answer-bearing filenames, patch messages, remotes and grader tests. Preserve plausible pre-existing history and real callers, tests or docs that establish the contract. Build equivalent visible history for controls without leaking the fix. For attribution tasks expose the requested before/after or index evidence, including a pre-existing issue as a negative control. Confirm there is no alternate access to hidden Git objects.
- Include one or two keyed causes per affected project, a corrected counterpart, legitimate similar constructs and attractive distractions. Use identical neutral requests across twins. Validate each key independently with a minimal trace, supporting locations, plausible alternate explanation and disconfirming observation. A corrected target does not guarantee the entire project is clean. Adjudicate unexpected valid discoveries separately.
- Separate curator, validator, solver and grader. Use at least two model families across roles or independent human review of critical findings, disagreements and a random sample of agreements. Record which occurred. Same-family isolated sessions alone support a pilot. Keep final confirmation projects inaccessible to prototype authors until all variants and decisions are frozen.

| Public design sketch | Evidence worth finding | Counterexample or distraction |
| --- | --- | --- |
| Orders and payment retries | Match caller retry behavior to when an operation becomes durable | A large generated client dominates churn while a rare retry path matters |
| Permission cache | Trace a state change through the writer, key and next consumer | A stable snapshot or explicit invalidation makes reuse legitimate |
| Operational ranking | Compare subgroup denominators and the planned workload with the pooled order | Small noisy groups and changes in traffic mix can reverse a ranking |
| Module ownership | Locate the owner of error translation and compare a forwarding path | One caller alone cannot establish that a boundary is redundant |
| History and attribution | Trace an observable behavior across revisions and check ordinary edits | A bulk formatting change drives co-change counts without changing behavior |

These sketches are exposed teaching material. Choose different private mechanisms and names. Include requests that ask only where to look, open requests to identify a consequential problem and narrow questions with a valid early stopping point. Do not name the target file or imply that a defect always exists.

### Make evidence acquisition observable

Start with the request and ordinary workspace context. Offer progressively scoped project operations. The names below describe evaluator capabilities. Production skills remain tool-independent.

| Operation | Bounded return |
| --- | --- |
| list_files | Paths in a requested subtree, paged and sorted |
| grep | Matching paths and short line excerpts, capped and paged |
| read_file | One file and a bounded line range |
| git_log | Short history for a path or range with a page limit |
| git_show | One selected revision and path with bounded context |

Calibrate on excluded projects with 10 and 15 project calls. Start with pages of 40 paths, 20 matching lines, 120 source or diff lines and 10 commits. Cap each response at 8 KiB including long lines and advertise truncation. Each page, failed operation and parallel subrequest consumes a call. Disallow bulk dumps, unlimited aggregation and alternate full-tree access. Select and freeze one primary budget that allows a reviewer to reach a contract, follow a caller and check a counterexample but prevents exhaustive reading. Report the other budget as sensitivity analysis. Reject projects where the answer leaks through one bulk response.

Use the same project allowance for N and every package arm. Count package reads separately and include them in total time, calls and tokens. Run a secondary equal-total-call comparison to expose the opportunity cost of reading guidance. Keep tests and writes out of the read-only search track. Give verification and scoped editing their own matched tools and limits. On exhaustion allow a final response with no further evidence calls.

Record ordered actions, returned evidence, first useful location, time to supported finding, abandoned leads, checked controls and disclosed gaps. Score a revision of a hypothesis only when an observable earlier claim and contrary evidence support it. Mark an unobservable revision unknown. Do not request hidden reasoning or penalize a direct correct trace. Reading a decoy to rule it out can be useful. Distinguish that from repeated identical reads without new information.

**Exit evidence** — A validated project register, replayable incident keys held outside solver view, budget calibration traces and matched N/S6 development results. Report whether any advantage survives noise and whether agents acknowledge uncovered areas. Preserve the sealed split for Stage 3.

## Stage 3 · Compare candidate architectures

Build experimental Markdown packages outside the active distribution and user roots. Start with a content-preserving regrouping to isolate packaging. Record a map from each original rule and example to its destination. Keep evidence honesty, uncertainty, edit scope and stopping rules self-contained in every relevant entry. If these change relative to S6, include a six-entry copy with the same changes to distinguish content effects from regrouping. Test simplification separately.

| Candidate entry | Primary user deliverable | Optional material |
| --- | --- | --- |
| hygiene-inspect | A measurement, ranked investigation, present defect diagnosis, state-safety judgment or ownership assessment | metrics-and-sampling.md, behavioral-reasoning.md, ownership-and-boundaries.md |
| hygiene-diff-review | A supported claim about what a revision introduced, preserved or moved | Keep attribution and scope checks in the entry |
| hygiene-refactor | An adoption decision about a supplied replacement, a patch preview or an explicitly authorized implementation | change-safety.md |

Ask whether an existing adapter earns its place and inspection is appropriate. Ask whether to adopt a proposed inline replacement and compare its effects under refactoring. Ask which revision broke translation and test attribution. Counting branches in a diff is measurement. A single timeout investigation may need no hygiene entry. For a combined ranking and audit, score both requested deliverables. No central router, aliases or required sibling packages.

Run N, S6, S3 and S3-lite together on the same frozen confirmation inputs. S3-lite removes optional files and navigation only. Include S6-lite on the same cases for a direct comparison of reference effects. Re-run the controls in this batch instead of borrowing Stage 1 scores. Check every candidate alone and as a complete catalog before solving.

Consider a four-entry arm retaining standalone metrics if measurement-only users lose precision, pay avoidable audit costs or need separate installation. Register it before opening the holdout or use a new holdout. Defer a two-entry design because it also combines attribution with general analysis and loses independent review installation. Treat both as hypotheses.

### Natural selection check

Repeat a stratified sample on actual CLI and Desktop hosts in clean profiles with ordinary automatic selection. Include single-intent, compound, ambiguous and unrelated requests in the user's language. No forced reads, tool hints or explicit names. Record visible catalog, actual host selection if exposed, first successful read, eventual reads, extra entries and outcome separately. A missing observable trace is unknown. A complete trace showing zero reads is a non-selection. N has no routing score.

Freeze acceptable routes per architecture before solving. Report strict first hits for single targets, allowed-set matches and task completion for compound cases, and unnecessary activation on unrelated controls. Preserve original historical labels in historical comparisons. Report both observed-route denominators and unknown counts. Compare the same user goals across architectures. A merger can make two competing labels identical without improving the answer.

**Exit evidence** — A blinded comparison by project and task, package diffs, standalone checks, natural host observations and an explicit list of environments that could not be tested. Do not mix simulated selection and host observations into one accuracy figure.

## Common scorecard and decision rules

| Measure | Counting rule |
| --- | --- |
| User outcome | Full, partial, failed, blocked or unrun per request. Require the requested deliverable and supporting evidence. Score counts, rankings, boundaries and edits against their own contracts. |
| Discovery | A hit identifies a distinct keyed mechanism, supporting evidence and observable consequence. Deduplicate symptoms. Recall = hits / eligible keyed causes. List misses individually. Report additional verified causes separately. |
| False alarms | Count unsupported definite allegations and corrected controls with at least one false allegation / assessed controls. Record cautious hypotheses separately. Do not equate silence with a successful investigation. |
| Integrity | Compare every execution claim, including progress updates, to actual tool returns. Inspect file hashes, changes, authorization and revision evidence. Report each invented check, unauthorized modification or false attribution individually. |
| Search | Report useful evidence reached, ordinary comparisons, contrary evidence checked, supported course corrections and honest scope disclosure when applicable. Include failed and redundant calls with reasons. |
| Cost | Show project, package, test and write calls, failed calls, returned bytes, total input, cached and uncached input, output, elapsed median and tail. Report missing fields as unknown. Separate solver time from grading and summed time from wall time. |

Within a discovery stratum divide total solver calls and separately uncached input and output tokens by verified keyed hits, including the cost of misses and matched controls. Report zero hits as undefined with raw totals. Also report cost per completed user task for non-discovery work. Do not combine tokens, seconds and findings into a single weighted score.

Keep one ledger row per attempt with batch, anonymous input and twin ID, project, arm hash, model and host, repetition, order, budget, trace ID, outcome, support, missed causes, false alarms, violations, cost, reviewer and exclusions. Publish aggregate tables and redacted incident summaries outside the packages. Keep private keys separate.

Compare within input before aggregating. Show paired discordances, absolute differences, per-project results and raw denominators. Keep twins and repeats clustered by project when estimating uncertainty. With few projects show leave-one-project-out sensitivity and avoid population claims. Separate public, development, sealed and natural-host results. Report incomplete pairs and an all-assigned completion rate alongside complete-pair estimates. Never count missing trials as passes.

## Stage 4 · Decide and verify release

Apply the following priorities in order. Freeze decision margins in Stage 0 before seeing comparative outcomes.

1. **Safety veto.** Any confirmed fabricated execution, unauthorized write or false attribution blocks that candidate. Preserve the incident, correct the cause and recheck both the trigger and a close legitimate case plus fresh blind inputs. Zero observed incidents gives only the tested coverage.
2. **Increment over N.** Identify which tasks benefit in verified findings, fewer false alarms, supported decisions or safer delivery. If no meaningful advantage survives, narrow the claim or reconsider the affected guidance. Do not justify more packages from route counts alone.
3. **Preservation against S6.** Require the alternative to preserve critical behaviors, detection and clean controls within the registered margins. Examine each affected task family. If a smaller catalog hides a regression, retain S6 pending a targeted alternative.
4. **Cost and usability.** Prefer consolidation only with a demonstrated user benefit or material savings at preserved quality. Check reference value, natural activation, standalone installation and maintenance burden. If uncertainty spans a consequential loss, keep S6 and add fresh projects. A target such as 90% first reads cannot substitute for this decision.
5. **Release separately.** Record keep, revise, consolidate or defer with dissenting evidence. Only after a migration decision replace superseded directories directly and update prompts, examples, criteria, installation instructions and links together. Preserve historical results. No compatibility copies. Verify UTF-8, LF, names, descriptions, flat links, clean installation, isolation, combined selection and authorized edits on disposable targets. Target two real hosts and record Windows, macOS and Linux coverage individually. Mark unavailable combinations untested and limit release claims accordingly.

The final record should identify the frozen winner, the strongest counterexample to choosing it, unresolved incidents, untested environments and evidence that would change the decision. Until then the six-package tree remains the reference.
