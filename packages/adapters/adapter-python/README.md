# `@hygiene/adapter-python`

Include `python` in the target repository's `languages` list. The adapter uses the bundled [ast-grep rules](rules/) to flag mutable default arguments, silent exception handlers, and deep relative imports.

## Optional tools

Make these executables available on `PATH` for additional checks.

- The control-flow scan runs `ruff` and looks for a type checker in order of preference (`basedpyright`, `pyright`, then `mypy`).
- The structure scan uses `vulture` for dead code and `tach` for module boundaries when the target has a `tach.toml`.
- `basedpyright-langserver` supports caller tracing and symbol renames.

See the [CLI quickstart](../../../README.md#quickstart) to run a scan.
