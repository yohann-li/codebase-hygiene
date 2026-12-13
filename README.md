# Codebase Hygiene Engine (`hygiene`)

Cross-language codebase entropy reduction platform combining deterministic static analysis (`ast-grep`, `typescript-eslint`, `knip`, `dependency-cruiser`, `ts-morph`, `git co-change`, `ls-lint`), unified Intermediate Representation (`Finding`), conflict arbitration, and dual-mode AI agent governance.

## Architecture

```text
codebase-hygiene/
├── packages/
│   ├── core/                # Unified IR, LanguageAdapter contract, config schema, arbitrator, report renderer
│   ├── shared-analyzers/    # ast-grep runner, git blame/co-change, ls-lint, generic LSP client, runtime stats
│   ├── verifier/            # git worktree sandbox, verification runner, CI fitness delta checks
│   ├── adapters/
│   │   ├── adapter-ts/      # MVP TypeScript adapter (ts-morph, typescript-eslint, knip, dependency-cruiser, ast-grep rules)
│   │   ├── adapter-python/  # Phase 4 extension plan
│   │   └── adapter-go/      # Phase 4 extension plan
│   ├── pack-control-flow/   # 5 directions + 9 mutually exclusive actions + Rule of Three axis clustering
│   ├── pack-structure/      # 5 directions + 6 mutually exclusive actions + co-change & cohesion checks
│   ├── skills/              # SSOT Agent Skills (SKILL.md + references/) shared by Mode A & Mode B
│   └── agent-runtime/       # Mode A acpx 7-stage automated pipeline wrapper
├── apps/
│   ├── cli/                 # hygiene CLI (init, scan, apply-deterministic, verify, lock-rules, run)
│   └── mcp-server/          # Mode B stdio MCP server exposing 5 coarse-grained task tools
├── plugins/
│   ├── agent-plugin/        # Agent Plugins 1.0 distribution shell
│   └── claude-code-plugin/  # Claude Code Plugin distribution shell (with PostToolUse/Stop hooks)
└── examples/
    └── hygiene.config.ts    # Target repository architecture declaration template
```

## Quickstart

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
```

### CLI Usage

```bash
# Initialize hygiene.config.ts in a repository
node apps/cli/dist/index.js init --dir /path/to/repo

# Run deterministic control-flow scan
node apps/cli/dist/index.js scan --pack control-flow --format markdown --cwd /path/to/repo

# Run deterministic structure scan
node apps/cli/dist/index.js scan --pack structure --format json --cwd /path/to/repo

# Verify changes against guardrails, typecheck, and tests
node apps/cli/dist/index.js verify --cwd /path/to/repo
```

### MCP Server Usage (Mode B)

```bash
node apps/mcp-server/dist/index.js
```

Exposes 5 coarse-grained tools:
- `hygiene_scan_control_flow`
- `hygiene_scan_structure`
- `hygiene_apply_deterministic`
- `hygiene_verify`
- `hygiene_lock_rules`
