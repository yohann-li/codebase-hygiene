# Codebase Hygiene Engine (`hygiene`)

Hygiene scans TypeScript, Python, and Go repositories for control-flow and structural problems. Run it from the CLI or connect an AI assistant through the MCP server. Scans work without an AI service.

- **Control flow** flags patterns such as swallowed errors, nested conditionals, and fallback values that can hide missing input.
- **Structure** looks for deep imports and uses Git history to identify files that tend to change together.

## Quickstart

Use Node.js 22 or newer, Git, and pnpm 10. The workspace pins pnpm 10.34.10.

```bash
git clone https://github.com/yohann-li/codebase-hygiene.git
cd codebase-hygiene
pnpm install --frozen-lockfile
pnpm build
node apps/cli/dist/index.js scan --pack control-flow --cwd . --paths packages/core/src
```

The Markdown report lists findings with file locations, suggested actions, and supporting evidence. Check the warnings for skipped tools. Omit `--paths` to scan the whole repository or add `--format json` for machine-readable output.

## Scanning another repository

Run the commands below from this checkout. Replace `/path/to/repo` with a repository you trust. Hygiene can load executable configuration and run project tools, including the verification commands defined in the target repository.

```bash
node apps/cli/dist/index.js init --dir /path/to/repo
node apps/cli/dist/index.js scan --pack control-flow --cwd /path/to/repo
node apps/cli/dist/index.js scan --pack structure --format json --cwd /path/to/repo
node apps/cli/dist/index.js verify --cwd /path/to/repo
```

`init` writes a starter `hygiene.config.ts`. Adjust its languages, entry boundaries, and verification commands before scanning. See the [example configuration](examples/hygiene.config.ts). For a minimal configuration, create `hygiene.config.json` instead of running `init`.

```json
{
  "languages": ["typescript", "python", "go"]
}
```

TypeScript is the default. The TypeScript adapter can also use ESLint, Knip, and dependency-cruiser installed in the target project. See the [Python adapter](packages/adapters/adapter-python/README.md) and [Go adapter](packages/adapters/adapter-go/README.md) for optional tools.

## Running Gemini through Antigravity CLI

The `--agent gemini` option has been removed. Use `--agent antigravity` and select a Gemini model with `--model`.

Install acpx in the target project and sign in to Antigravity CLI. Check that `agy help acp` is available. To use the CLI's ACP server, merge this entry into your acpx configuration at `~/.acpx/config.json` or the target project's `.acpxrc.json`. A project configuration must be present in the Git checkout used for refactoring.

```json
{
  "agents": {
    "antigravity": { "argv": ["agy", "acp"] }
  }
}
```

Run the audit first. Use a model ID advertised by the ACP server. For example, the server can expose `gemini-4-neon` with reasoning effort configured separately.

```bash
node apps/cli/dist/index.js run --agent antigravity --model gemini-4-neon --cwd /path/to/repo
```

Review `candidateIds` and the findings. To execute selected changes in a temporary Git worktree, repeat the command with `--approve-ids ID1,ID2`, replacing the example IDs. The result contains a patch only after verification passes.

## MCP server

Configure your MCP client to launch `node` with the absolute path to `apps/mcp-server/dist/index.js` as its argument. Set the working directory to the repository you want to scan. The server communicates over stdio.

Use `hygiene_scan_control_flow` and `hygiene_scan_structure` to review findings. The server also exposes `hygiene_apply_deterministic`, `hygiene_verify`, and `hygiene_lock_rules`. Review the selected changes before applying fixes or writing rules.

## Architecture

```text
codebase-hygiene/
├── packages/
│   ├── core/                # Unified IR, LanguageAdapter contract, config schema, arbitrator, report renderer
│   ├── shared-analyzers/    # ast-grep runner, git blame/co-change, ls-lint, generic LSP client, runtime stats
│   ├── verifier/            # git worktree sandbox, verification runner, CI fitness delta checks
│   ├── adapters/
│   │   ├── adapter-ts/      # TypeScript rules and ts-morph analysis
│   │   ├── adapter-python/  # Python rules, CLI integrations, and basedpyright
│   │   └── adapter-go/      # Go rules, CLI integrations, and gopls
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

## Contributing

Read the [repository guidelines](AGENTS.md) for conventions and test requirements. After building, run both checks from the repository root.

```bash
pnpm typecheck
pnpm test
```

The [technical design](docs/technical-spec.md) is available in Chinese.

## License

[MIT](LICENSE)
