# Codebase Hygiene

Six independent Agent Skills for deciding where to review code, investigating behavior and making authorized changes. Each skill is a Markdown directory. Your coding agent chooses how to gather evidence and verify results using the tools available in the target project.

## Install

From the root of this checkout, install all six skills for your Codex user with npx. No plugin or build is required.

```powershell
npx skills add ./skills -a codex -g --skill '*' -y
```

Replace `'*'` with a single name such as `hygiene-hotspots` for a selective install. This copies the selected directories to `~/.agents/skills/`. Repeat after updating the checkout. Start a fresh session and check that each selected name appears once. For manual use, point your agent at a complete [skill directory](skills/) and its SKILL.md.

When upgrading, uninstall the old plugin and remove its marketplace first. The standalone skills do not provide the old scanner, report format, automated gates or repairs. Keep mandatory checks in the target project's tests, linters and merge policies.

## Choose a skill

| Skill | Try asking |
| --- | --- |
| [hygiene-hotspots](skills/hygiene-hotspots/SKILL.md) | Where should I start reviewing src? Show the measurements, sampling and limitations. |
| [hygiene-control-flow](skills/hygiene-control-flow/SKILL.md) | Can these repeated mode checks share a decision across the callback? |
| [hygiene-structure](skills/hygiene-structure/SKILL.md) | Should the payment adapter move into its only caller? Check the contract. |
| [hygiene-audit](skills/hygiene-audit/SKILL.md) | Audit the existing checkout flow for hidden failures. Separate valid recovery. |
| [hygiene-review](skills/hygiene-review/SKILL.md) | Review my staged changes for newly introduced regressions. |
| [hygiene-refactor](skills/hygiene-refactor/SKILL.md) | Preview removing the redundant branch in receipt.py. Do not edit yet. |

For a narrow question start directly with the relevant skill. For a broad investigation you can feed selected hotspots into a focused review. Each skill works on its own. The agent should disclose missing tools, unverified assumptions and incomplete coverage. Only refactoring with the required authorization changes target files.

## Evaluate

Use the [evaluation guide](evals/README.md) for isolated tasks, positive and negative controls, and expected behavior. The [trial report](docs/evaluation.md) records what was actually exercised. The [contribution guide](AGENTS.md) describes how to change and verify a skill.

[MIT license](LICENSE)
