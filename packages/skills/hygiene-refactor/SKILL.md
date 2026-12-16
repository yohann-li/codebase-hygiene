---
name: hygiene-refactor
description: Plan or implement a targeted refactor of selected Hygiene findings. Use for patch previews, authorized source or rule changes, and post-edit verification.
---

# Refactor selected findings

1. **Establish the contract.** Identify the selected findings, requested behavior and affected files. Inspect current changes, callers and tests. Use hygiene-control-flow or hygiene-structure when available. Preserve unrelated user edits. Record a baseline JSON report with `hygiene scan --pack control-flow --format json --paths <paths>` or `hygiene scan --pack structure --format json --paths <paths>` (pass `--cwd <dir>` if running outside the project root).
2. **Preview.** Run `hygiene suggest <report.json> --ids <ID>` to preview deterministic edits. Check each patch against current source. Rescan stale findings. For manual items describe the smallest change and its tests. Use `hygiene rule-patches <report.json> --ids <ID>` only for requested rule changes. These CLI commands return previews and cannot write files.
3. **Check authorization.** For preview-only requests, stop after the plan. Require explicit approval covering the intended change and scope before editing. Honor authorization already given. If authorization is missing or additional files or rule changes are needed beyond it, stop and request the missing approval.
4. **Apply with host editing tools.** Confine edits to the authorized scope. If the evidence contradicts the proposed fix, stop and explain. Do not suppress diagnostics to make a check pass.
5. **Verify.** Inspect the resulting diff, run focused tests and relevant project checks, then rescan the same scope and configuration and run `hygiene compare <base.json> <head.json>`. Check the intended behavior and any new findings even if the original ID disappeared.

When tools or tests are unavailable, state which evidence is missing. If the target or contract cannot be established, leave the code unchanged. Report edited files, test results, warnings, skipped checks and unresolved findings. Mark verification incomplete on failure or missing checks.
