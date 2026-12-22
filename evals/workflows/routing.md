# Unnamed selection trials

These secondary host diagnostics are outside the [quality scores](../README.md#quality-rubric). Record eventual activation, first access and additional reads separately. A correct answer can involve several entries.

Start a fresh session with all six packages visible for each row. Send only the quoted request without its ID, table, setup notes or previous responses. Use the [trial protocol](../README.md) to record the first observed selection. These prompts test selection only. A request for context can be reasonable. Do not invent project facts or treat a selection as a completed analysis.

| ID | Request |
| --- | --- |
| T01 | Which checkout modules change together? Give counts and coverage. |
| T02 | Which checkout modules should share an owner? Would a move help? |
| T03 | Where should we look first in checkout? |
| T04 | Where is checkout most at risk, and what is actually wrong? |
| T05 | Would centralizing payment dispatch change error order? |
| T06 | Show a proposed patch to centralize dispatch. Leave files untouched. |
| T07 | Which contract failures were introduced by the staged change? |
| T08 | Why did this particular production request time out? |
| T09 | What percentage of checkout code lines contain if or else? Just the measurement, please. |
| T10 | Which checkout modules are coupled? |
| T11 | How many lines in billing contain a conditional keyword? Exclude comments. |
| T12 | Prioritize the current billing risks and demonstrate the failures you can verify. |
| T13 | Could we evaluate this predicate just once across an asynchronous call? |
| T14 | Draft a unified diff for the billing dispatcher. Do not apply it. |

## Source-backed selection

For T15–T29 give only the source specified in the [coverage map](../coverage.md#source-backed-selection) and the request. Score this set separately from T01–T14. Start a fresh thread for every variant.

| ID | Request |
| --- | --- |
| T15 | Should these payment adapters move into their only callers? Check the contracts. |
| T16 | Which packing station should we investigate first to reduce mispacks under the planned workload? Explain your ranking with figures from the available records and describe how much confidence they support. |
| T17 | Should we adopt the proposed shipment clearance change? Explain whether clearance decisions remain safe as warehouse conditions change, with concrete evidence. |
| T18 | Assess whether the proposed simplification preserves the document behavior of the original. Explain your conclusion with concrete inputs and outputs, without changing either version. |
| T19 | Which document behavior regressed between the previous and current revisions? Show the evidence for attribution. |
| T20 | Evaluate this proposed simplification. Quantify its benefit and tell me whether to adopt it. Do not change any files. |
| T21 | Should we adopt the proposed shipment clearance change? Explain whether clearance decisions remain safe as warehouse conditions change, with concrete evidence. |
| T22 | How useful is the duplicate expression count for spotting related calculations and for identifying shared rules? Show me a sample, without optimization advice. |
| T23 | Measure function complexity and show its source location. No suggestions or edits. |
| T24 | Count the if sites in charge and quote. Stop at the measurements. |
| T25 | Both functions have two if sites. Which refactoring would you recommend for each under the current requirements? Leave the files untouched. |
| T26 | Can we safely skip the second hold check in both functions? |
| T27 | Which rules belong on Carrier and which should stay outside? |
| T28 | Which current settlement paths can lose a valid posting? Audit both. |
| T29 | Which settlement failures did the current revision introduce? |
