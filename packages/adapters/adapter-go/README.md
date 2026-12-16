# `@hygiene/adapter-go`

Include `go` in the target repository's `languages` list. The adapter uses the bundled [ast-grep rules](rules/) to flag ignored errors, empty error checks, and imports that cross internal package boundaries.

## Optional tools

Make these executables available on `PATH` for additional checks.

- The control-flow scan runs `go vet` and `golangci-lint`.
- The structure scan uses `golangci-lint` and `deadcode`. Both tools expect a `go.mod` in the target root.
- `gopls` supports caller tracing. If unavailable, caller queries can return textual matches.

See the [CLI quickstart](../../../README.md#build-from-source) to run a scan.
