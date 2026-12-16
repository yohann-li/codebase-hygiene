# Codebase Hygiene Plugin

Hygiene scans TypeScript, Python, and Go repositories for control-flow and structural problems. Run it from the CLI or connect an AI assistant through the MCP server. Scans work without an AI service.

- **Control flow** flags patterns such as swallowed errors, nested conditionals, and fallback values that can hide missing input.
- **Structure** looks for deep imports and uses Git history to identify files that tend to change together.

## Use your desktop coding agent

Install the [desktop package for your client](docs/desktop-install.md) and open a trusted local project. Ask “Use Hygiene to check src for swallowed errors. Show evidence and skipped checks before editing.” Your existing agent handles planning, review and edits. Each plugin includes five skills, a local MCP server, CLI, rules and native scanner. Users need Node.js 22+ and Git for history analysis. No build or separate model credentials are needed with the packaged distribution.

| Client | Archive prefix | Installation |
| --- | --- | --- |
| Codex | `hygiene-agent-plugin` | Add the extracted local marketplace and install `hygiene@codebase-hygiene` |
| Claude Desktop, local Code tab | `hygiene-claude-code-plugin` | Add the extracted Claude marketplace and install `hygiene@codebase-hygiene` |
| Antigravity App | `hygiene-antigravity-plugin` | Install the native plugin directory from the archive |

### Choose a workflow

| Skill | Example request | Scope |
| --- | --- | --- |
| `hygiene-audit` | Audit src for swallowed errors. Show skipped checks. | Read-only inventory |
| `hygiene-review` | Review this diff for new coupling. Separate existing issues. | Read-only change review |
| `hygiene-refactor` | Preview a fix for this finding in src/parser.ts. | Preview, then host edits and verification within explicit authorization |

The workflows share two domain skills, `hygiene-control-flow` and `hygiene-structure`. The host enforces edit permissions. The MCP tools only return evidence and previews.

For standalone skills from a local checkout, run `npx skills add ./packages/skills --list` and select a skill with `npx skills add ./packages/skills --skill hygiene-structure`. This installs guidance only. Install the full plugin for the bundled scanner and MCP server.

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

## Independent desktop tools

Use a trusted checkout. Scans load project configuration and may run local analyzers. Set `languages` in `hygiene.config.json` to `["typescript", "python", "go"]` for a mixed project. The default is TypeScript. See [analysis configuration](examples/hygiene.config.ts), [Python tools](packages/adapters/adapter-python/README.md) and [Go tools](packages/adapters/adapter-go/README.md).

The host decides which evidence to gather and how to edit and check its work. Each command below can be called separately. Replace `ID` with a finding from the saved report.

```sh
node apps/cli/dist/index.js callers packages/core/src/arbitrator.ts arbitrateFindings
node apps/cli/dist/index.js cohesion packages/core/src/arbitrator.ts
node apps/cli/dist/index.js co-change --paths packages/core
node apps/cli/dist/index.js scan --pack structure --paths packages/core/src
node apps/cli/dist/index.js scan --format json > dist/report.json
node apps/cli/dist/index.js suggest dist/report.json --ids ID
node apps/cli/dist/index.js rule-patches dist/report.json --ids ID
node apps/cli/dist/index.js compare dist/base.json dist/head.json
```

For another checkout, add `--cwd /path/to/repo`. Input paths are relative to that root. For control-flow scans, `--runtime-stats hits.json` adds optional hit or coverage evidence. A missing value stays unknown. Read warnings before interpreting an empty report.

### MCP over stdio

Launch `node apps/mcp-server/dist/index.js`. Use the client's workspace roots or set `HYGIENE_ROOT` to the trusted project. Pass an absolute `rootDir` for every project operation. Comparison only needs the two reports.

| Tool | Additional arguments |
| --- | --- |
| `hygiene_scan_control_flow` | Optional `paths` and `runtimeStatsPath` |
| `hygiene_scan_structure`, `hygiene_co_change` | Optional `paths` |
| `hygiene_callers` | `file` and `symbol` |
| `hygiene_cohesion` | `file` |
| `hygiene_suggest`, `hygiene_rule_patches` | `report` and `findingIds` |
| `hygiene_compare` | `base` and `head` reports |

Use the [control-flow](packages/skills/hygiene-control-flow/SKILL.md) and [structure](packages/skills/hygiene-structure/SKILL.md) skills with or without the tools. Edit shared criteria in `packages/skills`, then run `pnpm sync:plugins` and include both copies.

## CI automation

`hygiene-ci` runs from `apps/ci/dist/index.js`. The [CI example](examples/ci.md) covers separate checkouts, approval inputs, artifacts and failure handling. Supply trusted [policy JSON](examples/hygiene-ci.json) explicitly. These examples assume a saved base report and a separately approved finding and file for the repair job.

```sh
node apps/ci/dist/index.js audit --paths packages/core/src > dist/head.json
node apps/ci/dist/index.js quality-gate --base dist/base.json --head dist/head.json
node apps/ci/dist/index.js auto-refactor --policy examples/hygiene-ci.json --report dist/head.json --ids ID --scope packages/core/src/arbitrator.ts
```

CI accepts deterministic fixes only. Automatic repair requires exact IDs and files, reruns analysis at HEAD in a disposable Git worktree, checks the changes and returns `diffPatch` only on success. Take manual findings to the host for review. Exit codes are 0 for completion or acceptance, 1 for rejection and 2 for invalid input or execution errors.

## Breaking changes

- Remove `--review` and `--policy` from CI audits. Pass `--policy` after `quality-gate` (optional) or `auto-refactor` (required) and delete `agent`, `model` and `autoRefactor.allowModel` from policy JSON. Use `hygiene-review` or `hygiene-refactor` in a local coding session for judgment calls. The skills workspace now distributes Markdown only.

- Replace `hygiene run` and `verify` with the separate CI commands. Remove `verification`, `guardrails.maxFilesPerPr` and `guardrails.strictScopeOnly` from project analysis config. Put trusted commands and limits in CI policy. Scope checks always apply to automatic repairs.
- Replace `init` with the example configuration. Desktop `apply-deterministic` and `lock-rules` are replaced by read-only `suggest` and `rule-patches`. The MCP write and verification tools, review digest and metric baseline are removed. Host edits and checks require the user's authorization.
- Regenerate saved reports. Independent findings sharing a location survive arbitration and same-line matches can have new IDs. For example, A–B and A–C used to collapse to one Git relationship. Both now appear with both targets.

## Contributing

Read the [repository guidelines](AGENTS.md) for conventions and test requirements. After building, run both checks from the repository root.

```bash
pnpm typecheck
pnpm test
```

For releases, run `pnpm package:plugins` on each target OS and architecture after a frozen install. Packaging uses the local pnpm store and system tar. Run `pnpm test:plugins` to extract and exercise each artifact over stdio. With all three client CLIs on PATH, `pnpm test:plugins:hosts` also installs into temporary homes and tests the installed copies. See the [desktop integration report](docs/desktop-agent-integration.md). Evaluate model decisions separately with the [host workflow scenarios](packages/skills/src/__tests__/workflow-evals.md).

The [technical design](docs/technical-spec.md) is available in Chinese.

## License

[MIT](LICENSE)
