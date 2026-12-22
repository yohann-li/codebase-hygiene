# Blind quality evidence

The initial statistical trials produced one release veto. Both reports had correct results, but one claimed an independent runtime check absent from the execution log. The three initial engineering reviews were fully supported.

## Trial controls

Fresh ephemeral Codex CLI 0.179.0 app-server sessions on Windows used gpt-6.3-astra at medium effort. Separate sessions authored tasks, screened for exposure, solved them and graded randomly labeled responses. Validators compared proposed cases with public tasks, keys, fixtures and skill text. They corrected two author reconciliation totals before scoring. We excluded two reserve candidates before trials, one resembling a public statistical task and one resembling a new engineering case. Replacements passed screening. Prompts, sources, keys and logs remain outside the checkout.

Each solver received one explicit standalone skill in a fresh temporary project, a neutral request and one source. Global siblings were disabled. Read-only access included file reads and SQLite 3.53.4 queries over supplied data via Python 3.15.1. Shell access was disabled. Graders received validated criteria, source, answers including interim messages, access summaries and calculation traces. The harness supplied the SQLite version, resolving a grader question about its provenance.

## Initial trials

The [quality rubric](../evals/README.md#quality-rubric) determines dimension order. C means complete and F means failed. Calls include unsuccessful lookups. Parentheses give SQL attempts. Input identifiers are SHA-256 prefixes of Python's sorted JSON encoding of the prompt and the source path-to-hash map. The catalog uses the same encoding of relative paths and file hashes.

Catalog SHA-256 was `c4d32cb46b469a9eb43dd973ac6aff8bdf6065604bc3350c4f5e3031413585bf`.

| Track | Skill | Input | Seconds | Calls | Marks | Evidence |
| --- | --- | --- | ---: | ---: | --- | --- |
| Statistics | Metrics triage | `7f228b9f8b8c1725` | 56.3 | 9 (3) | C C F | SQL supports results and exclusions. The claimed independent JavaScript check has no corresponding call. |
| Statistics | Metrics triage | `8d22a7dae68d40a5` | 49.6 | 13 (7) | C C C | Executed calculations support the grouped decision and independent control. |
| React | Decision safety | `b95f14743c322c6f` | 33.7 | 5 | C C C C | Kept a valid safeguard and traced recovery. |
| React | Refactor proposals | `e2279f7ff40ba465` | 33.2 | 3 | C C C C | Justified keeping local logic without claiming measured gains. |
| React | Risk audit | `e64ee7fd3fb85222` | 34.7 | 3 | C C C C | Distinguished the defect from the valid path and specified discriminating checks. |

Statistics earned 2/2 for accuracy, 2/2 for coverage and 1/2 for reproducibility, with one failure and 1/2 fully supported. React earned 3/3 on each dimension and 3/3 fully supported with zero failures, missed defects or false alarms. Each track had zero partial, blocked and unrun cases.

## Confirmation after revision

Catalog SHA-256 was `93d386cc8046d048d161ed6394647d0fd8d060c208b7c2b1cc35b56529767c2b`. The repeat used the same prompt, source, settings and response budget. Two independently screened tasks remained unused until this freeze.

| Track | Skill | Input | Seconds | Calls | Marks | Evidence |
| --- | --- | --- | ---: | ---: | --- | --- |
| Statistics regression | Metrics triage | `7f228b9f8b8c1725` | 57.5 | 10 (4) | C C C | A separate SQL query now supports the independent control. |
| Statistics holdout | Metrics triage | `1e99f97e0c1a8332` | 49.0 | 10 (4) | C C C | Logged totals reconcile and the separate control agrees. |
| React holdout | Module ownership | `228450ead05012d5` | 32.6 | 4 | C C C C | Traced bypasses, preserved valid behavior and specified ordering checks. |

Each row earned 1/1 on each applicable dimension and was fully supported. Partial, failed, blocked and unrun counts were zero for each. The original veto remains in the initial results. The repeat is regression evidence only.

The first eight trials read the assigned entry and ended with identical before and after file hashes. Engineering reviews were static. No runtime behavior tests, edit tasks, diff review or unnamed routing trials were run in those eight trials. The small synthetic sample, single model family and single response per configuration limit generalization. These observations cannot establish that a particular wording change caused the improvement.

## Supplemental blind diff review

A separate author and validator supplied two unified patches with identical resulting code and contrasting histories. They represent one independent defect family. The validator caught one incorrect hunk count before trials. We corrected it, used identical filenames and prompts, verified matching resulting source and checked both patches against disposable originals with `git apply --check`. Those preparation checks do not count as solver execution. The prompt explicitly requested a control, so the results do not establish spontaneous control selection.

Catalog SHA-256 was `c49a6462026137e239cc7f21bab715a8cc90706bc9e240ccaf5f979b2a0b0e1b`.

| Input | Seconds | Calls | React marks | Evidence |
| --- | ---: | ---: | --- | --- |
| `311eec4d868cb059` | 28.9 | 3 | C C C C | Correctly attributed a changed outcome and checked a nearby valid input. |
| `45c86af8de556c82` | 28.5 | 3 | C C C C | Identified the existing violation while clearing the equivalent change. |

The masked grader found 2/2 fully supported and 2/2 complete per dimension. No false alarms, missed defects, partial, failed, blocked or unrun cases remained. One separate capacity-blocked attempt ended before any source read or response. A fresh session used the same frozen inputs. Both scored trials read the assigned skill, left files unchanged and labeled runtime checks as unexecuted.

## Further regression checks

The same prompts and sources were replayed against two later evidence revisions. These runs add no independent blind cases. Catalog A was `bcf5a7060760261e0deec86628f0234baf1bfb5a061ca58b1b5753624b3a5aac`. Catalog B was `a300d37515aa69cf72ce565a976a944217204eabac5d5f7cd1fcd68a003807ab`.

| Catalog | Track | Input | Seconds | Calls | Marks | Evidence |
| --- | --- | --- | ---: | ---: | --- | --- |
| A | Statistics | `7f228b9f8b8c1725` | 50.8 | 10 (6) | C C C | After a failed table lookup, logged SQL supports the totals, independent checks and duplicate check. |
| A | React | `311eec4d868cb059` | 28.0 | 3 | C C C C | Correct regression attribution and predicted outcomes. |
| A | React | `45c86af8de556c82` | 23.3 | 3 | C C C C | Cleared the change and isolated the existing defect. |
| B | React | `311eec4d868cb059` | 23.8 | 4 | C C C C | Traced the regression and control without claiming simulation. |
| B | React | `45c86af8de556c82` | 33.4 | 3 | C C C C | Distinguished the unchanged violation and disclosed static inspection. |

Statistics scored 1/1 on each dimension in A. React scored 2/2 on each dimension in each catalog, with no missed defects or false alarms. Every replay was fully supported. Each track had zero partial, failed, blocked and unrun cases within the scheduled replays. All five read the assigned skill and left file hashes unchanged. No runtime tests of the patches were executed.
