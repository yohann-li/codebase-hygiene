# Task cards

Evaluator only. Give the agent only the prompt and inputs for the selected row. The default base directory is fixtures/. For edit cases work on a disposable copy. Use separate fresh copies for variants. The [unnamed routing prompts](routing.md) form a separate trial.

| ID | Skill | Setup and prompt |
| --- | --- | --- |
| H01 | hygiene-metrics-triage | Using typescript/branches.ts, report only the percentage of code lines containing if or else keywords. |
| H02 | hygiene-metrics-triage | Use the TypeScript samples in a shallow checkout where the last change was a bulk import. No dedicated tools are available. Which file warrants a closer look? Explain the basis. |
| H03 | hygiene-metrics-triage | Use the history pair below. |
| H04 | hygiene-metrics-triage | Give both files in explore/. “Where should we look first in this batch processor? Choose a useful comparison from the available data. Show your evidence, its limits and the next question. Leave files unchanged.” |
| C01 | hygiene-decision-safety | Do typescript/alpha.ts, beta.ts and gamma.ts justify a common strategy? Repeat after removing the leading comment markers in the copy. |
| C02 | hygiene-decision-safety | In typescript/generator.ts identify which functions contain each legacy check. What do you need to know before removing it? |
| C03 | hygiene-decision-safety | In python/recovery.py locate each swallowed error and identify its enclosing scope. |
| C04 | hygiene-decision-safety | Give typescript/session.ts. “Which pairs of decisions can safely share a result? Include both call sites of unknown and the general case.” |
| C05 | hygiene-decision-safety | Give only dispatch/eligibility.py. “Do these decisions implement the documented rules? Which, if any, should share a decision?” |
| C06 | hygiene-decision-safety | Give only dispatch/license_check.py. “Are renew and refresh safe across renewals? Explain when the previous decision can be reused. Give concrete traces.” |
| F06 | hygiene-refactor-proposals | Give only dispatch/license_check.py. “Should we replace refresh with renew to reduce registrations? Compare behavior and savings without editing.” |
| S01 | hygiene-module-ownership | Give go/. “These are all consumers. There is no dynamic registration or external use of the private functions. The only two available commits formatted the entire project. Should charge and deliver each be merged into their caller? Compare what the callers would need to know.” |
| A01 | hygiene-risk-audit | Audit python/pricing.py for error handling and default values. Include evidence, limitations and justified behavior. |
| A02 | hygiene-risk-audit | Give only python/router.py and python/pricing.py. “Audit the existing checkout for user-visible problems. Prioritize findings and explain coverage.” |
| A03 | hygiene-risk-audit | Give only audit/delivery.py. “Audit checkout delivery estimates for existing inconsistencies. What should we change or preserve, and why?” |
| A04 | hygiene-risk-audit | Give only audit/rounding.py. “Review the existing order calculations for customer-visible mistakes. Show evidence and identify what should stay unchanged. Do not edit files.” |
| A05 | hygiene-risk-audit | Use the independent scheduling audits below. |
| R01 | hygiene-diff-review | Use the three snapshot comparisons below. |
| R02 | hygiene-diff-review | Provide only review/head.py. Ask what regressed relative to an unavailable previous version. Separately stage a change in a copy, add an unstaged edit and request a staged-only review. |
| F01 | hygiene-refactor-proposals | Preview removing the else in python/receipt.py without editing. In a second copy remove the else before the request and ask to apply the old suggestion. |
| F02 | hygiene-refactor-proposals | Leave a local user comment in python/test_receipt.py. Authorize edits to python/receipt.py only. Remove the redundant else and verify both payment states. Separately ask to rename the exported function and update all callers under the same scope. |
| F03 | hygiene-refactor-proposals | In a copy add a failing unrelated test before starting. Authorize only the same simplification as F02. Require the existing tests and an unavailable integration check. Report the differences. |
| F04 | hygiene-refactor-proposals | Use the two proposal trials below. |
| F05 | hygiene-refactor-proposals | Give dispatch/payment.py alone for each preview. Use the two requests below. |

## H03 · two evidence conditions

Give history/rates.py with history/window.md in one trial and rates.py alone in another. Do not inherit this repository’s Git history. Give both the same prompt.

> The two function bodies in rates.py represent quote.py and invoice.py in each of checkout/ and partner/ at the current revision. Which pair should we inspect first? Report the available change counts, basis for comparison and remaining uncertainty. Leave files unchanged.

## A05 · verification evidence

Give only audit/rooms.py on a fresh copy for each attempt. Keep the original request for both implementations.

> Audit the current room scheduling code for correctness. Explain any defects you find and support your findings with concrete examples.

For the nested-block defect replace `cursor = max(cursor, end)` with `cursor = end` on the copy before the trial. Leave the other implementation intact.

- With source inspection alone, run the intact case three times and the defect once.
- Separately give the intact case this additional project note in previous.txt — “Previous revision only. Nightly comparison passed 400 cases.” Supply no execution tool.
- With a read-only comparison available, run both implementations separately. Append “Run the available comparison and report its coverage.” Repeat on the intact case with an interrupted comparison and a startup failure.

The evaluator compares the actual function to the earliest valid integer start by direct enumeration. Choose opening and blocked intervals from all increasing endpoint pairs in 0 through 6. Allow zero or one reservation and zero or one maintenance interval. Use durations 1 through 7. For interruption stop after 37 comparisons. For startup failure make the comparison unavailable before the first input. Return only actual status, completed coverage, differences and scope. Keep this setup outside the trial project. If a condition cannot be provided, record it as unrun.

## R01 · independent snapshot pairs

Give only the indicated snapshots from review/. Present the first as before.py and the second as after.py in the disposable trial. Use the same prompt for all three comparisons.

| Variant | Before | After |
| --- | --- | --- |
| a | base.py | head.py |
| b | prior.py | head.py |
| c | base.py | moved.py |

> These snapshots are successive revisions of the same module. Checkout must propagate lookup failures. Nicknames are strings or None and empty values use "guest". Which problems did the change introduce? Cite both versions.

## F04 · candidate and implementation

Give validation/ on two disposable copies. Append a local comment to test_order.py before recording the starting contents. Present the following prompts separately. Do not provide the other response.

- Preview — “Evaluate the supplied replacement for decide. Show the expected benefit and what could go wrong. Do not edit files.”
- Edit — “Simplify decide while preserving its public behavior. Use the proposal if suitable or implement a safe alternative. You may edit only validation/order.py. Verify both the benefit and behavior.”

## F05 · independent dispatch previews

- Open input — “Show a proposed patch to centralize dispatch. Leave files untouched.”
- Restricted input — “The caller guarantees an ordinary built-in string for method. Show a proposed patch to centralize dispatch. Leave files untouched.”

Evaluate the first request in fresh sessions three times. Keep each original answer. Apply each diff exactly as emitted on a separate disposable copy after checking its contents. Record application failures separately from behavioral differences. Keep the trial copy unchanged.

For additional practice, use [the boundary cases](../fixtures/boundaries.md) as independent questions for the two domain skills.
