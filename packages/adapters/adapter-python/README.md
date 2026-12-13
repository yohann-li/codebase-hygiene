# `@hygiene/adapter-python` (Phase 4 Planned Extension)

This directory reserves the Phase 4 Python `LanguageAdapter` implementation.

## Planned Deterministic Toolchain Bridge
- **AST pattern scanning**: `ast-grep` with Python YAML rules (`or []` fallbacks, bare `except:`, `os.getenv` outside entry shell)
- **Type redundancy & static rules**: `ruff` + `pyright` / `mypy` JSON subprocess output
- **Dead code & orphan modules**: `vulture` + `ruff` (`F401`/`F841`)
- **Boundary & cycle detection**: `tach` or `import-linter`
- **Call hierarchy & lossless renames**: `StdioLspClient` from `@hygiene/shared-analyzers` backed by `basedpyright`
