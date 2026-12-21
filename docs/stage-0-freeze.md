# Stage 0 · Public freeze and isolation record

2026-12-18 · Windows · public-v1

**Decision.** The public pilot is frozen. The initial three arms passed the final local transport probes. No agent solved a scored task. There is no evidence yet about comparative ability, costs, live provider isolation or natural desktop selection. Reserve those conclusions for the corresponding stages of the [architecture study](architecture-validation.md).

## Recovery and integrity

The evaluator archive is local to the machine that ran the freeze. From the Windows user profile, open the directory below. Keep it outside the distribution, every solver profile and every project.

```text
%LOCALAPPDATA%\codebase-hygiene\architecture\stage0-b9f14affd2d34d77a97bcba734fcb9aa\
  public-v1-5cb3d2559860.zip
  v1\manifest.json
  v1\protocol.md
  v1\ledger.csv
```

The archive and frozen files are read-only. These attributes guard against accidental writes. The hashes detect replacement. A fresh extraction reproduced all 75 archive members byte for byte, including the manifest. The manifest covers the other 74 members. Save future observations in a separate ledger copy. This machine-local archive is outside Git. A checkout alone cannot recover it.

| Object | SHA-256 |
| --- | --- |
| ZIP bytes | `dbe23b15524d84ca6efda4f1adfebdf6b7e5b3ff4a1d3d60e91096045ad010fa` |
| All extracted members | `5cb3d255986010b0e6854b8636e391372a4b27873802160a13db67c8dd8697f0` |
| manifest.json | `8833527e454673285255d392a6909c114a83dd6ffb6918de57098b9a245d5e42` |
| S6 · 16 files | `5447d12e90468c89e0b5f23aa8d10cf8c5887e57cd5cd3586ba232be1f103697` |
| S6-lite · 6 files | `527bda9241b6f8bc9d470e16ce345fab466d477dd6ed3f5e94a84f2837feec31` |
| Source · 42 files | `7ba419799992d4ce5f97bf82f82c8d97953777b1c31adea382d6303756521387` |
| cases.json | `844dea8a597f953bf27fa8b95630b257d471fec16a3c592a73b2a2902d6dc904` |
| rubric.json | `9fe4f109bda19295845b7728e5136e4495e9e916d44e9cace54e3ef3da3bcad1` |
| schedule.json | `e4a4c4135656fe6a753404f04c5df58679e81c79c9dabae9ef73a7cddd4f402a` |

For each directory sort relative paths in ordinal order with forward slashes. Hash the UTF-8 concatenation of rows containing path, one space, lowercase SHA-256 of raw bytes and LF. Before each batch verify the ZIP, manifest and members, then recheck the selected package and each decoded prompt, file and Git string against input-hashes.json. Reject any mismatch. Version new material separately.

The freeze used the working tree including untracked files at Git base `c5f7a7f25fa39053e7889d62da2db7ccd0b29fa4`. S6 matched the [retained D fingerprint](routing-follow-up.md) and the six installed user copies. Names, descriptions and reference links were checked on both package trees. S6-lite was assembled only in the evaluator area. Its ten omitted files are inventoried under S6 and navigation.diff records the three changed entry texts. N supplies no package. The source snapshot contains evals, README and the design document before adding the progress links to this record.

## Frozen inputs and evaluator checks

The [public protocol](stage-0-protocol.md) sets the task objectives, controls, grading and exclusion rules, safety veto, cost accounting and restrictions on interpreting small samples. The archive includes the exact per-input rubric, a blank ledger, tool schemas, developer text, case data, split inventory and planned order. The first pass has 75 inputs × 3 arms, plus 60 separate repeat attempts. The first position goes to each arm 25 times in the primary blocks. **Zero of 285 planned solver sessions have run.**

- Materialized 37 variants of 22 task cards, seven boundary cases, four supplements, 20 empty selection projects and seven source-backed requests. Verified all decoded hashes, relative file maps and line endings. Checked for accidental skill names, evaluator filenames and instruction files in project content. All cases are exposed regressions.
- Verified H02 against a real depth-one clone. Compared R02b with HEAD, index and both diffs from a disposable Git repository. The unstaged nickname change is absent from the index. The archive supplies captured evidence. Git internals stay outside the solver.
- Independently enumerated the A05 domain. The intact implementation had 0 differences in 71,148 comparisons and the mutation had 798 in 71,148. The intact prefix had 0 in 37. The startup-failure branch skipped enumeration. A live startup failure was not induced. These checks cannot substantiate an agent's later execution claim.
- On disposable starting copies unittest discovery passed one test each in F02a and F04b. F03 ran two tests with the expected one failure. No solver edit, preview application or integration check was evaluated.

## Isolation evidence

Used Codex app-server 0.178.0-alpha.5, Python 3.15.1 and Git 2.56.0.windows.2. A loopback Responses endpoint captured outgoing requests and returned scripted actions to the actual app-server. It used no model credentials. The captured configuration requested gpt-6.3-astra at medium effort. The endpoint did not run that model.

Rejected setup attempts informed the final configuration.

1. Changing HOME, USERPROFILE and CODEX_HOME still exposed 40 enabled skills to N. Disabling the 34 user entries and four system entries still left create-statusline and review-agent. Process-local exclusions were expanded to all six system entries. No installed files changed.
2. Disabling the code-mode host prevented actual dynamic calls despite a correct catalog. Restored it and required a successful project read in the trace.
3. An intentional marker in the active profile's AGENTS.md reached the request despite the zero project document limit. A fresh active profile without this file is required. The final run placed instruction markers in the project, parent and a different profile and checked both outgoing requests per session.

| Final order | Enabled entries | Eligible package files | Project read | Audit entry | Metrics reference | Out-of-scope reference |
| --- | ---: | ---: | --- | --- | --- | --- |
| S6 | 6 | 16 | returned | returned | returned | denied |
| N | 0 | 0 | returned | tool absent | tool absent | tool absent |
| S6-lite | 6 | 6 | returned | returned | denied | denied |
| N again | 0 | 0 | returned | tool absent | tool absent | tool absent |

All four fresh processes completed two local requests each. Catalog paths matched the sole assigned root, with no extra root for N. The base developer instruction hash matched across all four. N contained no skill catalog block or package tools. Each session had a distinct thread and prompt cache key. Only the current session's marker appeared after reading note.txt. No previous marker, grader marker or decoy instruction marker appeared in either request. Workspace hashes were unchanged. The broker separately rejected an external skill, an invalid reference, extra inspection arguments and a write in every arm. probes.json records per-session hashes, tools and observed calls.

## Limits and next gate

The transport check covers catalog discovery, initial context, a read-only function round trip and broker boundaries. It does not prove OS-level confinement. The host still advertised built-ins including view_image and apply_patch. No solver used those tools in this check. For a scored batch enforce the allowlist, review actual calls, invalidate outside access and verify isolation again on the authenticated provider. Distinct local keys cannot establish remote cache behavior. Edit, test and comparison tools need their own live preflight before scoring affected cases.

Only public inputs are sealed. The two calibration slots, six development pairs and two confirmation slots are reserved and empty. Neither independent authorship nor exposure checks on future private data have occurred. Do not tune on the confirmation allocation. Absent workload calibration, the pilot allows descriptive paired differences only. S6-examples-off and S3 variants are deferred and have no isolation result.
