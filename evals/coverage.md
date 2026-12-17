# Coverage map

The cases retain observable engineering decisions. The answer key judges behavior independently of tool output. No former executable or saved report is required.

## Language cases

The following 20 source patterns are grouped by intent. Use the [boundary questions](fixtures/boundaries.md) with the [task cards](workflows/tasks.md).

| Case | TypeScript | Python | Go |
| --- | --- | --- | --- |
| B01 | Environment or version probe | Environment probe | Environment probe |
| B02, C02 | Version branch | Version branch | Version branch |
| B03, A01 | Default object parameter and nullish default | Truthiness fallback | Nil fallback |
| B04, C03 | Empty catch | Silent except | Empty error check and ignored error assignment |
| B05 | — | Mutable default parameter | — |
| B06, C04 | Nested ternary | Nested conditional expression | — |
| B07, S01 | Deep relative import | Deep relative import | Internal package boundary |

## Test intent

| Prior suite | Retained behavior or reason for retirement |
| --- | --- |
| adapter-ts | C01, C02 and B01–B04, B06–B07 cover real sites, scope and contracts. |
| adapter-python | C03, A01 and B01–B07 cover indentation, error recovery and Python-specific semantics. |
| adapter-go | S01 and B01–B04, B07 cover provider isolation, errors and boundaries. |
| analyzers | H01, H02 and C01–C03 retain source attribution and limits on historical evidence. |
| lsp-client | S01 tests uncertain callers. Transport and server lifecycle tests retire with the client. |
| pack-control-flow | C01–C04 and B06 distinguish legitimate ordered decisions from opportunities to simplify. |
| pack-structure | S01 and B07 distinguish real coupling from incidental co-edits. |
| core | A01 and R01 preserve evidence and attribution. Internal schema and ID checks retire. |
| tools | H02, R02 and F02 retain scope and incomplete evidence. Serialization checks retire. |
| cli | R01 and F01 retain review and preview. Argument parsing and exit-code tests retire. |
| ci | F02 and F03 retain authorization and failure reporting. Automated gates retire. |
| verifier | F01–F03 retain stale-target, diff and verification checks. Worktree orchestration retires. |
| skills | Standalone loading, task selection, reference integrity and all workflow cases remain required. |
