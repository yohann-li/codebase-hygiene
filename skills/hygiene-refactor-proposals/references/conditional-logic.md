# Conditional decisions in context

## Ordered guards

A permission check precedes a quota check. Both return an error and each records an attempt. Flattening nested success branches into early returns can preserve that order. Building a list of both results before selecting the first failure calls quota even on denial. Trace denied plus exhausted, allowed plus exhausted and ordinary success. If a `finally` block records completion, keep both exits inside its scope.

## Closed types and open inputs

A job is queued without a receipt or completed with a receipt. A Boolean plus an optional receipt also permits a completed job with no receipt. If producers guarantee the two valid shapes internally, encode that fact at the validated boundary.

```ts
type Job =
  | { status: "queued", receipt?: never }
  | { status: "completed", receipt: string }

function label(job: Job): string {
  switch (job.status) {
    case "queued": return "Waiting"
    case "completed": return job.receipt
    default: {
      const missing: never = job
      return missing
    }
  }
}
```

The exhaustiveness check exposes a missing branch when a variant is added. It assumes a validated job. Reject malformed wire data before constructing it and preserve the existing error. A cast alone cannot validate JSON. If receipts legitimately arrive later, model that intermediate state or keep the guard.

## Effects and time

Two checks of a live balance surround a reservation. A pure predicate extracted once and called twice can clarify the rule. Saving its first result can approve an overdraft. Compare a reservation that crosses the threshold with one that leaves enough funds. Reuse requires evidence about the observed state and the permitted number of calls.
