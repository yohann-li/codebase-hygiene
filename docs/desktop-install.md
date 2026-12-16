# Install Hygiene for local coding sessions

Choose the archive for your OS and CPU. Use `agent-plugin` for Codex, `claude-code-plugin` for Claude Code or `antigravity-plugin` for Antigravity. Install Node.js 22 or later on the desktop app's PATH. Git is needed for history queries. The archive includes the scanner, native ast-grep, rules and five skills. No package installation or extra model credentials are required.

Extract the **entire archive**, including dot directories, into a short permanent path outside your project. Run the commands below from the extracted directory. Keep that directory for local marketplace refreshes.

## Codex

```sh
codex plugin marketplace add .
codex plugin add hygiene@codebase-hygiene
codex mcp list
```

Restart the desktop app and open a new local session. Check for Hygiene in Plugins. If using the desktop plugin directory, install from the Codebase Hygiene marketplace after adding the source.

## Claude Desktop, Code tab

```sh
claude plugin marketplace add ./
claude plugin install hygiene@codebase-hygiene
claude plugin list
```

Open a new local Code session. Use the plugin browser to inspect the five skills and approve the local MCP connection when prompted. The ordinary Chat tab uses a separate extension format.

## Antigravity App

Copy the whole `plugins/antigravity-plugin` folder as `~/.gemini/config/plugins/hygiene` for all projects, or `<project>/.agents/plugins/hygiene` for a single project. Choose one location. With the Antigravity CLI you can instead run the following commands from the extracted folder.

```sh
agy plugin validate --strict ./plugins/antigravity-plugin
agy plugin install ./plugins/antigravity-plugin
agy plugin list --json
```

Restart the app and check Customizations → Installed. Check that all five skills **and** the hygiene MCP server are active. Use the dedicated Antigravity package even when the Codex package passes manifest validation.

## First audit

Look for `hygiene-audit`, `hygiene-review` and `hygiene-refactor` alongside `hygiene-control-flow` and `hygiene-structure`. Ask for an audit of existing code or a review of a specific diff. For refactoring, name the findings and authorized files. A preview leaves files unchanged.

Open a trusted project. Ask “Use Hygiene to audit src for swallowed errors. Show evidence and skipped checks. Do not edit.” For structure ask “Use Hygiene to audit module boundaries and coupling.” Check that the reported root and languages match the project. A focused request like “Show callers of parseOrder in src/order.ts” can use a single tool. Give your host explicit permission before edits.

The default language is TypeScript. For a mixed project, set `languages` in the project's `hygiene.config.json` to `["typescript", "python", "go"]`. The eight tools return evidence, differences or patch previews. Your host controls investigation, edits and checks. Scanning can execute project configuration and local analyzers. Use trusted projects only. No CI policy file is needed.

If the server cannot start, confirm Node is visible to the desktop process and check that `runtime/node_modules/@hygiene/mcp-server/dist/index.js` exists inside the installed plugin. Never install the unbuilt source folders or fetch a similarly named npm package.
