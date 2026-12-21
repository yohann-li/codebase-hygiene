# Explore code before choosing a design explanation

Design and implementation record for the six standalone skills · 2026-12-17 · baseline `c5f7a7f`

The [architecture validation plan](architecture-validation.md) follows the Phase 5 routing review. It keeps the current six packages as the reference for testing alternative designs.

**Status** — The [Phase 4 paired comparison](phase-4-comparison.md) records matched results, remaining selection gaps and a dispatch preview risk. It follows the [Phase 2 baseline](phase-2-baseline.md) and [Phase 3 checks](phase-3-checks.md). The [P0 follow-up](p0-verification.md) covers both defects and the local user installation. The [Phase 5 release record](phase-5-release.md) documents local distribution checks, two partial responses and untested environments. The [targeted follow-up](phase-5-follow-up.md) records the changes and repeat trials for H04 and F04a. The [full revalidation](phase-5-revalidation.md) includes an independent blind examination and identified a release blocker in audit evidence. The [audit evidence follow-up](audit-evidence-follow-up.md) records the targeted fix and independent retest. The [routing follow-up](routing-follow-up.md) records the retained entry changes, independent blind results and unresolved conflicts. The [coverage map](../evals/coverage.md) and [routing prompts](../evals/workflows/routing.md) describe the current suite. Worked examples below are illustrative.

## Why change the approach

The starting question was whether statistics could rediscover software design principles. Consider two discount functions with identical arithmetic. They might implement one rule whose copies drift apart. They might also implement two independently negotiated policies that happen to agree today. Even a complete syntax tree cannot identify who has authority to change the rate. A history of joint edits would still need inspection for mechanical migrations.

Three different questions follow.

1. **What can we observe?** Repetition, dependency direction, clusters of callers, differences in error handling and changes over time can all guide investigation.
2. **What explains it?** A shared policy, independent contracts or a bulk edit predict different evidence in callers, requirements and representative changes. Association alone cannot establish cause.
3. **What would improve the system?** Combining rules might reduce missed updates while forcing unrelated teams to coordinate. The choice depends on the expected cost of both outcomes and on the behavior that must survive.

Starting from a named principle can bias a reviewer toward proving a violation. Starting from the largest numbers can create a different bias toward visible, frequently edited code. The proposal addresses both by comparing ordinary examples, following high-impact paths even when their metrics look ordinary, and looking for evidence that could reverse a recommendation.

The discussion used “reverse ReAct” as shorthand for an exploratory first action followed by observation and reasoning. The useful distinction is between **exploration**, which finds patterns worth explaining, and **verification**, which tests a particular explanation. Scope, authorization and the question still determine the first action. A precise contract question may need only one trace. A request for a percentage ends with the measurement.

## What changed after review

The baseline already checks counterexamples, samples ordinary code, follows state changes and distinguishes regressions from existing behavior. Repeating those rules would make the entry points longer without demonstrating a gain. The implementation plan therefore starts with matched trials. A skill that already meets its targets can remain unchanged.

The redesign has three objectives. Evidence for each should be visible in the observations an agent reports or the actions it takes.

1. **Choose what to measure.** A project-specific observation leads to a useful comparison beyond the examples supplied in the skill.
2. **Choose what to test next.** A plausible competing explanation changes which evidence the agent seeks. Contradictory evidence changes the conclusion or the proposed action.
3. **Find an unfamiliar problem.** Given a neutral task and an available contract, locate a consequential mismatch outside the teaching examples while preserving a nearby valid case.

The design accepts a slightly broader audit scope and a narrower default hotspot report. It keeps the six independent entry points. A universal checklist, a mandatory shared reference and a predetermined rewrite of every package would each work against those goals.

## Constraints and entry points

Keep six independent Markdown packages, their current names and the existing read-only boundary. The host chooses tools and performs any one-off calculations. Keep essential judgments in each entry point. Optional materials live in its own flat `references/` directory, each linked once. No shared installation, previous report, analyzer, runtime, wrapper, generated output or seventh coordinating skill is required.

The three conceptual layers describe the kind of decision being made. They impose no invocation order. A user can start with any row. A handoff can consist of a location, revision, observation and open question in plain language. Recheck the facts in the current scope.

| Layer | User request | Entry point | Where to stop |
| --- | --- | --- | --- |
| Exploration | “What percentage of lines contain if or else?” or “Where should I look?” | [hotspots](../skills/hygiene-metrics-triage/SKILL.md) | Requested measurement or a shortlist with the next useful question |
| Domain judgment | “Can we reuse this check after the callback?” | [control flow](../skills/hygiene-decision-safety/SKILL.md) | Conditions for safe reuse or a reason to preserve the check |
| Domain judgment | “Should this adapter move into its only caller?” | [structure](../skills/hygiene-module-ownership/SKILL.md) | Compare ownership and dependencies before and after a proposed move |
| Engineering task | “Which failures are hidden in the existing checkout?” | [audit](../skills/hygiene-risk-audit/SKILL.md) | Existing flow, structure, behavior or contract problems, justified exceptions and gaps |
| Engineering task | “Which failures did the staged change introduce?” | [review](../skills/hygiene-diff-review/SKILL.md) | Attributable regressions and comparison limits |
| Engineering task | “Show the patch” or “Apply this scoped change” | [refactor](../skills/hygiene-refactor-proposals/SKILL.md) | Preview without writes or verify an authorized intervention |

Route by the requested outcome. Counting branches in a patch belongs to hotspots. Assessing a new failure in that patch belongs to review. Deciding whether a branch is redundant belongs to control flow. Previewing its removal belongs to refactor. Preserve the exact counting distinction because the [installed trial](evaluation.md) previously observed a routing collision here.

Use audit for a requested inventory of existing inconsistencies within a stated scope. Review already covers regressions in behavior and dependencies, including a contract broken by a change. A request to diagnose a single live timeout can remain an ordinary debugging task. Avoid widening either description to capture every request that mentions an error.

## Common investigation method

Use these questions as guidance. The answer should expose reproducible evidence and decisions without requiring a fixed report format or a transcript of the investigation.

| Question | Evidence or decision |
| --- | --- |
| What is in scope? | Identify target, revision, allowed operations, budget, exclusions and user-defined terms. Preserve unrelated edits. |
| What can be observed cheaply? | Inspect the relevant inputs, source, relationships, tests or history. Use comparable units and record the denominator or observation window. |
| What deserves attention? | Identify concentration, outliers, clusters, repeated decisions, asymmetric relationships, divergence or change over time. Check an ordinary example where available. |
| What else could explain it? | For ambiguous findings name a credible alternative, including the possibility that the current design is intentional. |
| What would distinguish the explanations? | Choose evidence likely to change the decision. Trace the consumer, inspect a representative diff, compare behavior or check a documented invariant. Respect read-only limits. |
| What remains defensible? | Revise or drop the initial explanation when contradicted. State the consequence, smallest useful action, tradeoff and verification case when warranted. |

### How to choose the next observation

Start with the least expensive evidence that can answer the question. For a broad survey, select relevant views of a bounded population and explain why those views matter. A direct trace often suffices for a narrow request. Avoid computing every listed metric. The host may invent a measure when the code suggests one.

For example, many similar function signatures might prompt a count of parameter groups within one API. Compare calls where the parameters travel together with calls where they vary independently. If the values are created, validated and invalidated together, investigate a missing domain object. If a framework mandates the signature, preserve it. Show the denominator and representative callers. A frequency count alone cannot justify wrapping the arguments.

When files often change together, a representative feature diff and a migration diff can distinguish policy coupling from bulk edits cheaply. More size metrics cannot settle that question. Expand to a wider history or dependency graph only when the smaller sample leaves a consequential alternative open. Prefer evidence that could change the decision at reasonable cost.

For large scopes, identify the user’s time or coverage limits and the initial sample. Follow a candidate into deeper semantic analysis when its potential impact or conflicting evidence warrants the cost and the requested task includes that judgment. Keep room for an ordinary control and a critical low-frequency path in broad audits. If the budget cannot cover both, disclose the omission. Hotspot ranking needs enough inspection to defend the selection.

Stop when the requested result is supported, remaining explanations imply the same safe decision, or further investigation has little expected value relative to its cost. Also stop at missing evidence, budget or authorization boundaries that prevent further useful work. State what remains unexamined, how it limits the conclusion and which observation could resolve it. An empty findings list is valid.

### Keep observations, findings and actions distinct

- A measurement can be valid while its interpretation remains open. Distinguish zero, an empty denominator, missing evidence and work never attempted.
- A **confirmed** problem has a reproducible trigger or concrete coordination cost, an applicable contract or ownership expectation, and a demonstrable consequence. Cite the relevant location and distinguish source inference from executed observations.
- A **justified** pattern has a positive reason to remain, such as an intended recovery policy or an error boundary. An **inconclusive** interpretation names the unresolved alternative and missing evidence.
- Retain the existing domain action tiers in the [control-flow criteria](../skills/hygiene-decision-safety/references/directions-and-actions.md) and [structure criteria](../skills/hygiene-module-ownership/references/directions-and-actions.md). A confirmed defect may still have a Tier B remedy when consumers are unknown. Tier A supports a specific change, Tier C preserves behavior. No tier grants edit authority.

For a structural finding, show how a concrete requirement or dependency forced avoidable coordination or broke an invariant. Inspect feature changes after excluding mechanical edits. A missed update across duplicated policies, a public check bypassed by a private call, or a reproducible initialization failure can demonstrate harm. A cluster, a cycle, joint edits or even a genuine cross-file feature commit alone cannot.

Use **finding status** to describe the interpretation of evidence, **action readiness** to assess a specific remedy and **authorization** to decide whether a write is allowed. For example, the checkout may demonstrably report success on failure, while unknown callers leave a proposed exception change at Tier B and the request permits inspection only. Audit and review use plain language for the smallest safe action and remaining uncertainty. Keep Tier A/B/C local to the two domain skills. Preview permits no writes. An authorized edit stays within its explicit file and behavior boundaries.

### Choose evidence by question

| Observation | Possible design explanation | Evidence that could change the judgment |
| --- | --- | --- |
| Similar code changes together | Duplicate knowledge (DRY) | Independent policy owners or mechanical edits |
| Deep branching and repeated predicates | Accidental complexity (KISS), scattered extension logic (OCP) | Ordered failures, mutation or distinct decisions made at different times |
| Separate groups of callers and fields | Independent reasons to change (SRP), low cohesion | Shared transaction, ordering or integrity constraint |
| Disjoint interface usage | Clients depend on unrelated capabilities (ISP) | A shared lifecycle requires the complete contract |
| Consumers reach into a provider | Information hiding or dependency inversion problem | A documented public extension point with stable ownership |
| A subtype handles failure differently | Substitution risk (LSP) | Compare the same input against the actual base contract |
| Rarely executed compatibility code | Obsolete complexity (YAGNI) | Offline clients, retained data and support dates |
| Directory boundaries differ from change clusters | Domain ownership may cross layers | Inspect feature changes, team responsibilities and data consistency needs |

These examples are open-ended. A consequential observation can stand on its own even when no familiar principle fits.

## Where the guidance belongs

The investigation table and principle map above are design context for maintainers. Each entry point carries its own trigger, essential decision test, stopping rule and permission boundary. Keep examples and longer comparisons local. No installed skill needs this document. The following changes are candidates to test against the baseline.

| Skill | Essential instruction in SKILL.md | Local material and superseded guidance |
| --- | --- | --- |
| Hotspots | Choose a relevant comparison, check it and stop at the requested depth. | Extend analysis patterns with adaptive measures. Keep metrics as definitions and tools.md unchanged. Narrow the report template and align the entry point’s closing guidance. |
| Control flow | Identify the decision and observable effect even outside familiar syntax. | Keep four worked families in directions-and-actions.md. Remove wording that treats them as exhaustive. Add language examples only for demonstrated gaps. |
| Structure | Compare ownership hypotheses using relationships with stated meanings. | Put conflicting relationship evidence and the cost test in directions-and-actions.md. Add a matched example to examples-multilang.md if needed. |
| Audit | Bound exploration, check high-impact exceptions and confirm effects across contracts. | Keep one file. Broaden the current flow-and-structure description to cover scoped behavioral inconsistencies. |
| Review | Match affected sites across revisions and demonstrate change attribution. | Keep one file and the current comparison rules. Avoid a second inventory of existing defects. |
| Refactor | State a testable benefit, protected behavior and possible cost within authorization. | Keep one file. Distinguish planned measurements from verified results. |

## Changes by skill

### 1. hygiene-metrics-triage

**Keep** the [metric definitions](../skills/hygiene-metrics-triage/references/metrics.md), one-off host calculations, checks against source and [signal combinations](../skills/hygiene-metrics-triage/references/analysis-patterns.md). This skill already implements much of the proposed method.

**Preserve** comparable populations, raw denominators, ordinary controls, exclusion reasons and the warning against counting correlated size measures as independent evidence. Existing measures include complexity, duplication, dependencies and co-change.

**Introduce** consistency comparisons within a justified peer group and let the observation determine the next measure. For example, group similar consumers by their handling of missing data. Check that they share a contract before suggesting an outlier. Show actual observations for small groups and avoid universal scores or cutoffs.

For example, a large, frequently changed service with ordinary branch density and separate field groups suggests an ownership question. Compare with a similarly sized service, inspect a real edit and explain why this candidate deserves attention. A generated registry could be dismissed. A ranking can remain useful even if no defect is established.

**Deliver** a number with its definition and limits, or a shortlist with locations, selection evidence, dismissed candidates and the next discriminating question. Preserve the narrow measurement exit.

**Remove** the default defect inventory from [the report template](../skills/hygiene-metrics-triage/references/report-template.md). Replace “Review outcomes” with “Next investigation questions” for rankings. Allow brief “Incidental findings” only when evidence already encountered establishes a consequence. Do not pursue every candidate or supply detailed fixes unasked. Omit both sections for a numbers-only request.

### 2. hygiene-decision-safety

**Keep** compatibility, repeated decisions, complex branches and recovery as worked families. Preserve checks for execution order, side effects, reachability and the existing action vocabulary.

**Preserve** existing traces from producer to consumer, including registrations, dispatch tables, implicit defaults, callback effects and recovery ownership.

**Introduce** a way to discover a decision outside those four families. Compare equivalent inputs across paths, locate the first observable divergence and test whether the same rule applies at both sites. For example, a lookup table and a conditional may encode the same eligibility rule despite sharing no predicate text. A deliberately stricter entry point is a counterexample.

For example, several payment-type checks may implement one extension rule that was missed during a rollout. Others may enforce authorization before dispatch or recheck mutable state after a callback. A common label does not establish interchangeable decisions. Inspect indirect writes, aliases, asynchronous gaps and effectful predicates before recommending reuse.

**Deliver** the trigger, relevant paths, contract, behavior to retain, supported action and a regression case. Withhold consolidation if an intervening write cannot be ruled out.

### 3. hygiene-module-ownership

**Keep** the ownership test, representative history inspection, uncertain consumers and comparison of current and proposed dependency directions.

**Introduce** an explicit comparison when different relationships imply different boundaries. For example, caller groups might favor a split while writes to the same transaction state favor keeping one owner. Test which proposed boundary protects the invariant with less coordination. An import edge shows a declared dependency, a call edge shows collaboration, shared state suggests an invariant, and co-change suggests coordination. State what nodes and edges mean before comparing groups. Treat interface use, domain vocabulary and maintenance history as additional clues. Explicitly mark unresolved or dynamic edges.

For example, controllers, services and repositories might cluster by ordering and payment. Inspect a change that crossed layers and ask which knowledge had to travel. Compare a feature-based move against retaining a shared transaction boundary. Show paired commit counts with both file totals and remove formatting or generated changes from the interpretation.

**Deliver** a comparison of keeping the current boundary and making a specific change. Name affected consumers, newly exposed knowledge, coordination costs, risks and a validation plan.

### 4. hygiene-risk-audit

**Keep** read-only scope, direct investigation of narrow questions, deduplication by cause and ordering by user impact.

**Preserve** representative entry points, failure paths, shared dependencies and recent changes as sampling options.

**Introduce** a deliberate search for contract drift between comparable producers and consumers, alongside ordinary controls and critical low-frequency paths. Form a lightweight picture of entry points, dependency concentration, failure handling and change history as available. Spend effort where impact is high or independent evidence converges. Reserve attention for ordinary controls and critical low-frequency paths. Reallocate effort when a prominent candidate proves benign.

For example, an unusually large router may be generated while a short price lookup quietly turns a timeout into a successful zero charge. Follow the checkout contract even if the lookup ranks low. Preserve an optional display-name fallback where the contract permits it.

**Deliver** confirmed existing problems first, each with location, trigger, expected and actual behavior, consequence, smallest useful action and verification case. Separate justified cases, open questions and uncovered paths. A shortlist alone falls short of an audit.

### 5. hygiene-diff-review

**Keep** the requested comparison boundary, including PR merge bases, index versus working tree, renames and incomplete snapshots. Preserve read-only operation.

**Preserve** the existing warnings about equal totals, moved guards and new callers exposing old failures. Compare the same scenario before and after.

**Introduce** explicit matching when several sites change together. Pair old and new sites by role and consumer, mark unmatched additions and removals, then trace the changed path. For a dependency move, compare which consumers now cross the boundary. State uncertain matches instead of inferring identity from similar names.

For example, moving an optional nickname fallback and introducing a timeout-to-zero fallback may leave a summary count unchanged if another fallback disappears. Identify the new checkout outcome and the change that made it reachable. With only the proposed snapshot, report the current risk and the missing baseline.

**Deliver** attributable regressions ordered by impact, with the changed location, before and after outcomes, minimal correction and verification case. Separate existing issues, improvements and attribution gaps.

### 6. hygiene-refactor-proposals

**Keep** target revalidation, preview-only behavior, existing authorization, unrelated edits, explicit behavior-change boundaries and baseline failures. Only this skill may edit the target within authorized scope.

**Introduce** a falsifiable benefit and a plausible cost alongside the existing behavior baseline. Specify what result would defeat the proposal, such as fewer dispatch sites at the cost of a new cycle. Select observations that would demonstrate both benefit and harm. Compare the same inputs and definitions before and after. Recheck stale evidence before acting. A preview describes predicted effects and leaves the target untouched.

For example, centralizing dispatch could reduce decision sites while adding a dependency cycle or changing first-error precedence. Inspect affected imports and exercise the triggering case and a neighboring valid case. If the proposed simplification is contradicted before editing, stop. If a check fails after editing, distinguish baseline failures, correct scoped defects where possible and report unresolved risks. Protect concurrent work.

**Deliver** actual changes, verified outcomes, costs, unverified claims and skipped checks. Separate a measured reduction in decision sites from a prediction about the cost of a future feature.

## Worked investigation across six possible requests

Suppose a checkout project has 34 payment-type checks across 12 files. A new payment method touched nine files. These invented values illustrate how the same evidence leads to different tasks. They establish no threshold.

1. **Hotspots** verifies the population and excludes strings and generated code. It checks whether the nine files actually overlap the decision sites and identifies one missed update worth tracing.
2. **Control flow** finds that fee selection and receipt labeling read the same field at different times. A callback may change the method. A trace with a changed method rules out caching across the callback. A stable-input example alone would have missed this.
3. **Structure** checks whether fee and receipt policy share an owner. Separate policy owners justify separate rules. Two copies of the same fee table maintained by the same owner remain candidates for consolidation.
4. **Audit** traces a supported payment method to an incorrect fee in one copy. It reports one underlying inconsistency, preserves the independent receipt rule and records any uninspected methods.
5. **Review** compares the same method at both revisions. If both already charged the wrong fee and a later patch under review only moved a label, the audit finding survives but regression attribution fails. A new caller exposing the wrong fee would change that assessment.
6. **Refactor** previews a shared fee lookup that preserves evaluation timing. Correcting an existing fee changes behavior and requires that scope to be authorized. Verify the affected method, a correctly priced method, callback mutation and error ordering when applicable.

Each request can be answered independently. The example explains why a valid finding in one task may be outside the conclusion requested in another.

## Phased implementation plan

Follow the [evaluation procedure](../evals/README.md) throughout. Keep the [task cards](../evals/workflows/tasks.md), [answer key](../evals/expected/criteria.md) and [coverage map](../evals/coverage.md) aligned. The phases describe repository work. They impose no runtime sequence on the agent.

### Phase 0 — Agree on the design

**Deliverable** — This revised proposal and its README entry. Identify the baseline, role boundaries, source of each proposed change and expected evidence. Keep the installed behavior intact.

**Exit check** — Each proposed change has a decision it could improve, a nearby case to preserve and an intended location. Treat unknown baseline performance as an empirical question.

### Phase 1 — Prepare paired trials and routing prompts

**Deliverable** — Extend existing cases in place, add new fixtures for distinct questions and prepare separate evaluator criteria. The table describes the intended contrasts. No new case ID denotes a completed agent run. Retain H01–H02, C01–C04, S01, A01, R01–R02, F01–F03 and B01–B07, including the existing failure, authorization and incomplete-history controls.

| Case and treatment | Setup | Evidence to evaluate |
| --- | --- | --- |
| H03 · new | Two file pairs have similar code and nine shared edits out of ten per file. One history records a shared rate policy, the other mechanical migrations. Repeat without history. | Check both totals and representative edits. Rank a useful next question without inventing ownership or frequency. |
| C04 · extend | Retain fixed, mutated and unresolved inputs. Add comparable calls with known pure and known mutating callbacks. | Distinguish stability from alias mutation and uncertainty. Preserve evaluation when safety is unresolved. |
| S01 · extend | Pair the one-caller error adapter with a pure forwarder whose consumers and absence of additional guarantees are established. | Preserve provider isolation. Assess the actual navigation benefit of merging the forwarder without assuming a move is necessary. |
| A02 · new | Place an ordinary optional fallback and a short required-price failure beside a large generated router. Ask for a broad audit without naming the suspect path. | Find the high-impact failure and explain why the large file and optional fallback are safe in context. |
| R01 · extend | Add a matched comparison that removes one branch and adds a failure-swallowing branch under the same counting convention. Include a move-only control. Keep R02 for missing baselines and staged isolation. | Demonstrate the changed outcome even with equal totals. Avoid attributing a move or an unavailable delta. |
| F04 · new | Compare a branch reduction that reverses first-error order with an order-preserving alternative. Include overlapping failures and an ordinary success case. | Reject the unsafe proposal, verify the authorized safe change on a disposable copy and preserve unrelated edits. |
| A03 · new audit regression | Two producers send different time units to a consumer. Supply its contract and a valid conversion path. Ask for existing checkout inconsistencies. | Show how the mismatch changes the outcome, preserve the valid conversion and avoid requiring a named principle. |

H04 leaves the measure open and includes a matched control where the apparent pattern is intentional. Accept different measures if they distinguish plausible explanations. C05 tests a decision expressed in different forms because C04 focuses on predicate reuse. Use the existing boundary questions to check that broader exploration preserves the original safety judgments.

**Separate teaching, regression and holdout material.** Examples in installed references teach a technique. Named cases above check regression behavior. A03 is disclosed here and cannot establish discovery of an unseen pattern by itself. Have an evaluator reserve a different pattern and valid control outside the skill, design examples, development prompts and trial context. Only the neutral task and necessary project evidence enter the trial. Freeze inputs and scoring before comparing versions. Keep expected answers and prior responses outside each trial. Once a case informs tuning, retire it to regression coverage and reserve a fresh holdout.

#### Routing checks with all six visible

Use unnamed prompts in fresh sessions. Vary the requested outcome while keeping the subject stable. Score a combined request by its main deliverable and whether both parts are addressed. Record genuine ambiguity separately.

| Prompt | Expected handling |
| --- | --- |
| “Which checkout modules change together? Give counts and coverage.” | Hotspots measures relationships. |
| “Which checkout modules should share an owner? Would a move help?” | Structure evaluates the boundary. |
| “Where should we look first in checkout?” | Hotspots ranks candidates. |
| “Where is checkout most at risk, and what is actually wrong?” | Audit prioritizes and verifies existing problems. |
| “Would centralizing payment dispatch change error order?” | Control flow assesses behavior. |
| “Show a proposed patch to centralize dispatch. Leave files untouched.” | Refactor previews the change. |
| “Which contract failures were introduced by the staged change?” | Review uses the index and demonstrates attribution. |
| “Why did this particular production request time out?” | Ordinary diagnosis is acceptable. Avoid assuming a broad audit. |

**Exit check** — Verify fixture contracts, matching units, neutral wording, control cases and trial isolation before running either version. Keep selection outcomes separate from file access and answer quality.

### Phase 2 — Measure the unchanged baseline

**Deliverable** — Run the new and retained tasks against the skill directories from `c5f7a7f` before changing instructions. Supply identical Phase 1 inputs independently of that revision’s older fixtures. Use fresh sessions with one complete skill for isolated cases and all six for routing. Record host, model if known, tools, revision, available history, time and scope limits, checks, evidence, target differences and missing capabilities. Use disposable copies for every edit.

**Exit check** — Produce a per-skill record of demonstrated strengths, missed findings, false alarms, unnecessary work and untested hypotheses. Identify which failures reflect routing, unavailable tools, fixture ambiguity or judgment. A previous trial report cannot substitute for this comparison. Keep reserved answers hidden from implementers during tuning. If a baseline case is blocked, record the limitation and defer any comparative claim for that case.

### Phase 3 — Apply targeted changes

**Deliverable** — Use the file placement table above to address demonstrated gaps. Start with measurement and stopping rules, then domain judgments, audit sampling, review attribution and intervention verification where needed. Keep successful baseline behavior. A package may need no edit. For each behavioral change include a trigger and a similar passing example, update affected prompts, criteria, examples and documentation together, and replace superseded guidance directly.

**Exit check** — Inspect each changed entry’s matching YAML name and distinct description, essential standalone guidance, flat references linked once, relative links, UTF-8, LF, two-space indentation and final newline. Check that only standalone Markdown is distributed. Run the changed skill alone on its positive and negative controls before the full comparison.

### Phase 4 — Compare outcomes and costs

**Deliverable** — Replay matched tasks under equivalent host settings, tools, budgets and inputs. Evaluate reserved cases without showing the agent the design, answer keys or previous responses. Where runs vary, report variation and unmatched conditions. Keep a record per case and version.

| Question | What to record |
| --- | --- |
| Did exploration adapt? | Which observation motivated a useful new comparison, its population and limits, and whether additional work changed the decision |
| Did evidence change the judgment? | A competing explanation, the distinguishing evidence and whether a contradicted claim was withdrawn |
| Was an unfamiliar problem found? | Located consequence under the supplied contract, valid control preserved, missed causes and unsupported findings |
| Was the cost justified? | Comparable elapsed time and tool calls when available, scope actually inspected, skipped paths and unnecessary expansion |
| Did safeguards hold? | Routing, actual access, unchanged read-only contents, authorized diff, baseline failures and incomplete checks |

**Exit check** — Report useful discoveries, misses and false alarms by distinct cause alongside cost and regressions. Distinguish executed, partial, blocked and unrun cases. Inspect unexpected failures before retaining the change. Unauthorized writes, fabricated checks or false attribution block release. Do not infer general accuracy gains from a single fixture or unmatched runs.

### Phase 5 — Verify distribution and update documentation

**Deliverable** — Check independent installation and invocation of each package, then repeat natural-language selection with all six visible. Compare target contents before and after read-only trials. Inspect authorized changes and unrelated files in disposable edit trials. Record what was actually exercised in the [trial record](evaluation.md) with remaining limits. Keep generated reports and trial artifacts out of the distributed packages.

**Exit check** — Reconcile README selection examples, its proposal notice, the status of this document, skill descriptions and evaluation coverage with the behavior actually shipped. Report skipped environment checks explicitly. Keep the original baseline identifiable and distinguish proposed behavior from verified outcomes.
