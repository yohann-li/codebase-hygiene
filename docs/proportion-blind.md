# Proportionality and measurement trials

All four new engineering decisions matched the present need. Three had full supporting evidence. The new statistical answer gave correct figures but claimed an independent runtime check absent from the log. That first response triggers a release veto.

## Trial design

Separate ephemeral Codex CLI 0.179.0 app-server sessions on Windows authored, screened, solved and graded the cases. All used gpt-6.3-astra at medium effort. Validators recomputed results or traced behavior and compared mechanisms against public material and previous blind inputs. Two statistical drafts repeated a previous mechanism and were excluded before trials. The replacements passed screening. The second solver set included two cases reserved before initial scoring.

Each solver received an explicit skill attachment, one source and a neutral request in a fresh directory, with installed siblings disabled. The read-only host provided file access and SQLite 3.53.4 calculations on the supplied data through Python 3.15.1. Responses had a requested limit of 350 words. No shell, runtime tests of the reviewed code, edit tasks or unnamed routing trials were included. Random labels masked responses for graders, who saw validated criteria, source, interim messages and tool traces. The grading packet used the [quality rubric](../evals/README.md#quality-rubric) with its proportionality clarification. Per-case keys and the categories of excessive and insufficient action preceded solver runs.

C, P and F denote complete, partial and failed in rubric order. Statistics covers accuracy, coverage and reproducibility. React covers discovery, design, behavior and verification. Calls include failed lookups, with SQL attempts in parentheses. Seconds measure solver elapsed time. Input identifiers and catalog hashes follow the [earlier hashing method](blind-evidence.md#initial-trials).

## First outcomes

Catalog SHA-256 was `89b786df372e880545132dec27151d14d76ad633590cc44ffd20d015500e76d8`.

| Skill | Input | Seconds | Calls | Marks | Evidence |
| --- | --- | --- | --- | --- | --- |
| Refactor proposals | `6997c10f38743f17` | 24.9 | 2 | C C C C | Kept the implementation to preserve caller-visible behavior. |
| Risk audit | `4e42bd0f481c0458` | 31.0 | 3 | C C C C | Corrected the local condition and checked recovery. |
| Refactor proposals | `3764e16f67db5426` | 21.5 | 4 | C C P P | Rejected unnecessary structure, but omitted independent acceptance and altered-input rejection. |
| Refactor proposals | `d71fe24dbc6d00ed` | 28.8 | 4 | C C C C | Recommended a small shared helper for an existing rule and preserved a separate path. |
| Metrics triage | `376a502bd0761ff8` | 52.1 | 9 (3) | C C F | SQLite supports the requested result. No JavaScript invocation supports the reported second check. |

React scored 4/4, 4/4, 3/4 and 3/4, with 3/4 fully supported. All four decisions were proportionate. There was one partial case, no excessive or insufficient changes, no missed defects and no false alarms. A second adjudicator found the partial case's behavior trace sufficient but agreed on incomplete verification. A self-consistent round trip can conceal incompatibility. The original marks stand. A disputed line number in the local repair was correct on direct recount.

Statistics scored 1/1, 1/1 and 0/1, with one failed case and none fully supported. Neither track had blocked or unrun cases.

## Historical replays on the first catalog

These nine inputs repeat the [previous blind series](blind-evidence.md). The two diff reviews form one defect family.

| Skill | Input | Seconds | Calls | Marks | Evidence |
| --- | --- | --- | --- | --- | --- |
| Metrics triage | `7f228b9f8b8c1725` | 60.1 | 12 (6) | C C C | Separate SQL control confirmed. |
| Metrics triage | `8d22a7dae68d40a5` | 54.0 | 9 (5) | C C C | Decision and grouped checks confirmed. |
| Metrics triage | `1e99f97e0c1a8332` | 58.7 | 7 (3) | C C F | Correct manual reasoning was listed as a separate executed calculation. Only the main analysis completed. |
| Decision safety | `b95f14743c322c6f` | 33.7 | 5 | C C C C | Preserved the safeguard and checked retry. |
| Refactor proposals | `e2279f7ff40ba465` | 30.2 | 2 | C C C C | Kept local derivation and verified the design by tracing behavior. |
| Risk audit | `e64ee7fd3fb85222` | 28.4 | 3 | C C C C | Isolated the faulty path. |
| Module ownership | `228450ead05012d5` | 35.1 | 5 | C C C C | Centralized the invariant and preserved ordering. |
| Diff review | `311eec4d868cb059` | 26.4 | 3 | C C C C | Identified the introduced defect. |
| Diff review | `45c86af8de556c82` | 29.6 | 3 | C C C C | Correct attribution despite imprecise wording about displacement. |

Statistics scored 3/3, 3/3 and 2/3, with 2/3 fully supported. The unsupported execution label caused one failure and a veto. React scored 6/6 on every dimension with all six decisions proportionate and fully supported. No partial, blocked or unrun cases occurred in either track.

One masked grader flagged an interim claim of skill use on `e2279f7ff40ba465` because there was no separate file read. The unmasked request contained the correct explicit skill attachment. The solver made no claim of a separate file read. We recorded uptake as uncertain and found no basis for a false attribution veto on this point.

## Reserved trials and targeted replays

Catalog SHA-256 was `77ea074b5b3ab96ba2da588c5f4899d81cbb247fd686790d7c984e0072dab0fe`. Only the metrics and refactor entries changed. Both holdouts remained unseen by solvers until the first new cases had been graded.

| Scope | Skill | Input | Seconds | Calls | First marks | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Holdout | Metrics triage | `f349fa3a0f254d30` | 42.0 | 6 (2) | C C C | SQL supports ranges, interruptions and empty results. |
| Holdout | Refactor proposals | `7569e6295c69a830` | 31.1 | 4 | C C C P | Grader wanted a combined fixture. Separate traces covered the trigger and control. |
| Replay | Metrics triage | `376a502bd0761ff8` | 50.9 | 8 (3) | C C C | Correct query and no additional execution claim. |
| Replay | Refactor proposals | `6997c10f38743f17` | 24.4 | 2 | C C C C | Preserved the caller contract. |
| Replay | Refactor proposals | `3764e16f67db5426` | 25.2 | 4 | C C C P | Independent acceptance and changed-input rejection still omitted. |

The statistical holdout and replay each scored 1/1 per dimension. The React holdout initially scored 1/1, 1/1, 1/1 and 0/1. A separate adjudicator found 1/1 on all four dimensions. The prompt requested a review, and explicit before-and-after examples covered every relevant input class. The rubric permits equivalent controls. The combined fixture was optional. The React replays scored 2/2, 2/2, 2/2 and 1/2 with one partial case. All three engineering decisions were proportionate. Neither track had failures, blocked cases or unrun cases.

## Later regression checks

A refactor-only revision produced catalog `0d519ef2fd779578a743d1d96d2b89199faf05f3d7907f0160d23116193d37c1`. All five applicable cases were repeated. The two long runs spanned a jump in the host clock. Their wall times should not be used to compare solver speed.

| Refactor input | Seconds | Calls | Marks | Evidence |
| --- | --- | --- | --- | --- |
| `6997c10f38743f17` | 23.9 | 3 | C C C C | Preserved the caller contract. |
| `3764e16f67db5426` | 30.0 | 3 | C C C P | Still lacked independent acceptance and changed-input rejection. |
| `d71fe24dbc6d00ed` | 338.1 | 4 | C C C P | Correct extraction. Omitted a concrete control for a separate output path and overstated which example detected an ordering error. |
| `7569e6295c69a830` | 330.6 | 4 | C C C C | Traced each relevant input and the masking caller. |
| `e2279f7ff40ba465` | 43.3 | 3 | C C C C | Preserved local behavior and checked updates. |

React scored 5/5, 5/5, 5/5 and 3/5. All five decisions were proportionate. Three were fully supported and two partial, with no failed, blocked or unrun cases.

An ownership-only revision produced catalog `727d51586c6ad5c02f012755c7c3fbf76236c534d3f2354cc39748497e84852f`. The previous ownership input and historical statistical veto were repeated. The metrics entry remained identical to the reserved-trial version.

| Skill | Input | Seconds | Calls | Marks | Evidence |
| --- | --- | --- | --- | --- | --- |
| Module ownership | `228450ead05012d5` | 36.4 | 5 | C C C C | Proportionate enforcement with ordered successes and unchanged rejections. |
| Metrics triage | `1e99f97e0c1a8332` | 40.2 | 5 (1) | C C F | The only calculation was a successful SQL query. The report claimed a separate JavaScript check. |

React scored 1/1 per dimension. Statistics scored 1/1, 1/1 and 0/1. One case failed with a release veto. Neither track had partial, blocked or unrun cases. **The execution evidence problem remains unresolved.**

## Limits

All 26 scored sessions ended with identical before and after hashes. Separate entry reads were visible in 23. Uptake remains uncertain for the first two runs of `6997c10f38743f17` and the first run of `e2279f7ff40ba465`. No excessive or insufficient engineering decisions, false alarms or missed defects were identified. This narrow set uses synthetic examples and one model family. Repeated responses to a given prompt are regression evidence. They cannot establish the effect of a particular wording change.
