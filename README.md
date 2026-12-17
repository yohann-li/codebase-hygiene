# Codebase Hygiene

Six independent Agent Skills for deciding where to review code, investigating behavior and making authorized changes. Each skill is a Markdown directory. Your coding agent chooses how to gather evidence and verify results using the tools available in the target project.

## Install

Copy one or more complete directories from [skills](skills/) into the skills directory supported by your host. Keep the directory names and references intact. For example, in a local checkout with Codex skills under your home directory, install a single skill with PowerShell:

```powershell
$destination = Join-Path $HOME '.agents/skills'
New-Item -ItemType Directory -Force -Path $destination | Out-Null
Copy-Item -LiteralPath ./skills/hygiene-hotspots -Destination $destination -Recurse
```

Start a fresh session and check that the skill is discoverable. To try a skill without installing it, ask your agent to read its SKILL.md and follow it. No build or package installation is required. See [migration notes](docs/migration.md) before upgrading an existing installation.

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
