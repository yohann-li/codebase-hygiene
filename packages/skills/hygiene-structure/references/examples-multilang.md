# Multi-Language Structure Governance Examples (Python & Go)

## 1. `ENCAPSULATE_BOUNDARY`

- **Python (`tach` + package facade)**:
  - Move internal helpers into `billing/_internal/` or mark private interfaces in `tach.toml`.
  - Expose a public surface in `billing/__init__.py` or `billing/api.py` and lock cross-module imports via `tach check`.
- **Go (`internal/` + `depguard`)**:
  - Encapsulate domain implementation inside `internal/billing/internal/` so sibling domains cannot reach in past `internal/billing/service.go`.
  - Ban importing generic `.../utils`, `.../helpers`, or `.../common` packages via `golangci-lint` `depguard`.

## 2. `DISSOLVE_DUMPING_GROUND`

- Route functions out of `utils.py` / `helpers.go` into the owning business modules/packages based on caller references (`getSymbolCallers` / `textDocument/references`), leaving no catch-all misc package behind.

## 3. `SPLIT_BY_COHESION` (Guardrail: Requires Disconnected Components)

- Only split a Python `.py` module or Go `.go` file when `SPLIT_BY_COHESION` evidence reports `disconnected-components >= 2` (or independent Git co-change clusters) with concrete `component-groups`.
- Preserve full imports/references via LSP `workspace/willRenameFiles` (when moving/renaming modules via `basedpyright-langserver` or `gopls`).
