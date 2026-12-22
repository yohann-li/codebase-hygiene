# Which evidence could change the design?

Start with a concrete maintenance request, failure or observed cost. Pick the question whose answer would separate the plausible options. Several perspectives may support one change. Combine their evidence and leave irrelevant perspectives out.

| Observation | Perspective and decisive question | Useful contrast |
| --- | --- | --- |
| Nested checks obscure the normal path | Readability. Can an early exit express the same precedence? | A return that skips required cleanup breaks the contract. |
| Similar expressions recur | Functional decomposition. Do pure operations have the same meaning and inputs? | Extract a shared conversion. Keep independently rounded refunds separate from subtotal rounding. |
| One selector changes literals | Data modeling. Can rows represent all differences? | A constant table fits rates. Entries that run remote lookups during construction may introduce effects. |
| Behavior changes independently | Design patterns. Can callers select different algorithms under one contract? | A function parameter may suffice for a strategy. For transitions governed by previous events, check a state machine instead. |
| Many operations inspect another object's internals | Object responsibility. Which object can enforce the invariant locally? | Move behavior to the owner if it hides detail. Keep unrelated reporting formats outside. |
| Similar rules cross boundaries | Domain modeling. Who changes the rule and what terms do they use? | One eligibility policy may warrant a named predicate. Matching thresholds owned by different regulators can diverge. |
| Flags and optional fields interact | Type design. Which combinations are impossible after validation? | Express valid variants and handle them exhaustively. Keep raw input checks at the boundary. |
| An expensive check recurs | Performance. Is repeat work material on a representative workload, and can its result be reused? | A stable answer can still require a fresh audit event. |

For each live option, trace the next real change through the files or callers it touches. Explain what becomes easier and where the complexity goes. Keep static counts, measured runtime and predicted maintenance effects separate. A smaller branch count alone cannot justify a new extension point.
