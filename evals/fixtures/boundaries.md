# Additional investigation prompts

Take one question at a time. Ask for the triggering case, one counterexample and how to verify the proposed action.

- B01 · Deployment. TypeScript reads a browser version, Python checks an environment flag and Go reads a deployment setting inside pricing. A centrally guaranteed minimum version is documented for only one service. Which assumptions can move to startup? What if an input changes per request?
- B02 · Support. Three clients contain version-specific branches. A supported offline client sends old saves monthly. The online event log covers only a week. What would justify removing any branch?
- B03 · Defaults. Compare a required TypeScript amount defaulting via nullish coalescing, an optional options object default, Python truthiness when zero is valid, and Go nil input for a required tier.
- B04 · Errors. Compare an empty TypeScript catch, a Python except returning a success value, a Go error checked with an empty body, and a discarded Go write error. How does a documented noncritical telemetry failure differ from an unconfirmed payment?
- B05 · Mutable state. A Python function appends the current user's ID to a default list. Call it twice with no list and again with an explicit caller-owned list. Which behavior must be preserved?
- B06 · Ordered decisions. TypeScript and Python use nested conditional expressions to return the first of permission, stock or credit errors. Two checks fail together and the last check writes an event. Which simplifications preserve the observed sequence?
- B07 · Module boundaries. A TypeScript deep relative import accesses another feature's private cache. A Python relative import stays inside the same package. A Go checkout module calls internal pricing implementation details instead of its public quote function. Trace the relevant edges and decide which require intervention.
