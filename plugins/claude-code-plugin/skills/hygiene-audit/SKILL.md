---
name: hygiene-audit
description: Audit existing code for control-flow or structural issues. Use for a read-only assessment of a project, directory or file and a prioritized list of findings.
---

# Audit existing code

Keep the checkout read-only. Do not edit files, apply fixes or change rules.

1. Identify the requested scope and the trusted project. Scans can load project configuration and run local analyzers. Use the absolute project path as `rootDir` and project-relative `paths`. Omit paths only for a whole-project audit.
2. For branches and error handling, use `hygiene_scan_control_flow` and the hygiene-control-flow skill. For dependencies and ownership, use `hygiene_scan_structure` and hygiene-structure. Keep the reports separate when both apply. With a local CLI, use `hygiene scan --pack control-flow --format json --paths src` with the requested pack and scope.
3. Check the reported lines against source, contracts and tests. Trace a disputed guard with `hygiene_callers` using `file` and `symbol`. Check a proposed split with `hygiene_cohesion` on the file and `hygiene_co_change` on the relevant paths. Co-edits alone cannot establish a shared responsibility.
4. Rank actionable findings by impact. Include file and line, finding ID when available, observed behavior, supporting evidence and recommended action. Separate uncertain cases and justified exceptions.

If tools are unavailable, inspect available source manually and label the scope of that inspection. Report warnings and skipped checks even with zero findings. Missing runtime hits or unresolved callers leave reachability unknown.
