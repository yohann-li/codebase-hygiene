# Migrating to standalone skills

This release removes the executable scanner, command-line interface, CI application, policy and configuration formats, worktree repairs and generated reports. There is no compatibility mode. Existing automation that expects stable finding IDs, numeric gates, saved report comparisons or generated patches will no longer work.

1. Remove old build, scan, gate and repair jobs from projects you administer. Move mandatory checks to those projects' own tests, linters and merge policies. An agent's review is advisory and cannot enforce a deterministic gate.
2. Remove superseded installed copies and their launch configuration. Replace each selected skill directory in full with the current copy from [skills](../skills/). Do not overlay old files. Refresh the host and check that each selected name appears only once.
3. Supply the project paths and behavior to assess. For a review provide both revisions or the exact diff. For refactoring identify the location, intended behavior and edit scope. Recheck the current source if a prior observation is stale.
4. Validate the installation with a read-only case from the [evaluation guide](../evals/README.md). Use an isolated copy for any authorized edit.

A project may still need its own language tools for a specific check. When unavailable, state what could be established from source and what remains unverified. Host and model choices can affect coverage and prioritization.
