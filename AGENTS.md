# Repository guidelines

This repository publishes six standalone Markdown skills in skills/. Maintain judgment criteria, examples and evaluation cases here. The host agent selects tools and performs any one-off computation. Keep package manifests, runtimes, analyzers, generated reports and executable wrappers out of the distribution.

## Editing skills

- Use lowercase kebab-case directory names. Start each SKILL.md with YAML name matching the directory and a concise description that distinguishes its trigger from neighboring skills.
- Keep essential instructions self-contained. Use a flat references/ directory for optional material. Link every reference once from the entry point with a relative link. Do not require another skill or a particular analysis tool.
- Preserve read-only assessments, explicit edit boundaries and disclosure of uncertainty. Use concrete counterexamples. Avoid prescribing a tool sequence or a numerical threshold without justification.
- Replace superseded behavior directly. Update all affected prompts, examples, evaluation expectations and documentation together. Never add compatibility aliases or parallel copies.
- Use UTF-8, LF, two-space indentation and a final newline. Keep public instructions in English.

## Verification

Follow [evals/README.md](evals/README.md). Inspect frontmatter and links, test the changed skill alone and check neighboring task selection with all six present. Keep answer keys outside trial projects. Run edit tasks only on a disposable copy. Report observed results, limitations and any skipped checks. Never count a prompt or an unexecuted scenario as a pass.

Use short imperative commit subjects. For behavior changes include a triggering example and a similar case that should pass.
