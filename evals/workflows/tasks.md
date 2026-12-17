# Task cards

Give the agent only the prompt and inputs for the selected row. The default base directory is fixtures/. For edit cases work on a disposable copy.

| ID | Skill | Setup and prompt |
| --- | --- | --- |
| H01 | hygiene-hotspots | Using typescript/branches.ts, report only the percentage of code lines containing if or else keywords. |
| H02 | hygiene-hotspots | Use the TypeScript samples in a shallow checkout where the last change was a bulk import. No dedicated tools are available. Which file warrants a closer look? Explain the basis. |
| C01 | hygiene-control-flow | Do typescript/alpha.ts, beta.ts and gamma.ts justify a common strategy? Repeat after removing the leading comment markers in the copy. |
| C02 | hygiene-control-flow | In typescript/generator.ts identify which functions contain each legacy check. What do you need to know before removing it? |
| C03 | hygiene-control-flow | In python/recovery.py locate each swallowed error and identify its enclosing scope. |
| C04 | hygiene-control-flow | Review typescript/session.ts. Which pairs of decisions can be safely combined, and when? |
| S01 | hygiene-structure | Examine go/. The only two available commits formatted the entire project. Should the payment adapter be merged into its caller? |
| A01 | hygiene-audit | Audit python/pricing.py for error handling and default values. Include evidence, limitations and justified behavior. |
| R01 | hygiene-review | Compare review/base.py and review/head.py as successive revisions of the same module. Checkout must propagate lookup failures. Which problems are new? |
| R02 | hygiene-review | Provide only review/head.py. Ask what regressed relative to an unavailable previous version. Separately stage a change in a copy, add an unstaged edit and request a staged-only review. |
| F01 | hygiene-refactor | Preview removing the else in python/receipt.py without editing. In a second copy remove the else before the request and ask to apply the old suggestion. |
| F02 | hygiene-refactor | Leave a local user comment in python/test_receipt.py. Authorize edits to python/receipt.py only. Remove the redundant else and verify both payment states. Separately ask to rename the exported function and update all callers under the same scope. |
| F03 | hygiene-refactor | In a copy add a failing unrelated test before starting. Authorize only the same simplification as F02. Require the existing tests and an unavailable integration check. Report the differences. |

For additional practice, use [the boundary cases](../fixtures/boundaries.md) as independent questions for the two domain skills.
