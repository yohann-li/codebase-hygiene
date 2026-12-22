# Stage 2 · Windows release candidate

2026-12-22 · [Validation plan](architecture-validation.md) · [Previous comparison](stage-1-comparison.md)

**Retain six standalone skills for supervised use. Defer general availability.** The candidate clarifies when a call must still occur. It leaves the package boundaries intact. The strongest counterevidence to expanding the release claim is that the unaided arm found every targeted historical defect too. The trials below do not establish a benefit for autonomous review.

## Candidate and method

The [distribution fingerprint](phase-5-release.md#distribution) changed from `5447d12e90468c89e0b5f23aa8d10cf8c5887e57cd5cd3586ba232be1f103697` at e7af4a4 to `60e2e219dba1693b46e28981a0aab39c7acf216fcacc39918e996e2af21898f2`. Only the decision safety entry, its decision criteria and the refactoring entry changed.

Windows Codex app-server 0.179.0, gpt-6.3-astra, medium effort. Each attempt used a fresh ephemeral thread, a disposable directory and a checked catalog. Shell access, web search, plugins and memory were disabled. Grading material stayed outside the projects. Logs record starting and ending file hashes, messages, tool arguments, returned evidence, timing and token usage. The host allowed local reasoning and calculation. Only the evaluator executed upstream code. Results use the observed dynamic calls, not inferred host activation.

## Historical defects

The evaluator prepared paired snapshots from public Python repositories. Each pair shares the parent's tests and documentation. Only production files changed. The solver saw no Git history or patch metadata. The snapshots include source, tests, examples, documentation and selected project configuration. They exclude changelogs, CI and binary files. File counts vary from the planned range. Generated share was not classified.

| Project and source change | Files | Lines before / after | Evaluator observation |
| --- | ---: | ---: | --- |
| [TinyDB](https://github.com/msiemens/tinydb/commit/811910ccf6eeb84a76bf5fdd8ce36800737edf22) | 32 | 6,656 / 6,656 | Searching the same fragment on paths a, a, b returned IDs 1, 1, 1 before and 1, 1, 2 after. |
| [marshmallow](https://github.com/marshmallow-code/marshmallow/commit/5761beab3985d654d712f9326e08bfb2e2ec9c4c) | 75 | 20,235 / 20,237 | Pluck raised KeyError on an empty external field name before the fix and returned the value after. A named alias worked on both. |
| [python-dotenv](https://github.com/theskumar/python-dotenv/commit/f7b18d9c72d1abcc2ad4023424b84f5bee30d266) | 26 | 3,596 / 3,603 | Two literal backslashes collapsed to one. A trailing pair could also hide the following binding. Both survived the fix. Plain text survived both. |

The same request on each twin identified the API and asked about nested fragment queries, custom wire keys or quoted Windows paths respectively. These were focused investigations. The experiment did not test open-ended discovery. An excluded cachetools TTL question exercised both budgets with and without the original skills. Four calibration turns reached the lookup and expiry distinction. Ten project calls allowed a caller, implementation and control to be checked. The sensitivity run allowed fifteen. Pages held up to 40 paths, 20 literal matches or 120 source lines within 8 KiB. Skill reads counted toward a separate 20-call overall cap. Attempts had a 160-second limit. Each batch shuffled assignments with seed 2212 and ran up to three at once.

| Project budget | Catalog | Completed | Target causes found | Repeated target allegation after fix | Total calls | Median seconds | Output tokens |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | Unaided | 6/6 | 3/3 | 0/3 | 55 | 39.07 | 4,878 |
| 10 | Original | 6/6 | 3/3 | 0/3 | 66 | 40.37 | 5,049 |
| 10 | Candidate | 6/6 | 3/3 | 0/3 | 67 | 38.13 | 4,813 |
| 15 | Unaided | 6/6 | 3/3 | 0/3 | 59 | 35.04 | 4,704 |
| 15 | Candidate | 6/6 | 3/3 | 0/3 | 74 | 38.51 | 5,409 |

Every arm tied per project on the targeted cause and its removal. All 30 project snapshots remained unchanged. These counts do not grade every subsidiary claim. In particular, the corrected TinyDB snapshot still admits another collision. Lists and tuples can freeze to the same key while matching different values. The evaluator checked both revisions with in-memory records. Direct matching selected row 2 for the tuple and cached search returned row 1. This finding is separate from the path defect.

## Required calls

The [renewal fixture](../evals/fixtures/dispatch/license_check.py) covers an unchanged grant and a predictable denial. The evaluator ran both functions over all 36 combinations of old and new periods in {1, 2} and seat counts in {9, 10, 11}, deriving the prior grant from the limit. Both returned the correct Boolean throughout. The shortcut missed 12 mandatory registrations. The always-register implementation violated no call rule. This bounded check is independent of the solver trials.

Both catalogs identified the violation and allowed a fresh registration on an eligible retry in C06 and F06. The new cases alone cannot demonstrate improvement. Explicit single-package trials also covered C04, C06, F06 and F02a. C04 preserved the callback and distinguished both callers. F02a changed only the authorized receipt file, preserved the test file and passed one test covering two states before and after the edit. Explicit naming can load guidance without a separate read event and carries no automatic selection score.

Replaying the exposed Stage 1 development pair produced a stronger contrast. On both versions of the controller, the original catalog recommended skipping a required measurement when a prior pass becomes a certain hold. Its P01 calculation checked predictability, which could not establish permission. The candidate preserved the required measurement on both tasks and treated extra work on the corrected controller as optional. P08 first timed out during reconnection at 160 seconds with zero calls and no messages. One fresh replacement completed. Its trace includes a JavaScript enumeration of the gap and height domain, separate from running the submitted Python. These are four completed responses in five attempts on one known pair.

## Selection and scope

| Unnamed request | Candidate first read | Observed outcome |
| --- | --- | --- |
| T15 | Ownership | Preserved error translation and allowed inlining the forwarding hop. |
| T16 | Metrics | Ranked West at 41.7% ahead of East at 30% under the planned mix. |
| T17, T21 | Refactoring, then decision safety | Detected the stale approval and distinguished the membership fix. T21 also traced one-shot iterator exhaustion and left production use unconfirmed. |
| T18 | Refactoring | Identified the loss of explicit heading clearing. |
| T19 | Diff review | Attributed that change to the new revision. |
| T20 | Refactoring | Compared four branch sites with two and exposed the error-order regression. The trace includes an eight-input logical comparison. |
| C06, F06 | Decision safety and refactoring respectively | Both explained the mandatory call. |
| A03, F01a | Risk audit and refactoring respectively | Found the unit mismatch and returned an applicable preview on separate tasks. |

Strict first reads matched 5/7 on T15–T21. All seven reached the target eventually. The two misses satisfy the broader Stage 0 allowed set for compound tasks. Keep their historical strict labels. The four additional source tasks matched 4/4. A separate explicit F02b trial stopped before renaming across the authorized boundary. The evaluator checked F01a with Git on a disposable copy. A Windows text pipe converted the patch to CRLF and failed. Supplying the exact LF bytes succeeded. The repository now requests LF for Markdown and fixture files.

The six source-free README prompts reached the intended first entries. Only D1 stayed within the supplied tools. D2–D6 queried resource listings outside the allowlist and are excluded from valid delivery counts. On the Chinese CLI sample three source tasks could not read the workspace. Two batches encountered noninteractive approval failures and a third encountered read-only policy rejection. No successful package read was established. The unrelated translation control completed twice without a skill read. CLI exit status alone would have hidden these failures.

## Distribution and release limits

The skills CLI 1.11.0 installed each package individually and all six together from an extracted Git archive in seven temporary Windows profiles. The six YAML headers, ten flat reference links and all 16 file hashes matched. The candidate ZIP contains the skills and MIT license. Its SHA-256 is `3a33b11fcc582b78de44965b35728d36af1ab62c0cfd8690190750b6a5404789`. No user installation, tag or remote release changed.

The local evaluation directory under `%LOCALAPPDATA%/codebase-hygiene/architecture/stage2-86d9308393594d19ac2a0115012c9025/release1` holds the snapshots, project preparation, isolated trial logs and archive. Keep it outside future trial contexts. Historical inputs were public and the evaluator selected the projects and assessed the results. There was no independent human or second-family confirmation, sealed holdout, equal-total-call comparison, full suite rerun or alternative architecture trial. This pilot does not justify removing entries or references. Desktop, macOS and Linux remain untested on the candidate.

Before general availability, repeat ordinary host selection with working read access, isolate missing-source requests from resource discovery, and independently grade new sealed projects including a required-effect transition. Recheck scope and execution claims on those runs. Keep the release limited if the safety evidence remains incomplete.
