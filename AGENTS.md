# Repository Guidelines

## Backward Compatibility

Do not treat backward compatibility as a design constraint. When replacing an interface, configuration format, or behavior, remove the superseded implementation and update all in-repository callers, tests, examples, and documentation in the same change. Do not add or retain aliases, compatibility shims, dual paths, or fallbacks solely to support legacy usage. Document breaking changes and the current usage.

## Project Structure

This pnpm workspace exposes the hygiene engine through read-only `apps/cli` and `apps/mcp-server` tools and the separate `apps/ci` automation entry. Each app and library keeps TypeScript sources in `src/` and compiled output in `dist/`.

- `packages/core` defines `Finding`, `LanguageAdapter`, configuration, and reporting.
- `packages/adapters/adapter-{ts,python,go}` contain language-specific analysis and YAML rules under `rules/`. Put reusable analysis in `packages/shared-analyzers`.
- `packages/pack-control-flow` and `packages/pack-structure` combine adapter findings. Both desktop and CI use `packages/tools` in process.
- Keep orchestration and trusted JSON policy in `apps/ci`. Only CI uses `packages/verifier` for deterministic repairs in Git worktrees. Keep model orchestration in the host. Desktop hosts choose how to use tools and skills independently.

Edit skill definitions and references in `packages/skills/`. Run `pnpm sync:plugins` and include both updated generated plugin copies in your change. The sync script overwrites the skill directories under `plugins/`.

## Build, Test, and Run

Use Node.js 22 or newer and pnpm 10. The root manifest pins pnpm 10.34.10. Run these commands from the repository root.

- `pnpm install` installs workspace dependencies.
- `pnpm build` compiles all packages and apps, then syncs plugin skills.
- `pnpm typecheck` checks TypeScript without emitting files.
- `pnpm test` runs Vitest once after a build. Use `pnpm test:watch` during development.
- `node apps/cli/dist/index.js scan --pack control-flow --cwd .` scans this checkout after a build.
- `node apps/ci/dist/index.js audit --cwd .` produces JSON evidence. See `examples/ci.md` for gates and authorized repairs.
- `pnpm package:plugins` builds local archives. Run `pnpm test:plugins` against the packaged runtime.

## Coding Style and Naming

Follow `.editorconfig` for two-space indentation, UTF-8, LF endings, and a final newline. Use strict TypeScript with NodeNext modules, single quotes, and semicolons. Include `.js` in relative imports and use `@hygiene/*` for workspace imports. Use kebab-case filenames, camelCase functions, and PascalCase types.

## Testing Guidelines

Place Vitest suites in the owning module’s `src/__tests__/<name>.test.ts`. Run a focused suite with `pnpm exec vitest run packages/core/src/__tests__/core.test.ts`. For rule changes, cover both a triggering example and a similar case that should pass. Use temporary directories for filesystem fixtures. Vitest has no configured coverage threshold.

## Commits and Pull Requests

Follow the history’s short, imperative subjects, such as `feat: add Go caller tracing` or `chore: sync plugin skills`. In PRs, describe the behavior change, link related issues when applicable, and report build, typecheck, and test results. For scanner changes, include sample findings before and after the change.
