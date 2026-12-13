# `@hygiene/adapter-go` (Phase 4 Planned Extension)

This directory reserves the Phase 4 Go `LanguageAdapter` implementation.

## Planned Deterministic Toolchain Bridge
- **AST pattern scanning**: `ast-grep` with Go YAML rules (ignored errors, redundant nil checks, fallback defaults)
- **Static rules & type checks**: `golangci-lint` + `staticcheck` JSON subprocess output
- **Dead code & orphan symbols**: `deadcode`
- **Boundary & cycle detection**: `depguard` / `go-arch-lint`
- **Call hierarchy & lossless renames**: `StdioLspClient` from `@hygiene/shared-analyzers` backed by `gopls`
