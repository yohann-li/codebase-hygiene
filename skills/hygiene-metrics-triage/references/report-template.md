# Hotspot report

Use the user's requested format. Omit sections that do not apply.

**Scope and coverage** — Identify the revision and local changes, paths, languages, observation window, eligible and analyzed counts, exclusions, sampling and failures.

**Method** — Name sources, versions, parameters, units and denominators. Describe any one-off calculation precisely enough to reproduce it. State how high and ordinary values were checked.

| Priority and location | Measured evidence | Comparison and reason to inspect |
| --- | --- | --- |
| File, line and symbol | Counts, denominators and units | Peer group, selection rule and relevant caveat |

For a suspected trigger, make the comparison concrete. For example, a parser dropped the last field in a quoted row but retained it in an otherwise identical unquoted row. Comparing two parsers on the quoted row alone leaves the effect of quoting unresolved.

**Limits** — Separate unmeasured items from measured zeroes. Note any unresolved paths, shallow history, missing tools or unverified assumptions and their effect. Stop here for statistics-only requests.

**Next investigation questions** — For a ranking, identify the evidence that would distinguish a real maintenance burden from a legitimate pattern. For example, check whether the same policy drove both edits or a formatter touched both files.

**Incidental findings** — Briefly report a problem already demonstrated during ranking with its trigger, evidence and consequence. Leave a full inventory and repair plan outside a prioritization request.
