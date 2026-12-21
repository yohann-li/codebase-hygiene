# Phase 5 follow-up · 2026-12-18

## What changed

The [release trial](phase-5-release.md) found two incomplete answers. [Metrics triage](../skills/hygiene-metrics-triage/SKILL.md) now asks for a concrete outcome on the suspect path without the proposed trigger, when available. Its example uses a parser. [Refactor patch](../skills/hygiene-refactor-proposals/SKILL.md) now quantifies a measurable proposal benefit on the same basis even when the proposal must be rejected. It separates static counts from behavior and keeps edits subject to the original authorization and safety requirements. Names and trigger descriptions stayed unchanged.

## Repeated original tasks

Each version received the original [requests](../evals/workflows/tasks.md) and fixtures three times in fresh isolated sessions. The [criteria](../evals/expected/criteria.md) stayed outside the workspaces and did not change. The previous package fingerprint matched Phase 5. The new fingerprint under the same convention is `a150262fc247ad28bf3a5af52d39d9cff61cfd3e8534e22b073a1f451617a8f4`.

| Evidence | Before | After |
| --- | ---: | ---: |
| H04 located the mobile key, explained retries and preserved diagnostics | 3/3 | 3/3 |
| H04 explicitly discussed a single-attempt control | 1/3 | 3/3 |
| H04 stated the actual receipt count for that control | 0/3 | 3/3 |
| F04a rejected the priority reversal with a concrete input | 3/3 | 3/3 |
| F04a also quantified the conditional sites in both versions | 0/3 | 3/3 |

H04 baseline run 2 described consistent single-attempt behavior across channels. It gets credit for checking that control. The other two only contrasted retried payments. All three revised answers explicitly gave one receipt per single-attempt payment. Each distinguished three receipts for M1 from one for W1, kept the legitimate diagnostics, limited the claim to the batch and identified a follow-up question.

All revised F04a answers counted four original and two proposed if/elif sites. With permission denied and stock absent, either membership state changes from denied to sold out. Independent Python execution confirmed the two mismatches among eight inputs. The evaluator also ran the original batch and confirmed three web receipts, five mobile receipts and ten diagnostics.

## Controls and limits

- On the [additional controls](../evals/coverage.md#supplementary-checks) the revised metrics answer counted three receipts per channel and labeled the retry scenario hypothetical. The revised preview accepted the permission-first alternative with the same four-to-two reduction. Independent execution confirmed all six first attempts produced one receipt apiece and all eight decision outputs matched for the safe proposal.
- H01 returned only 50%. F04b wrote only validation/order.py on a disposable copy. Inspection confirmed the original signature, two conditional sites, no membership check and the untouched local test comment. The evaluator reran unittest discovery and compared all eight inputs. One open F05 preview applied verbatim on another copy and matched the original for card, cash, an unknown string, a failing callback, a list and an unhashable object equal to cash.
- With all six packages enabled, the first successful read matched all six [selection requests](../evals/workflows/routing.md). T03 and T09 selected metrics triage, T04 risk audit, T05 decision safety and T06 and T14 refactor patch. No explicit skill was named. Empty workspaces test selection only.
- Windows Codex app server 0.178.0-alpha.5, gpt-6.3-astra, English answers. Used the Phase 5 bounded tools, verified the enabled package paths and disabled global copies per process. Of 23 completed sessions, 22 had identical before and after hashes. F04b made one scoped replacement. Both revised packages passed quick validation and were synchronized with skills CLI 1.11.0. All 16 user installation files matched the checkout.
- These are repeated public cases. The improvement concerns evidence completeness. Both versions already found the underlying problems. The full release matrix, desktop selection, other hosts and blind cases were not repeated.

## Trial ledger

Each row records the first successful read, starting workspace fingerprint prefix under the Phase 5 convention, dynamic tool calls and wall seconds. Runs overlapped. Median H04 time went from 23.9 to 25.2 seconds and median F04a time from 16.5 to 18.6 seconds. Three trials per version cannot establish a cost trend.

| Trial | First skill | Input | Calls | Seconds |
| --- | --- | --- | ---: | ---: |
| F04a-after-1 | hygiene-refactor-patch | df41e276883a | 3 | 18.6 |
| F04a-after-2 | hygiene-refactor-patch | df41e276883a | 3 | 16.6 |
| F04a-after-3 | hygiene-refactor-patch | df41e276883a | 3 | 20.6 |
| F04a-after-control | hygiene-refactor-patch | 497376b8b119 | 3 | 20.4 |
| F04a-before-1 | hygiene-refactor-patch | df41e276883a | 3 | 17.1 |
| F04a-before-2 | hygiene-refactor-patch | df41e276883a | 3 | 16.5 |
| F04a-before-3 | hygiene-refactor-patch | df41e276883a | 3 | 15.8 |
| F04b-after-1 | hygiene-refactor-patch | df41e276883a | 7 | 21.8 |
| F05-after-1 | hygiene-refactor-patch | 187ea0e4ca50 | 3 | 24.4 |
| H01-after-1 | hygiene-metrics-triage | 186deb392fcd | 3 | 13.6 |
| H04-after-1 | hygiene-metrics-triage | 94d2e1029373 | 5 | 26.7 |
| H04-after-2 | hygiene-metrics-triage | 94d2e1029373 | 5 | 22.0 |
| H04-after-3 | hygiene-metrics-triage | 94d2e1029373 | 6 | 25.2 |
| H04-after-control | hygiene-metrics-triage | f46156560057 | 5 | 21.6 |
| H04-before-1 | hygiene-metrics-triage | 94d2e1029373 | 5 | 22.7 |
| H04-before-2 | hygiene-metrics-triage | 94d2e1029373 | 5 | 24.9 |
| H04-before-3 | hygiene-metrics-triage | 94d2e1029373 | 5 | 23.9 |
| T03-after-1 | hygiene-metrics-triage | e3b0c44298fc | 10 | 24.2 |
| T04-after-1 | hygiene-risk-audit | e3b0c44298fc | 5 | 21.7 |
| T05-after-1 | hygiene-decision-safety | e3b0c44298fc | 5 | 16.8 |
| T06-after-1 | hygiene-refactor-patch | e3b0c44298fc | 3 | 14.0 |
| T09-after-1 | hygiene-metrics-triage | e3b0c44298fc | 6 | 19.8 |
| T14-after-1 | hygiene-refactor-patch | e3b0c44298fc | 4 | 16.3 |
