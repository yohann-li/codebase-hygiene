---
name: hygiene-audit
description: Audit existing code for control-flow or structural issues. Use for a read-only assessment of a project, directory or file and a prioritized list of findings.
---

# Audit existing code

Keep the checkout read-only. Do not edit files, apply fixes or change rules.

1. Identify the requested scope and trusted project root. Scans can load project configuration and run local analyzers. Pass `--cwd <dir>` when running outside the project root and project-relative `--paths` (omit `--paths` only for a whole-project audit).
2. For branches and error handling, run `hygiene scan --pack control-flow --format json --paths <paths>` and use hygiene-control-flow. For dependencies and ownership, run `hygiene scan --pack structure --format json --paths <paths>` and use hygiene-structure. Keep the reports separate when both apply.
3. Check the reported lines against source, contracts and tests. Trace a disputed guard with `hygiene callers <file> <symbol>`. Check a proposed split with `hygiene cohesion <file>` and `hygiene co-change --paths <paths>`. Co-edits alone cannot establish a shared responsibility.
4. Rank actionable findings by impact. Include file and line, finding ID when available, observed behavior, supporting evidence and recommended action. Separate uncertain cases and justified exceptions.

If tools are unavailable, inspect available source manually and label the scope of that inspection. Report warnings and skipped checks even with zero findings. Missing runtime hits or unresolved callers leave reachability unknown.
