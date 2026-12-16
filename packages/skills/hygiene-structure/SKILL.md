---
name: hygiene-structure
description: Audit and govern physical directory structure, temporal coupling, dumping-ground files, module boundaries, and cohesion-based file splitting/merging.
---

# Hygiene Structure Governance

Use this skill when reorganizing directories, breaking dependency cycles, dissolving `utils`/`helpers`/`common` dumping grounds, or splitting/merging modules based on objective engineering evidence.

## Trigger Conditions

Activate this workflow when the user asks to:
- Align top-level folders with `architecture.style` (e.g., `feature-sliced`, `ddd`) instead of horizontal technical layers.
- Dissolve bloated `utils` / `helpers` / `common` dumping-ground files into caller domains.
- Eliminate circular dependencies, orphan files, or deep relative imports penetrating module internals.
- Split multi-responsibility god files or merge over-fragmented single-caller shallow modules.

## Execution autonomy

Choose the plan, order of independent tasks, and whether to collaborate or use multiple sessions. Use native capabilities as appropriate. All participants share the same permissions and approved scope. Integrate their work before verification.

Keep structure and control-flow changes in separate PRs and verification batches. When both are needed, finish and merge structural changes first.

## Required evidence and approval

- Read [the engineering criteria](references/directions-and-actions.md) before evaluating findings. Use its tiers, decision tree and action tags. If unavailable, stop and report the missing reference.
- Consult examples only when relevant to the code under review: [Python and Go](references/examples-multilang.md).
- Use the trusted workspace selected in the host. If multiple roots match, ask which to use. Supply that absolute `rootDir` on **every** MCP call. Use project-relative paths. Never use the plugin directory as the project.
- Scan the requested `paths` with `hygiene_scan_structure`. Keep the returned `review` and `baselineMetrics` unchanged. Report the root, paths, active languages and skipped checks. The default configuration enables TypeScript only. Flag missing languages before interpreting an empty report.
- Present findings by tier with ID, one proposed action, target files, evidence and rationale. Flag missing evidence. For audit-only requests, stop here.
- Obtain explicit approval for finding IDs and exact files before editing. Request separate approval for any wider scope.

## Changes and acceptance

- Call `hygiene_apply_deterministic` once per approved batch with `rootDir`, the original `review`, approved autofixable `findingIds` and `scope` (exact approved file paths). If the review is unavailable or stale, rescan and renew approval. Never substitute a new digest for an old approval.
- Preserve applied edits. Explain each skipped ID. Address remaining approved work manually within the file limit and scope.
- Run `hygiene_verify` with `rootDir`, approved `scope` and the original `baselineMetrics`. Report failed or missing checks and unresolved IDs. Require passing scope, typecheck, tests and metric checks before claiming completion.
- After verification passes, preview `hygiene_lock_rules` with `rootDir` and only verified `acceptedFindings`. Show the patches. Only after separate approval repeat with the same inputs and `approval` containing the preview `digest` and approved rule file `scope`. Report the final diff and checks.

## Local audit without MCP

If the host cannot expose the tools, locate the installed plugin root two directories above this SKILL.md. Use its bundled CLI with Node.js 22+ for an audit. Replace both absolute paths and the requested scope. If the runtime is missing, report an incomplete installation and request the platform release. Do not download a similarly named package. Restore MCP before applying fixes.

```bash
node "<plugin-root>/runtime/node_modules/@hygiene/cli/dist/index.js" scan --pack structure --cwd "<project-root>" --paths src --format json
```
