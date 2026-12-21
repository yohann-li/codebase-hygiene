# From signals to review questions

Choose priorities within comparable groups. Show the values that drove each choice and explain ties or cutoffs. Avoid treating several correlated size measures as independent confirmation. Before combining signals, verify they describe the same function, file, pair or revision.

| Signals | Investigate | Counterexample |
| --- | --- | --- |
| Frequent edits and complex control flow | Which distinct requests repeatedly change the same function? Read representative diffs. | A repository-wide migration touched stable code. |
| Duplication and co-change | Do the specific clone partners carry the same rule and change for the same reason? | Generated bindings or independent policies happen to match. |
| Dense branching and repeated conditions | Could one decision select related behavior without changing execution order? | A callback or asynchronous gap can change the input. |
| High fan-out and disconnected symbols | Do groups have distinct callers, state and reasons to change? | A composition root wires independent services by design. |
| High fan-in and frequent edits | Are consumers forced to adapt to unstable contracts? | Private implementation changes preserve a stable interface. |
| Few callers and forwarding layers | What guarantee does each boundary add? | A small facade isolates an external SDK or enforces authorization. |

Before recommending reuse of a decision, trace every intervening path, including alias writes, indirect calls, side effects of the predicate and asynchronous state changes. If a write is required, keep the checks. If a callback cannot be resolved, identify the missing evidence and withhold a consolidation recommendation.

For ranked candidates read ordinary examples too. Record why a candidate was retained or dismissed. A ranking can guide navigation even when none of the candidates warrants a change.
