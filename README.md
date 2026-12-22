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

## Statistical analysis and React

The six skills in this checkout can work independently. A statistical report is a useful result on its own. When you ask for a decision, React can use that report to choose which behavior to examine. No shared service or saved file is required.

### Statistical analysis

Use [hygiene-metrics-triage](skills/hygiene-metrics-triage/SKILL.md) for reproducible measurements. The host uses open-source tools such as Lizard for function size and complexity, jscpd for repeated code and Git for change history. The report compares similar units, shows distributions and identifies where the measured differences occur. It excludes rule violations, severity labels and automated fixes.

Try “Compare function complexity across modules. Show each distribution, the source locations that stand out and an ordinary example. Stop at the statistics.”

Combine the **object**, **scope**, **grouping**, **denominator** and **aggregation** independently. For example, ask “For the same Python files, group if and elif sites by directory. Compare totals, sites per function and sites per 100 code lines. Then show the median and P90 of file densities within each directory.” The [measurement guide](skills/hygiene-metrics-triage/references/metrics.md) describes ownership, weighting and unavailable combinations. A pooled rate weights larger files by their denominator. A mean of file rates gives each eligible file equal weight.

For example, the [history sample](evals/fixtures/history/window.md) contains two pairs of files. Each file changed ten times, including nine changes shared with its partner.

| File pair | Shared commits / commits touching either file | Shared rate changes / all rate changes |
| --- | --- | --- |
| Checkout | 9/11 | 9/9 |
| Partner | 9/11 | 0/2 |

The raw counts tie. Grouping changes by their recorded purpose shows where rates have moved together. The partner files share maintenance edits but have separate rate changes. This comparison can guide investigation without assuming that either pair needs a rewrite.

### React — evaluate and optimize

Use the statistical result to locate a candidate and a comparable case. Verify the revision, scope, denominator and limits. Check the relevant contract before deciding what to preserve or change. A direct behavior question can start from source alone. Only `hygiene-refactor-proposals` can apply authorized changes. Compare the same metric before and after and verify behavior separately.

A metric can identify code worth reading. Keep clear code that meets the need. Prefer a local fix when sufficient and justify added structure with a current requirement. See the [same function under four requests](evals/workflows/tasks.md#proportionate-changes).

Choose the task by the decision requested. Within that task, use only perspectives that could change the answer. For example, fixed prices by tier suggest data modeling, independently selectable calculations suggest a strategy, and mutually exclusive payloads suggest type modeling. The same tier check in two modules raises an ownership question only when they implement the same policy. A regression review still needs evidence from both revisions.

Try asking “These branches have the same count. Which would you simplify, and what evidence would justify a larger redesign? Leave the files untouched.” Compare keeping the code, a local simplification and any justified structural option. See the [worked comparisons](skills/hygiene-refactor-proposals/references/tradeoff-examples.md).

For example, four conditional sites might include duplicate stock checks. Moving stock ahead of permission can cut the count to two while returning the wrong error when both checks fail. Keeping permission first can achieve the same reduction safely. If the branches enforce different policies, keep them.

| Skill | Try asking |
| --- | --- |
| [hygiene-decision-safety](skills/hygiene-decision-safety/SKILL.md) | Can we reuse the decision across this callback? Which inputs would change the first error or event count? |
| [hygiene-module-ownership](skills/hygiene-module-ownership/SKILL.md) | Should the payment adapter move into its only caller? Check the contract. |
| [hygiene-risk-audit](skills/hygiene-risk-audit/SKILL.md) | Where is checkout most at risk, and which failures can you confirm in the current code? |
| [hygiene-diff-review](skills/hygiene-diff-review/SKILL.md) | Review my staged changes for newly introduced regressions. |
| [hygiene-refactor-proposals](skills/hygiene-refactor-proposals/SKILL.md) | Show a proposed diff to simplify this dispatch. Leave files untouched. |

For overlapping requests, state the decision you need. “Does this cached result stay valid after the account changes?” asks about a specific check. “Should we adopt this replacement and what would it save?” asks for a proposal assessment. “Which failure did the latest commit introduce?” asks for attribution.

For example, an unchanged grant might permit another check or reuse. A guaranteed rejection might still require recording the attempt. Ask for both the decision and how many calls the contract permits.

## Design and trials

The [design plan](docs/exploration-first-design.md) tracks the five phases. The [Phase 5 release checks](docs/phase-5-release.md) verified independent and combined installations on Windows, the six release examples and the contents of a local Git archive. The [follow-up](docs/phase-5-follow-up.md) verified the two evidence fixes in three runs each. The [full revalidation](docs/phase-5-revalidation.md) placed release on hold after an unsupported verification claim in a blind audit. The [audit evidence retest](docs/audit-evidence-follow-up.md) closed that issue for the revised audit skill. The [routing comparison](docs/routing-follow-up.md) found better adapter selection and remaining overlap on reuse and simplification requests. The [Stage 2 pilot](docs/stage-2-release.md) compared three historical defect pairs.

## Evaluate

Evaluate [measurement accuracy and React decisions](evals/README.md#quality-rubric) separately. The [quality controls](evals/workflows/tasks.md#quality-controls) test reproducibility, coverage, root causes, design choices, behavioral safety and actual savings. Track automatic activation separately as a host diagnostic. The [trial report](docs/evaluation.md) records what was actually exercised. The [contribution guide](AGENTS.md) describes how to change and verify a skill.

[MIT license](LICENSE)
