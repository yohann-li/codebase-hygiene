# Install Hygiene for local coding sessions

Choose the archive for your OS and CPU. Use `agent-plugin` for Codex, `claude-code-plugin` for Claude Code or `antigravity-plugin` for Antigravity. Install Node.js 22 or later on the desktop app's PATH. Git is needed for history and scope checks. The archive includes the scanner, native ast-grep, rules and two skills. No package installation, acpx or extra model credentials are required.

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

Open a new local Code session. Use the plugin browser to inspect the two skills and approve the local MCP connection when prompted. The ordinary Chat tab uses a separate extension format.

## Antigravity App

Copy the whole `plugins/antigravity-plugin` folder as `~/.gemini/config/plugins/hygiene` for all projects, or `<project>/.agents/plugins/hygiene` for a single project. Choose one location. With the Antigravity CLI you can instead run the following commands from the extracted folder.

```sh
agy plugin validate --strict ./plugins/antigravity-plugin
agy plugin install ./plugins/antigravity-plugin
agy plugin list --json
```

Restart the app and check Customizations → Installed. Check that both skills **and** the hygiene MCP server are active. Use the dedicated Antigravity package even when the Codex package passes manifest validation.

## First audit

Open a trusted project. Ask “Use Hygiene to audit src for swallowed errors. Show evidence and skipped checks. Do not edit.” For structure ask “Use Hygiene to audit module boundaries and coupling.” Check that the reported root and languages match the project. Select finding IDs and exact files before asking for changes. Approve rule patches separately.

The default language is TypeScript. For a mixed project, set `languages` in the project's `hygiene.config.json` to `["typescript", "python", "go"]`. Configure `verification.typecheckCmd` and `verification.testCmd` for that project. The defaults run `pnpm typecheck` and `pnpm test`. Verification needs a Git checkout with a commit. Scans can execute project configuration and external tools. Verification runs project commands. Only use trusted repositories.

If the server cannot start, confirm Node is visible to the desktop process and check that `runtime/node_modules/@hygiene/mcp-server/dist/index.js` exists inside the installed plugin. Never install the unbuilt source folders or fetch a similarly named npm package.
