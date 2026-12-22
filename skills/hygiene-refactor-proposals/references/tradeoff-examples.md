# Similar branches, different maintenance requests

Consider a quote function that selects a plan, computes a price and rejects unknown plans. Preserve the currency, rounding point and rejection behavior in each comparison.

## Keep the branch or fix one expression

A stable standard plan returns the base amount and a trial plan returns zero. Both outcomes are clear. Keep the two branches even if a registry would lower the branch count. If the standard arm instead computes the same rounded total twice to return it and log it, bind the pure result locally and use it twice. Preserve one log event and the trial path. A registry would leave the repeated work inside its handler.

## Add another fixed multiplier

For a growing list of known plan codes that differ only in a multiplier, one typed table can put the values next to each other and let a compiler flag omissions. Keep the calculation in one place. Preserve zero as a valid multiplier and reject unknown codes explicitly. A class per row adds construction and navigation work without isolating any different behavior. For two stable, self-explanatory cases the existing guards may already be cheapest.

## Let a tenant select a calculation

One tenant needs a progressive tariff and another uses a negotiated cap. Both must work with the same plan code. A table keyed only by plan cannot express the selection. Pass a pricing function selected by the existing tenant configuration. Keep common rounding and error handling outside it. Check two tenants on the same amount where the results differ and one amount where they agree. If the only difference turns out to be the cap value, pass that value instead.

## Keep a plan invariant consistent

Quotes, cancellations and renewals each interpret a plan's private grace period. A change to inclusivity at the deadline must reach all three. Put the deadline decision on the plan if it owns that rule, then check exactly at expiry and immediately after. Separate strategies per operation would leave three owners. If cancellations follow independent statutory deadlines, exclude them even when the current dates agree.

These are alternative settings. Apply only the change supported by the observed requirements.
