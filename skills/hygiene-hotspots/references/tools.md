# Optional evidence sources

Use what the environment already provides. Check the version and flags before relying on output. Match stored reports to the current source, scope and settings. Treat stale results as leads only. Avoid commands that write caches or reports in the target. If necessary use an authorized temporary copy outside it.

| Question | Example in a suitable environment | Limit |
| --- | --- | --- |
| Which files stand out? | `jscpd ./src --complexity --summary-top 20` (v5) | File-level token estimate. For clones use the detector's duplication report with known minimum tokens and lines. |
| Which functions have high CCN? | `lizard --csv ./src` | Verify language support, anonymous functions and parse gaps. |
| Which JS/TS files depend on each other? | `depcruise --no-config --output-type json ./src` for a simple project | Projects with aliases need their actual resolution settings. Check unresolved nodes. |
| What changed together? | `git log -n 100 --no-merges --name-only --format=oneline -- src` | Directory filters hide partners. Inspect full commits only within authorized scope. |
| Are the local counts plausible? | Inspect a function and a counterexample in the source and its tests. | A sample cannot establish a repository-wide percentage. |

For ad hoc work, pick a parser the project already uses or combine existing outputs with a short calculation. For example, join a per-file complexity report to commit counts by normalized project-relative path. Check unmatched paths and many-to-one joins before ranking. Use the same scope on both sides. Keep the calculation local to the task and report the method, versions and filters.

If no reliable parser, history or report is available, switch to another supported method or offer a bounded manual observation. Say which requested measures remain unavailable.
