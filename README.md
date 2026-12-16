# Codebase Hygiene Engine (`hygiene`)

Hygiene scans TypeScript, Python, and Go repositories for control-flow and structural problems. Run it from the CLI or connect an AI assistant through the MCP server. Scans work without an AI service.

- **Control flow** flags patterns such as swallowed errors, nested conditionals, and fallback values that can hide missing input.
- **Structure** looks for deep imports and uses Git history to identify files that tend to change together.

## Use your desktop coding agent

Install the [desktop package for your client](docs/desktop-install.md) and open a trusted local project. Ask “Use Hygiene to check src for swallowed errors. Show evidence and skipped checks before editing.” Your existing agent handles planning, review and edits. Each plugin includes two skills, a local MCP server, CLI, rules and native scanner. Users need Node.js 22+ and Git for full verification. No build, acpx or separate model credentials are needed with the packaged distribution.

| Client | Archive prefix | Installation |
| --- | --- | --- |
| Codex | `hygiene-agent-plugin` | Add the extracted local marketplace and install `hygiene@codebase-hygiene` |
| Claude Desktop, local Code tab | `hygiene-claude-code-plugin` | Add the extracted Claude marketplace and install `hygiene@codebase-hygiene` |
| Antigravity App | `hygiene-antigravity-plugin` | Install the native plugin directory from the archive |

The folders under `plugins/` are build inputs. To build the three archives locally, follow the source setup below and run `pnpm package:plugins`. Use the archives and `SHA256SUMS` in `dist/`.

## Build from source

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

## How agents use the engineering rules

Both entry points use the [control-flow criteria](packages/skills/hygiene-control-flow/references/directions-and-actions.md) and [structure criteria](packages/skills/hygiene-structure/references/directions-and-actions.md) for their respective packs. The coding agent decides how to plan and whether to collaborate using available native capabilities. All work remains subject to the same approval and file limits.

- **Automated pipeline (Mode A)**. `hygiene run` owns scanning, approval, deterministic fixes, worktree verification and patch export. The runtime sends the selected pack's criteria, configuration and findings to `acpx exec`. Audit uses only supplied evidence and returns candidates for review. Refactoring adds available examples for languages in the approved manual work. Each call is independent. Native collaboration depends on the backend and its permissions.
- **Standalone skills (Mode B)**. Start with the [control-flow skill](packages/skills/hygiene-control-flow/SKILL.md) or [structure skill](packages/skills/hygiene-structure/SKILL.md). The agent loads the linked criteria, calls MCP or CLI tools, obtains approval and verifies the result.

Edit shared rules in `packages/skills/<skill>/references/`. Keep standalone tool instructions in `SKILL.md`. Run `pnpm sync:plugins` after changes and include both plugin copies.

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

For direct MCP setup launch `node` with the absolute path to `apps/mcp-server/dist/index.js`. The server uses stdio. Every call requires an absolute `rootDir`. Only open trusted projects. The server checks client-advertised MCP roots when available. Set `HYGIENE_ROOT` on the server process to restrict it to one directory tree. Without either restriction the calling host chooses the trusted root. Supply project-relative paths within it.

**Breaking MCP changes**

1. `hygiene_scan_control_flow` and `hygiene_scan_structure` return the findings, languages, `review` and `baselineMetrics`. Passing a project-relative `runtimeStatsPath` enables control-flow statistics directly. The separate toggle was removed.
2. After approval, send the original `review`, `findingIds` and exact approved file `scope` to `hygiene_apply_deterministic`. A rescan checks the project, configuration, evidence and target file contents even after reconnecting. Renew approval on a stale review. The response contains `appliedIds`, `modifiedFiles`, `skipped` and `notes`. Changes without a bounded source edit require manual review.
3. Send the same `scope` and original `baselineMetrics` to `hygiene_verify`. Git, typecheck and tests must be available. The host must review pre-existing changes and coordinate edits. These tools operate directly in the chosen workspace.
4. Preview `hygiene_lock_rules` with verified `acceptedFindings`. After separate approval repeat with `approval` containing the preview `digest` and rule file `scope`. The old `apply` boolean was removed. Verification is explicit. The plugin no longer runs hooks after each edit or stop.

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
│   ├── skills/              # Shared references and standalone skill entry points
│   └── agent-runtime/       # Mode A acpx 7-stage automated pipeline wrapper
├── apps/
│   ├── cli/                 # hygiene CLI (init, scan, apply-deterministic, verify, lock-rules, run)
│   ├── desktop/             # Production dependency graph for native desktop packages
│   └── mcp-server/          # Mode B stdio MCP server exposing 5 coarse-grained task tools
├── plugins/
│   ├── agent-plugin/        # Codex manifest and source for the native Antigravity package
│   ├── marketplace/         # Catalogs copied to the roots of the release archives
│   └── claude-code-plugin/  # Claude Code plugin manifest and skills
└── examples/
    └── hygiene.config.ts    # Target repository architecture declaration template
```

## Contributing

Read the [repository guidelines](AGENTS.md) for conventions and test requirements. After building, run both checks from the repository root.

```bash
pnpm typecheck
pnpm test
```

For releases, run `pnpm package:plugins` on each target OS and architecture after a frozen install. Packaging uses the local pnpm store and system tar. Run `pnpm test:plugins` to extract and exercise each artifact over stdio. With all three client CLIs on PATH, `pnpm test:plugins:hosts` also installs into temporary homes and tests the installed copies. See the [desktop integration report](docs/desktop-agent-integration.md).

The [technical design](docs/technical-spec.md) is available in Chinese.

## License

[MIT](LICENSE)
