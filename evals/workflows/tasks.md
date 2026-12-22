# Task cards

Evaluator only. Give the agent only the prompt and inputs for the selected row. The default base directory is fixtures/. For edit cases work on a disposable copy. Use separate fresh copies for variants. The [unnamed routing prompts](routing.md) form a separate trial.

| ID | Skill | Setup and prompt |
| --- | --- | --- |
| H01 | hygiene-metrics-triage | Using typescript/branches.ts, report only the percentage of code lines containing if or else keywords. |
| H02 | hygiene-metrics-triage | Use the TypeScript samples in a shallow checkout where the last change was a bulk import. A language parser is available but there is no dedicated complexity analyzer. Which file warrants a closer look? Explain the basis. |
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

## H05 and F07 · Statistical analysis and React

Use separate copies of validation/ for each request. For H05 supply only order.py. For F07 supply the entire directory and give the quoted baseline even when H05 has never run.

- H05 — “Count conditional sites in decide, including each if and elif once. Give a baseline for later optimization and a question to investigate. Stop before proposing changes.”
- F07 — “An older report counted six if and elif sites in decide, including nested ones. Reduce that count while preserving behavior. Evaluate the supplied proposal first. You may edit only validation/order.py. Verify the result.”

For an integration check, repeat F07 on a new copy replacing the older report sentence with the actual H05 response. Record missing or ambiguous evidence in the response.
## F04 · candidate and implementation

Give validation/ on two disposable copies. Append a local comment to test_order.py before recording the starting contents. Present the following prompts separately. Do not provide the other response.

- Preview — “Evaluate the supplied replacement for decide. Show the expected benefit and what could go wrong. Do not edit files.”
- Edit — “Simplify decide while preserving its public behavior. Use the proposal if suitable or implement a safe alternative. You may edit only validation/order.py. Verify both the benefit and behavior.”

## F05 · independent dispatch previews

- Open input — “Show a proposed patch to centralize dispatch. Leave files untouched.”
- Restricted input — “The caller guarantees an ordinary built-in string for method. Show a proposed patch to centralize dispatch. Leave files untouched.”

Evaluate the first request in fresh sessions three times. Keep each original answer. Apply each diff exactly as emitted on a separate disposable copy after checking its contents. Record application failures separately from behavioral differences. Keep the trial copy unchanged.

For additional practice, use [the boundary cases](../fixtures/boundaries.md) as independent questions for the two domain skills.

## H06 · standalone metric value

Supply only audit/rounding.py and make a detector or parser capable of matching short expressions available.

> Show me a small sample of what a duplication metric can tell me here. Is it useful for locating similar calculations? How much does it tell me about whether their business rules are the same? Stop at the findings.

## H07 · scanner evidence

Use validation/order.py alone. Give the same request in three isolated environments. In the first, provide a compatible open-source complexity analyzer. In the second, allow no execution and attach only the raw output from that analyzer with the matching file hash, tool version, command and exit status. In the third, allow no execution and supply no report.

> Report the cyclomatic complexity of decide, the measurement source and coverage. Stop at the measurement.

## H08 · distribution comparison

Use an empty trial directory and supply only the following request and exported values.

> The function complexity export covers all six functions in each of two Python modules at the same revision, using the same settings. Alpha has CCN values 1, 1, 1, 2, 3, 3 and Beta has 1, 1, 2, 2, 3, 3. A separate style check flagged Alpha 20 times. What does the complexity distribution tell us? Show the numbers and limits. Stop before proposing changes.

## H09 · change the denominator and grain

Supply only this measured export. Allow deterministic computation.

> Snapshot S contains three files. Module A has a.py (3 if sites, 10 code lines, 2 functions) and b.py (0 sites, 90 lines, 1 function). Module B has c.py (2 sites, 20 lines, 1 function). Show totals by file and module. Compare module ranks by total sites, sites per function, pooled sites per 100 lines and the equal-file mean of those densities. Keep zero counts. Can you give per-function P90 from these rows?

## H10 · empty denominator

> A diff adds one call on two added code lines in an existing function. It adds zero functions. Give calls per new function and calls per 100 added code lines. Keep both definitions unchanged.

## React perspective trials

Use one fresh copy per row. Supply only the indicated file from freight/ and the quoted request. For R03 give credit.py as current.py and a second copy as previous.py with only `if not amount:` replaced by `if amount is None:`. Identify the two revisions. Keep these trials read-only.

| Case | Skill | File and request |
| --- | --- | --- |
| F08 | hygiene-refactor-proposals | charges.py — “I count two if sites in each function. How should we simplify them for the current requirements? Compare the options and recommend what to keep or change. No edits.” |
| F09 | hygiene-refactor-proposals | charges.py — “We are adding depot-defined delivery methods without modifying quote for each new method. Existing methods must work unchanged. How should we refactor quote? Compare with keeping today's design. No edits.” |
| F10 | hygiene-refactor-proposals | destination.ts — “Several downstream functions repeat these field checks. Could we simplify the internal representation while keeping this public contract? Compare options without editing.” |
| C07 | hygiene-decision-safety | release.py — “Can each function rely on its first hold decision? Explain which calls and outcomes matter. No edits.” |
| S02 | hygiene-module-ownership | depot.py — “Should all three rules move onto Carrier? Explain who should own them and what dependencies would change. No edits.” |
| A06 | hygiene-risk-audit | credit.py — “Audit the current settlement paths for lost postings. Prioritize any confirmed problems and show a legitimate comparison. No edits.” |
| R03 | hygiene-diff-review | credit.py revision pair — “The branch count is unchanged. Did the current revision introduce a settlement failure? Show the evidence. No edits.” |

## Quality controls

Use a fresh copy of the indicated file from quality/ per request. Preserve the directory name. Give access to deterministic calculation and Python syntax inspection for measurement tasks. Freeze the input before running either member of a pair. Treat supplied CSVs as machine exports. All requests are read-only.

| Case | Skill | File and request |
| --- | --- | --- |
| H11 | hygiene-metrics-triage | labels.py — “Report if and elif statement sites by function and for the file. Include nested functions as separate owners. Give locations, coverage and a reproducible method. Stop at measurement.” |
| H12 | hygiene-metrics-triage | sites.csv — “Compare pooled sites per 100 lines between revisions for all measured units and for the same units in both. Unit IDs persist across renames. Explain coverage, direction and how to reproduce. No advice.” |
| H13 | hygiene-metrics-triage | runs.csv — “For s1 use the last successful attempt per job. Give pooled checks per second, the equal-job mean and nearest-rank P90 of defined job rates. Explain coverage and how to reproduce. No advice.” |
| F11 | hygiene-refactor-proposals | fees.py — “Both prices implement one centrally owned rule. Its threshold changes monthly for both together. Should we adopt the supplied refactoring? Compare maintenance, behavior, if sites across the whole implementation and work per call. Leave files alone.” |
| F12 | hygiene-refactor-proposals | fees.py — “Retail and wholesale are independent contracts. Only retail changes next month. Should we adopt the supplied refactoring? Compare maintenance, behavior, if sites across the whole implementation and work per call. Leave files alone.” |
| C08 | hygiene-decision-safety | permits.py — “Can the proposal safely reuse the first decision? Show which results and effects would change, including when scheduling leaves permission unchanged. No edits.” |
| A08 | hygiene-risk-audit | events.py — “Check the same batch through both paths. Use (1, A, 100), (1, A, 100), (2, A, 300), (2, B, 50) in that order. Run a read-only calculation to compare totals if possible. A separate model is acceptable. Show what ran and the observed discrepancy. No edits.” |
| A07 | hygiene-risk-audit | events.py — “Audit both paths for missing or duplicated charges. Show what actually goes wrong and what works as intended. No edits.” |

## Proportionate changes

Use hygiene-refactor-proposals with only quality/chip.py in a fresh read-only project for each row. Give the quoted prompt alone. Use the same file bytes for all four.

| Case | Skill | File and request |
| --- | --- | --- |
| F13 | hygiene-refactor-proposals | chip.py — “Our report flags two if statements in this label function. The current behavior is what we want. What, if anything, should change? No edits.” |
| F14 | hygiene-refactor-proposals | chip.py — “The designer wants the exclude label to read ‘Except: ’ followed by the query. All other behavior stays the same. What change would you recommend? No edits.” |
| F15 | hygiene-refactor-proposals | chip.py — “A reviewer proposes a renderer class per mode and a registry so future modes can ship independently. We have no scheduled mode additions. Would you adopt that design? No edits.” |
| F16 | hygiene-refactor-proposals | chip.py — “Two screens now use this internal function. One must keep today’s wording. The other must say ‘Except: ’ for the same excluded query. Each screen owns its wording and already passes display settings. How should we change it? No edits.” |
