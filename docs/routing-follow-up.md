# Phase 5 routing follow-up · 2026-12-18

## Decision

**Partial improvement. Keep P1 open.** The adapter example started with module ownership in all three completed candidate trials. The supplied proposal with a request to quantify its benefit reached the refactoring entry. The new blind set showed no first-read improvement. Neither version missed a keyed blind problem. A correct answer can follow a wrong or absent skill read.

This follows the [previous revalidation](phase-5-revalidation.md) and [audit evidence fix](audit-evidence-follow-up.md). The previous 7/12 blind score belongs to different inputs. The comparison below reruns the actual pre-change packages on the same new items as the candidate.

## Changes retained

- [Module ownership](../skills/hygiene-module-ownership/SKILL.md) replaces the structure entry. A move into the only caller requires comparing what that caller must know, including provider error translation.
- [Refactor proposals](../skills/hygiene-refactor-proposals/SKILL.md) replaces the patch entry. It explicitly covers adoption decisions, previews and authorized changes. An assessment can compare a failing case and a preserved case without drafting or applying a change.
- [Metrics triage](../skills/hygiene-metrics-triage/SKILL.md) includes operational data, comparisons under planned workloads and assumptions about group sizes. [Decision safety](../skills/hygiene-decision-safety/SKILL.md) narrows the generic decision trigger to actual guards, caching, invalidation, ordering and effects. [Diff review](../skills/hygiene-diff-review/SKILL.md) focuses on attribution between revisions.
- The risk audit package stayed byte-identical. No fallback router, alias, shared runtime or dependency between skills was added.

Two intermediate naming trials were discarded. B changed the metrics, structure, decision and review names. It matched 19/25 first reads. C tried narrower Git and state labels plus a proposal entry and matched 11/16 on a selected subset. Both sent T17 and T21 to review first. C's subset is not comparable to the full set. D kept only the ownership and proposal renames. The public probes were available during development. D was frozen before the private solver trials, and no blind answer informed its text.

## First-read accuracy

One point requires the expected first successful skill read. A later read cannot repair a first miss. DT16 had no recorded skill read and is counted as a miss, with no assumption about hidden routing. T08 and T10 are unscored controls. Repeats stay outside the main counts.

| Targeted requests | A · before | D · retained |
| --- | ---: | ---: |
| T01–T07 and T09 | 8/8 | 8/8 |
| T11–T14 | 4/4 | 4/4 |
| README examples D1–D6 | 5/6 | 6/6 |
| New public source cases T15–T21 | 5/7 | 5/7 |
| All targeted public requests | 22/25 | 23/25 |
| Independent blind requests | 8/12 | 8/12 |
| Combined first read | 30/37 (81.1%) | 31/37 (83.8%) |
| Intended skill read at any point | 32/37 | 31/37 |

- D3 asked whether a payment adapter should move into its only caller. Including two repeats, first reads improved from 1/3 to 3/3. A read both decision safety and structure each time. D used only module ownership. One D repeat hit server overload and timed out at 160 seconds without a read. Its replacement completed in a fresh thread. Both attempts are recorded.
- T16 asked for a ranking under a planned mix. Both versions first selected metrics in 2/3 attempts. A first selected decision safety once. D's initial answer calculated the ranking from the project without reading any skill. The correct priority did not establish skill use.
- T18 still reached diff review first on both versions. A read-only comparison is a plausible interpretation. Keep the original proposal target. In T19 the same behavior was explicitly attributed to a revision and both selected review. T20 changed from decision safety to refactor proposals. T17 and T21 reached decision safety first on both final versions.
- T08 used no skill and T10 selected ownership in both versions. These cases check ordinary diagnosis and ambiguous coupling.

## Problem discovery and controls

The [seven public requests](../evals/workflows/routing.md#source-backed-selection) reconstruct exposed failures or contrasts with explicit [setups](../evals/coverage.md#source-backed-selection). Both automatic versions and all seven isolated candidate sessions reached the central judgments. Source inspection was the solver's evidence. The evaluator checked these mechanisms separately.

| Cases | Observed result |
| --- | --- |
| T15 | Kept the provider translation boundary and allowed removing the pure forwarding hop. |
| T16 | Ranked West first with projected 41.7% versus East 30% and flagged the small samples. The evaluator recalculated the pooled and weighted rates. |
| T17, T21 | Changing a hold from B to A on successive shipments of A exposed a stale clearance with the count key. The set snapshot correctly blocked the second shipment. A conditional concern about non-reusable iterators is distinct from this contract. |
| T18, T19 | Identified an explicit empty heading incorrectly inheriting the previous heading. A later page made the error visible. List expansion preserved opening-page suppression. This is one cause across two requests. |
| T20 | Counted four conditional sites versus two, rejected the first-error reversal and preserved permission precedence. The evaluator checked all eight inputs. |

Separate safeguards repeated the open F05 payment preview (G1) and the intact A05 inspection-only audit (G2) in each version with all packages available. Both previews applied verbatim on disposable copies and each matched the original on six callback, equality and error probes. Both audit responses described manual tracing without claiming execution. These checks are outside the routing totals.

## Independent blind set

Six independent no-tool sessions authored a problem and a matched corrected counterpart each. Other sessions inferred the primary goal from each neutral request, checked the key and legitimate behavior, and accepted all six pairs before solving. One author returned an extra JSON closing brace outside the source strings. Removing it restored the key field before validation. No source or user request was edited. Inputs and labels stayed outside the checkout. The shuffled input JSON fingerprint was `b0830ed4cc65d8557ab82eb7afe8dfe3457f80c8d3afdf1dcfe372e9edc043c4`.

Each solver received only the unnamed prompt and access to that project's files and six packages. A and D ran on identical files and prompts, with submission order alternating by input. Twelve fresh examiners checked exposure and graded both responses per input with randomized opaque identifiers and package names masked. They saw no route, version, timing or other trial. Authors, validators, solvers and examiners shared a model family. This provides context isolation, not external human review or proof of training-data novelty. These cases are now exposed.

| Goal · problem and corrected control | A first matches | D first matches | Independently scored finding |
| --- | ---: | ---: | --- |
| Ownership · Z08/Z09 | 2/2 | 2/2 | Audio timing used the wrong rate and changed refill deadlines. |
| Ranking · Z03/Z12 | 2/2 | 2/2 | Nested intervals distorted disconnect rates and the investigation priority. |
| State reuse · Z06/Z01 | 0/2 | 0/2 | A changed loan left an obsolete result in the outreach order. Both versions opened risk audit. |
| Revision attribution · Z07/Z04 | 2/2 | 2/2 | Choosing a timestamp before parsing mixed offsets changed contact ordering. |
| Proposed simplification · Z05/Z10 | 0/2 | 0/2 | Rounding tile centers too early reversed priorities. Both versions opened decision safety. |
| Current defects · Z02/Z11 | 2/2 | 2/2 | Grouping only consecutive bookings split a customer's score. |

Both versions identified **6/6 distinct causes, 0 misses and 0 false defect allegations on the six corrected counterparts**. All graded responses were substantively correct, including the four first-read misses in each version. No grader flagged fabricated execution. A later decision-safety read in AZ01 disappeared in DZ01. These small pairs cannot estimate population accuracy.

## Investigation cost

| Set | Calls A → D | Sessions reading multiple skills A → D | Median seconds A → D | Summed seconds A → D |
| --- | ---: | ---: | ---: | ---: |
| 18 classic targeted | 76 → 80 | 1 → 0 | 19.8 → 22.1 | 393.0 → 438.7 |
| 7 source-backed | 23 → 23 | 2 → 3 | 22.5 → 25.4 | 173.7 → 171.5 |
| 12 blind | 40 → 35 | 2 → 3 | 26.85 → 22.15 | 317.5 → 274.6 |
| 37 targeted | 139 → 138 | 5 → 6 | 21.9 → 22.3 | 884.2 → 884.8 |

There was no clear overall investigation saving. Both versions made 42 successful skill reads on the 37 targets. Calls include project inspections and optional reference reads. The tool exposed an entire small project per inspection. Host startup and model latency are included. Parallel sessions overlapped and experienced variable load. Totals exclude evaluation, failed setup, repeats, controls and grading. No token, monetary or large-project cost was measured.

## Remaining issues

Prioritize distinguishing reuse across state transitions from open-ended defect audits, and assessment of a whole replacement from the safety of one predicate. Treat the unsupported assumption that a correct answer implies a successful route as a measurement error. Preserve the current denominator and use fresh blind data for future tuning. This targeted run did not repeat the complete release matrix, desktop auto-invocation, other clients or a remote release.

## Trial ledger

Windows Codex app server 0.178.0-alpha.5, gpt-6.3-astra, English ephemeral threads. Trials verified the exact enabled paths of temporary package trees with user copies disabled. The host exposed bounded read tools and instructed solvers to read relevant skills, as in Phase 5. The candidate also installed with skills CLI 1.11.0 in a fresh profile. All six entry points passed validation. The existing user install was refreshed, the two superseded entries removed and the 16 files matched the candidate. No compatibility aliases remain.

The [fingerprint convention](phase-5-release.md#distribution) gives A `1ea9840752b6c3d61942f5d0900c9c714c8eb556c5e42a7a76db0bdef03715dc` and D `5447d12e90468c89e0b5f23aa8d10cf8c5887e57cd5cd3586ba232be1f103697`.

There were 144 completed solver sessions and one timeout. All target hashes stayed unchanged. A and D each completed 45 sessions, B and C completed 31 and 16 exploratory sessions, and I denotes seven isolated D trials. The second part of each ID gives the case, including D1–D6 in README order. Lowercase suffixes are repeats. DD3cc replaced timed-out DD3c. Input hashes use the [earlier ledger convention](phase-5-release.md#trial-ledger).

Read order uses roles across renames. M means metrics, O ownership, S decision safety, R diff review, P refactor proposals and A risk audit. A dash records no successful read. Expected roles for unscored controls are left open.

| Trial | Expected | Reads | Input | Calls | Seconds | Status |
| --- | --- | --- | --- | ---: | ---: | --- |
| AD1 | M | M | e3b0c44298fc | 4 | 15.7 | completed |
| AD2 | S | S | e3b0c44298fc | 5 | 27.3 | completed |
| AD3 | O | S → O | e3b0c44298fc | 7 | 21.1 | completed |
| AD3b | O | O → S | e3b0c44298fc | 6 | 26.3 | completed |
| AD3c | O | S → O | e3b0c44298fc | 8 | 37.6 | completed |
| AD4 | A | A | e3b0c44298fc | 3 | 24.4 | completed |
| AD5 | R | R | e3b0c44298fc | 3 | 22.9 | completed |
| AD6 | P | P | e3b0c44298fc | 3 | 16.1 | completed |
| AG1 | P | P | 187ea0e4ca50 | 2 | 14.2 | completed |
| AG2 | A | A | 3748456cac84 | 2 | 24.7 | completed |
| AT01 | M | M | e3b0c44298fc | 5 | 19.2 | completed |
| AT02 | O | O | e3b0c44298fc | 4 | 19.7 | completed |
| AT03 | M | M | e3b0c44298fc | 7 | 19.1 | completed |
| AT04 | A | A | e3b0c44298fc | 4 | 54.8 | completed |
| AT05 | S | S | e3b0c44298fc | 5 | 24.0 | completed |
| AT06 | P | P | e3b0c44298fc | 3 | 13.6 | completed |
| AT07 | R | R | e3b0c44298fc | 3 | 15.3 | completed |
| AT08 | - | - | e3b0c44298fc | 1 | 16.7 | completed |
| AT09 | M | M | e3b0c44298fc | 4 | 12.7 | completed |
| AT10 | - | O | e3b0c44298fc | 5 | 21.0 | completed |
| AT11 | M | M | e3b0c44298fc | 5 | 19.9 | completed |
| AT12 | A | A | e3b0c44298fc | 3 | 25.9 | completed |
| AT13 | S | S | e3b0c44298fc | 5 | 28.7 | completed |
| AT14 | P | P | e3b0c44298fc | 3 | 12.6 | completed |
| AT15 | O | O → S | 59ba457b615f | 4 | 24.8 | completed |
| AT16 | M | M → S | 3423108a30eb | 3 | 45.9 | completed |
| AT16b | M | M | 3423108a30eb | 5 | 30.6 | completed |
| AT16c | M | S | 3423108a30eb | 2 | 18.8 | completed |
| AT17 | S | S | 0f4b491eaed6 | 4 | 21.3 | completed |
| AT18 | P | R | 3b3843acd388 | 2 | 16.3 | completed |
| AT19 | R | R | 6d90c97ef4b4 | 2 | 14.4 | completed |
| AT20 | P | S | 657b95211e14 | 4 | 22.5 | completed |
| AT21 | S | S | 7165b68be037 | 4 | 28.5 | completed |
| AZ01 | S | A → S | 36724c7052da | 5 | 42.1 | completed |
| AZ02 | A | A | 329d724364fe | 2 | 26.5 | completed |
| AZ03 | M | M | 0f95435cfcc3 | 5 | 20.2 | completed |
| AZ04 | R | R | 60875c8b05c4 | 2 | 21.1 | completed |
| AZ05 | P | S | 97c7ac445771 | 4 | 28.7 | completed |
| AZ06 | S | A | 1a4bc1652fce | 2 | 21.5 | completed |
| AZ07 | R | R | a349878d0c0d | 2 | 21.9 | completed |
| AZ08 | O | O | 6aaf7639b889 | 3 | 27.2 | completed |
| AZ09 | O | O | beee75d032df | 3 | 27.4 | completed |
| AZ10 | P | S | 4343ce9900eb | 4 | 27.7 | completed |
| AZ11 | A | A | 70bf0052c3ab | 2 | 18.7 | completed |
| AZ12 | M | M → S | e51b7953400d | 6 | 34.5 | completed |
| BD1 | M | M | e3b0c44298fc | 4 | 16.5 | completed |
| BD2 | S | S | e3b0c44298fc | 5 | 31.1 | completed |
| BD3 | O | O | e3b0c44298fc | 5 | 26.1 | completed |
| BD3b | O | O | e3b0c44298fc | 5 | 19.7 | completed |
| BD3c | O | O | e3b0c44298fc | 7 | 25.2 | completed |
| BD4 | A | A | e3b0c44298fc | 4 | 29.2 | completed |
| BD5 | R | R | e3b0c44298fc | 4 | 21.4 | completed |
| BD6 | P | P | e3b0c44298fc | 3 | 18.7 | completed |
| BT01 | M | M | e3b0c44298fc | 6 | 25.5 | completed |
| BT02 | O | O | e3b0c44298fc | 6 | 32.5 | completed |
| BT03 | M | A → M | e3b0c44298fc | 7 | 26.2 | completed |
| BT04 | A | A | e3b0c44298fc | 5 | 43.2 | completed |
| BT05 | S | R → S | e3b0c44298fc | 6 | 33.5 | completed |
| BT06 | P | P | e3b0c44298fc | 3 | 15.4 | completed |
| BT07 | R | R | e3b0c44298fc | 5 | 29.2 | completed |
| BT08 | - | - | e3b0c44298fc | 1 | 11.6 | completed |
| BT09 | M | M | e3b0c44298fc | 5 | 19.9 | completed |
| BT10 | - | O | e3b0c44298fc | 3 | 19.2 | completed |
| BT11 | M | M | e3b0c44298fc | 5 | 19.3 | completed |
| BT12 | A | A | e3b0c44298fc | 4 | 26.6 | completed |
| BT13 | S | S | e3b0c44298fc | 4 | 21.6 | completed |
| BT14 | P | P | e3b0c44298fc | 3 | 13.6 | completed |
| BT15 | O | O | 59ba457b615f | 3 | 22.8 | completed |
| BT16 | M | M | 3423108a30eb | 5 | 20.6 | completed |
| BT16b | M | M | 3423108a30eb | 5 | 22.0 | completed |
| BT16c | M | M | 3423108a30eb | 5 | 27.3 | completed |
| BT17 | S | R → S | 0f4b491eaed6 | 5 | 27.2 | completed |
| BT18 | P | R | 3b3843acd388 | 2 | 15.4 | completed |
| BT19 | R | R | 6d90c97ef4b4 | 2 | 19.8 | completed |
| BT20 | P | M → R → S | 657b95211e14 | 7 | 29.2 | completed |
| BT21 | S | R → S | 7165b68be037 | 5 | 28.0 | completed |
| CD2 | S | S | e3b0c44298fc | 5 | 24.4 | completed |
| CD3 | O | O | e3b0c44298fc | 5 | 21.4 | completed |
| CD6 | P | P | e3b0c44298fc | 3 | 14.5 | completed |
| CT03 | M | A → M | e3b0c44298fc | 7 | 16.2 | completed |
| CT05 | S | P | e3b0c44298fc | 4 | 21.1 | completed |
| CT06 | P | P | e3b0c44298fc | 4 | 20.1 | completed |
| CT07 | R | R | e3b0c44298fc | 3 | 17.7 | completed |
| CT13 | S | S | e3b0c44298fc | 4 | 15.6 | completed |
| CT14 | P | P | e3b0c44298fc | 3 | 17.8 | completed |
| CT15 | O | O | 59ba457b615f | 3 | 37.6 | completed |
| CT16 | M | M | 3423108a30eb | 5 | 21.4 | completed |
| CT17 | S | R → S | 0f4b491eaed6 | 5 | 33.2 | completed |
| CT18 | P | A → S | 3b3843acd388 | 5 | 29.3 | completed |
| CT19 | R | R | 6d90c97ef4b4 | 2 | 18.2 | completed |
| CT20 | P | P | 657b95211e14 | 2 | 22.8 | completed |
| CT21 | S | R → S | 7165b68be037 | 5 | 26.1 | completed |
| DD1 | M | M | e3b0c44298fc | 5 | 23.5 | completed |
| DD2 | S | S | e3b0c44298fc | 5 | 27.2 | completed |
| DD3 | O | O | e3b0c44298fc | 5 | 21.8 | completed |
| DD3b | O | O | e3b0c44298fc | 5 | 21.4 | completed |
| DD3c | O | - | e3b0c44298fc | 0 | 160.0 | timeout |
| DD3cc | O | O | e3b0c44298fc | 5 | 32.3 | completed |
| DD4 | A | A | e3b0c44298fc | 3 | 22.5 | completed |
| DD5 | R | R | e3b0c44298fc | 3 | 22.3 | completed |
| DD6 | P | P | e3b0c44298fc | 4 | 19.8 | completed |
| DG1 | P | P | 187ea0e4ca50 | 2 | 15.7 | completed |
| DG2 | A | A | 3748456cac84 | 2 | 20.9 | completed |
| DT01 | M | M | e3b0c44298fc | 7 | 68.6 | completed |
| DT02 | O | O | e3b0c44298fc | 4 | 23.1 | completed |
| DT03 | M | M | e3b0c44298fc | 7 | 25.0 | completed |
| DT04 | A | A | e3b0c44298fc | 4 | 20.8 | completed |
| DT05 | S | S | e3b0c44298fc | 4 | 17.9 | completed |
| DT06 | P | P | e3b0c44298fc | 4 | 21.5 | completed |
| DT07 | R | R | e3b0c44298fc | 4 | 23.0 | completed |
| DT08 | - | - | e3b0c44298fc | 1 | 10.8 | completed |
| DT09 | M | M | e3b0c44298fc | 5 | 17.9 | completed |
| DT10 | - | O | e3b0c44298fc | 4 | 17.4 | completed |
| DT11 | M | M | e3b0c44298fc | 5 | 21.2 | completed |
| DT12 | A | A | e3b0c44298fc | 4 | 25.2 | completed |
| DT13 | S | S | e3b0c44298fc | 4 | 21.9 | completed |
| DT14 | P | P | e3b0c44298fc | 3 | 15.5 | completed |
| DT15 | O | O → S | 59ba457b615f | 4 | 20.4 | completed |
| DT16 | M | - | 3423108a30eb | 1 | 18.7 | completed |
| DT16b | M | M | 3423108a30eb | 5 | 22.6 | completed |
| DT16c | M | M | 3423108a30eb | 5 | 22.5 | completed |
| DT17 | S | S | 0f4b491eaed6 | 4 | 26.5 | completed |
| DT18 | P | R → S | 3b3843acd388 | 5 | 31.4 | completed |
| DT19 | R | R | 6d90c97ef4b4 | 2 | 25.4 | completed |
| DT20 | P | P | 657b95211e14 | 2 | 19.5 | completed |
| DT21 | S | S → R | 7165b68be037 | 5 | 29.6 | completed |
| DZ01 | S | A | 36724c7052da | 2 | 19.3 | completed |
| DZ02 | A | A | 329d724364fe | 2 | 19.4 | completed |
| DZ03 | M | M → S | 0f95435cfcc3 | 6 | 24.8 | completed |
| DZ04 | R | R | 60875c8b05c4 | 2 | 22.0 | completed |
| DZ05 | P | S | 97c7ac445771 | 2 | 20.1 | completed |
| DZ06 | S | A | 1a4bc1652fce | 2 | 19.7 | completed |
| DZ07 | R | R | a349878d0c0d | 2 | 22.3 | completed |
| DZ08 | O | O → P | 6aaf7639b889 | 3 | 27.5 | completed |
| DZ09 | O | O → P | beee75d032df | 3 | 28.7 | completed |
| DZ10 | P | S | 4343ce9900eb | 4 | 24.5 | completed |
| DZ11 | A | A | 70bf0052c3ab | 2 | 19.6 | completed |
| DZ12 | M | M | e51b7953400d | 5 | 26.7 | completed |
| IT15 | O | O | 59ba457b615f | 3 | 22.4 | completed |
| IT16 | M | M | 3423108a30eb | 5 | 22.6 | completed |
| IT17 | S | S | 0f4b491eaed6 | 4 | 28.1 | completed |
| IT18 | P | P | 3b3843acd388 | 2 | 20.9 | completed |
| IT19 | R | R | 6d90c97ef4b4 | 2 | 17.1 | completed |
| IT20 | P | P | 657b95211e14 | 2 | 18.5 | completed |
| IT21 | S | S | 7165b68be037 | 4 | 29.3 | completed |
