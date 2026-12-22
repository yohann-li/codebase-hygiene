# Codebase Hygiene

Six independent Agent Skills for deciding where to review code, investigating behavior and making authorized changes. Each skill is a Markdown directory. Your coding agent chooses how to gather evidence and verify results using the tools available in the target project.

**[Stable release v1.0.0](docs/release-v1.0.0.md)** provides six portable Agent Skills for supervised code review and refactoring. Automatic selection varies by host. To request a specific method, name the skill and supply the relevant source and contract.

## Install

Download the [v1.0.0 source archive](https://github.com/yohann-li/codebase-hygiene/archive/refs/tags/v1.0.0.zip) or check out the tag. Copy any complete directory under [skills](skills/) into your agent's skill location, including its references when present. You can also give the agent the path to the selected SKILL.md. No build, service or shared runtime is required.

For example, to install all six for Codex, run this command from the extracted root.

```powershell
npx skills add ./skills -a codex -g --skill '*' -y
```

Replace `'*'` with a single name such as `hygiene-metrics-triage` for a selective install. This copies the selected directories to `~/.agents/skills/`. Repeat after updating the checkout. Start a fresh session and check that each selected name appears once. For manual use, point your agent at a complete [skill directory](skills/) and its SKILL.md.

Remove superseded skill directories before installing. An extra entry can compete with the intended skill. Keep mandatory checks in the target project's tests, linters and merge policies.

## Choose a skill

| Skill | Try asking |
| --- | --- |
| [hygiene-metrics-triage](skills/hygiene-metrics-triage/SKILL.md) | What percentage of code lines contain if or else? Give only the measurement. |
| [hygiene-decision-safety](skills/hygiene-decision-safety/SKILL.md) | Can we reuse the decision across this callback? Which inputs would change the first error or event count? |
| [hygiene-module-ownership](skills/hygiene-module-ownership/SKILL.md) | Should the payment adapter move into its only caller? Check the contract. |
| [hygiene-risk-audit](skills/hygiene-risk-audit/SKILL.md) | Where is checkout most at risk, and which failures can you confirm in the current code? |
| [hygiene-diff-review](skills/hygiene-diff-review/SKILL.md) | Review my staged changes for newly introduced regressions. |
| [hygiene-refactor-proposals](skills/hygiene-refactor-proposals/SKILL.md) | Show a proposed diff to simplify this dispatch. Leave files untouched. |

Choose by the requested result. Metrics triage compares groups and identifies where to investigate first. Risk audit verifies existing problems. Diff review attributes failures to a specific change. Decision safety checks whether a condition or cache remains valid across a state change. Use refactor proposals to evaluate a replacement or preview a patch without applying it. Module ownership evaluates moves and dependency boundaries. Each skill works on its own. The agent should disclose missing tools, unverified assumptions and incomplete coverage. Only refactoring with the required authorization changes target files.

For overlapping requests, state the decision you need. “Does this cached result stay valid after the account changes?” asks about a specific check. “Should we adopt this replacement and what would it save?” asks for a proposal assessment. “Which failure did the latest commit introduce?” asks for attribution.

For example, an unchanged grant might permit another check or reuse. A guaranteed rejection might still require recording the attempt. Ask for both the decision and how many calls the contract permits.

## Design and trials

The [design plan](docs/exploration-first-design.md) tracks the five phases. The [Phase 5 release checks](docs/phase-5-release.md) verified independent and combined installations on Windows, all six examples above and the contents of a local Git archive. The [follow-up](docs/phase-5-follow-up.md) verified the two evidence fixes in three runs each. The [full revalidation](docs/phase-5-revalidation.md) placed release on hold after an unsupported verification claim in a blind audit. The [audit evidence retest](docs/audit-evidence-follow-up.md) closed that issue for the revised audit skill. The [routing comparison](docs/routing-follow-up.md) found better adapter selection and remaining overlap on reuse and simplification requests. The [Stage 2 pilot](docs/stage-2-release.md) compared three historical defect pairs.

## Evaluate

Use the [evaluation guide](evals/README.md) for isolated tasks, positive and negative controls, and expected behavior. The [trial report](docs/evaluation.md) records what was actually exercised. The [contribution guide](AGENTS.md) describes how to change and verify a skill.

[MIT license](LICENSE)
