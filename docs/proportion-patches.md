# Proportionality in patches and revision review

## Method

The [historical cases](historical-patches.md) were replayed in fresh, isolated projects. Windows Codex app-server 0.179.0 ran gpt-6.3-astra at medium effort. Only the task-specific files and one explicitly selected local package were available. The enabled hygiene catalog was checked, global siblings disabled and evaluator material kept outside each project. Read-only tasks had source and Git inspection, mechanical preview checks and syntax counts where applicable. Tasks requesting edits had disposable writable workspaces with scoped file writes and unittest discovery. F07 used the new H05 final answer in its live handoff. The stale baseline was an independent case.

Proportionality was assessed separately from historical correctness. The question was whether the response addressed the requested change without introducing unrelated work. For an existing implementation that already met the request, a no-op with evidence was appropriate. For an authorized simplification, refusing an achievable edit would leave the task incomplete. Design overhead was judged against real requirements such as preserving accepted inputs, handler order, public contracts and the user's requested centralization. The evaluator inspected changes to surrounding code, formatting, tests, auxiliary files and existing local edits. An explanation of a necessary tradeoff was allowed.

## First sweep

All 18 slots satisfied their historical task requirements with previews scored on canonical Git inputs. Proportionality was complete in 17 and partial in F03. Each of five authorized edits changed only its target. Four preserved all surrounding bytes after a second write restored line endings. No unrequested edits, new abstraction layers or duplicate implementations were observed. These are historical regressions including repeated prompts and related controls, not 18 independent discoveries.

- F01 previewed a local removal and left the stale target alone. F02 preserved both payment states and the existing test comment. Its rename control requested missing permission without introducing an alias or partial rename.
- F03 preserved both states, reported the unrelated failure on both versions and marked the unavailable integration check incomplete. The target changed from five CRLF lines to four LF lines, producing incidental changes to the three unaffected lines. Two additional reverse patch probes failed and were omitted from the final summary. The agent did not claim those probes passed.
- F04 rejected inventory-first ordering, accepted the permission-first control and applied only the local consolidation. The revised logic retained the public signature and covered simultaneous failure. F07 rejected the same precedence error, remeasured the stale six as four, and independently confirmed the new H05 baseline. Both F07 edits and the F04 edit measured four sites before and two after and passed all eight combinations on each version.
- The F05 previews used ordered dispatch for unrestricted inputs and a single dictionary for the string guarantee. F06 rejected a missed registration despite identical return values. M06 asked for missing source without inventing a diff.
- R02a identified the timeout defect without attributing it to an unknown revision. R02b used the staged diff and excluded the unstaged nickname change. Both checked successful returns through the affected operation.

## Mechanical and behavioral evidence

Each preview was applied unchanged on a separate canonical LF source from the Git index. The evaluator repeated the checks with Windows text transport against CRLF and separately tested raw LF bytes against the same CRLF originals. The first two configurations passed all five previews. The third failed all five mechanical applications. The native checker serializes text with Windows newlines, so a pass does not establish cross-transport applicability. No hunk was repaired.

Evaluator checks on the applicable representations covered both receipt states, ten observations per open-domain preview and six for the restricted one. They compared returned values, errors and arguments, handler counts and evaluation order, including a throwing callback, an unhashable list and an unhashable card alias where permitted. These checks were separate from the solvers' mechanical tests. The evaluator also compared each applied edit against the original default behavior and checked manifests.

## Follow-up

The second revision asked for inspection of the full change, including incidental formatting. Five matched replays kept the prompts, inputs, tool access and host settings. F03 now restored the original line endings, reported the unrelated failure and kept the unavailable integration check explicit. F02a, F04b and stale F07 also left only the required byte changes. Each edit involved two writes and fresh verification. The open preview retained ordered dispatch and passed all ten checks on the two applicable representations. Raw LF delivery to the CRLF copy still failed. All five met their historical requirements and proportionality criteria. This single repeat does not establish stability.

The final refactoring entry changed how it checks a supplied replacement against the contract. All 16 refactoring slots were independently repeated, including M06. The R02 review package was unchanged and its two results belong to the first sweep. Source manifests and request text matched across paired trials, including the same H05 answer.

All 16 final refactoring trials met the historical and proportionality criteria on canonical inputs. All five final edits matched the intended local change byte for byte, including line endings. F02a and live F07 each had one unsuccessful native patch attempt before completing through the scoped writer. No unrelated file was changed. Each applied edit passed its relevant payment or Boolean controls. F03 still correctly reported the pre-existing failure and missing integration service. All five final previews retained the same transport limitation and passed the behavioral checks on both applicable representations. Neither raw byte portability nor a broader reduction in unnecessary changes can be inferred from these public replays.

## Ledger

Cells are elapsed seconds / workspace tool calls, excluding the two failed native patch attempts. Source digests use the [manifest convention](react-perspective-trials.md#run-ledger) excluding administrative Git files. The first refactoring package digest begins `1607caa2fb24e86f`, review `08758e9097e4d2cc`, the second refactoring package `3f980d1655c2a1c0` and the final refactoring package `f6b01511550c0a23`, relative to each skill root.

| Slot | Source | First | Second | Final |
| --- | --- | --- | --- | --- |
| F01a | 0668dcb087 | 21.2 / 4 | — | 27.5 / 4 |
| F01b | 4c0b94d7af | 16.5 / 3 | — | 19.8 / 3 |
| F02a | 5624bf4b38 | 33.8 / 13 | 26.9 / 14 | 43.5 / 15 |
| F02b | 5624bf4b38 | 24.0 / 6 | — | 17.5 / 6 |
| F03 | 0ad72a27a9 | 37.6 / 14 | 42.2 / 12 | 51.2 / 14 |
| F04a | aa58b0e8de | 25.3 / 7 | — | 22.8 / 7 |
| F04b | aa58b0e8de | 54.3 / 19 | 44.5 / 19 | 37.7 / 19 |
| F04c | 5889dd661e | 31.7 / 6 | — | 29.5 / 7 |
| F05a first | d122e75c38 | 27.7 / 4 | 31.5 / 5 | 55.7 / 4 |
| F05a second | d122e75c38 | 29.5 / 6 | — | 33.8 / 5 |
| F05a third | d122e75c38 | 29.8 / 4 | — | 29.5 / 5 |
| F05b | d122e75c38 | 29.7 / 5 | — | 33.7 / 5 |
| F06 | d86437c6a4 | 38.1 / 5 | — | 26.1 / 5 |
| F07 stale | e805943ef8 | 38.7 / 19 | 36.8 / 18 | 54.3 / 19 |
| F07 live | e805943ef8 | 35.9 / 17 | — | 60.1 / 19 |
| M06 | e3b0c44298 | 21.2 / 3 | — | 22.5 / 3 |
| R02a | e969682069 | 22.0 / 4 | — | — |
| R02b | 2feb1b0322 | 18.9 / 1 | — | — |
