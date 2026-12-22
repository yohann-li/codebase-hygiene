# Tool selection and evidence

Choose a maintained open-source tool for the language and question. Prefer project settings when appropriate. Check the installed version and flags. Use a disposable copy if the analyzer may write files. Keep tooling outside the project and respect host permissions. The examples below are alternatives for different questions.

| Measurement | Example invocation | Evidence to retain |
| --- | --- | --- |
| Function complexity and size | `lizard --csv src` | Function name, file, line range, NLOC and CCN. Check language support and missing functions. A file without a function row may still contain executable code. |
| Duplicate code | `jscpd src --reporters json --output <external-directory>` | Format, mode, minimum tokens and lines, source count, both spans of each pair and the detector's denominator. Keep model-based detection off. |
| JS/TS imports | `depcruise --no-config --output-type json src` for simple layouts | Resolved edges, unresolved nodes and alias settings. |
| Change history | `git log --no-merges --name-only --format=oneline -- src` | Window, revision, rename policy and file totals. Path filters can hide partners. |

Use a parser's syntax tree or token stream for exact language-specific counts. For example, a Python AST counts an elif as another If node. A text match can include comments or strings. A branch count cannot substitute for analyzer CCN. Use deterministic aggregation for distributions, rates and joins. For example, group per-function complexity by module, retain the group size, median and range, and link the highest and a typical value back to the source. For even-sized groups average the two middle values for the median. State the denominator explicitly. Nine shared changes across ten edits to each file yield 9/10 per file and 9/11 over their union.

For clone detection, match the minimum span to the question. A two-line example is outside a five-line search. If testing sensitivity, label each configuration and compare eligible file counts before interpreting a change. Count overlapping spans once when deriving unique line coverage. Do not silently reinterpret a detector's reported percentage.

If execution is blocked, check for an applicable machine report. Label its origin and freshness. A missing tool, unsupported language, empty population or interrupted scan cannot establish zero findings. Keep unsupported metrics unavailable and never fill them by reading code manually.
