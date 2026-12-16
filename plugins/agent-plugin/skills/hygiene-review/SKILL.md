---
name: hygiene-review
description: Review a Git diff, pull request or staged change for newly introduced control-flow and structural problems. Use for read-only feedback on a change.
---

# Review a change

Keep the checkout read-only. Do not edit files, switch branches or reset the working tree.

1. Identify base and head and inspect the intended diff. For a PR use the merge base and proposed tip. For local changes distinguish staged, unstaged and untracked files. A scan of the working tree may include changes outside a staged diff.
2. Prefer existing reports for those exact revisions. When both trusted snapshots are available, scan equivalent directories on each with `hygiene_scan_control_flow` or `hygiene_scan_structure`, using each absolute `rootDir` and matching project-relative `paths`. Choose a shared parent for renamed files. Match pack, paths, languages, configuration and runtime statistics inputs.
3. Pass the full reports as `base` and `head` to `hygiene_compare`, or use `hygiene compare base.json head.json`. Inspect added and removed IDs even if the net count is unchanged. Check for shifts in location and renamed code before attributing a finding to the diff.
4. Validate each candidate against the changed lines, callers and tests. Apply hygiene-control-flow or hygiene-structure when available. Lead with confirmed regressions, including location, triggering input or dependency, consequence and suggested fix. Separate pre-existing issues.

If the baseline is unavailable, scopes differ or tools fail, review the diff manually and label the comparison incomplete. Never claim a scan delta from a head-only report. Include warnings from both scans, coverage gaps and unverified assumptions, even when no regression is confirmed.
