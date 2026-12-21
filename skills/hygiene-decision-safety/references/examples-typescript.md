# TypeScript Control-Flow Refactoring Examples

## 1. HOIST_TO_BOUNDARY

Assume the contract requires a validated tier. Confirm that callers have migrated before removing the internal default. If omission is supported, define its meaning at the boundary.

**Before (defensive fallbacks scattered inside core):**
```ts
export function calculateDiscount(user?: { tier?: string }) {
  const tier = user?.tier ?? 'free'; // silent fallback masking missing contract
  return tier === 'pro' ? 0.2 : 0;
}
```

**After (parse at entry shell, trust typed contract in core):**
```ts
// Entry shell (src/api/checkout.ts)
const UserSchema = z.object({ tier: z.enum(['free', 'pro']) });
const user = UserSchema.parse(req.body.user); // Fail Fast

// Functional core (src/billing/discount.ts)
export function calculateDiscount(user: { tier: 'free' | 'pro' }) {
  return user.tier === 'pro' ? 0.2 : 0;
}
```

## 2. `PROPAGATE_ERROR`

**Before:**
```ts
try {
  return await loadPricingRules(tenantId);
} catch (err) {
  console.log(err);
  return []; // silent fake empty result
}
```

**After:**
```ts
try {
  return await loadPricingRules(tenantId);
} catch (err) {
  throw new Error(`Failed to load pricing rules for tenant ${tenantId}`, { cause: err });
}
```

## 3. `MODEL_AS_DATA` (Table-Driven / Discriminated Union)

Preserve precedence when multiple inputs apply. Check the default case before replacing the original branches.

**Before:**
```ts
function getLabel(isLoading: boolean, hasError: boolean, hasData: boolean) {
  if (isLoading) return 'Loading...';
  if (hasError) return 'Failed';
  if (hasData) return 'Ready';
  return 'Idle';
}
```

**After:**
```ts
type ViewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'ready'; data: unknown };

const STATUS_LABELS: Record<ViewState['status'], string> = {
  idle: 'Idle',
  loading: 'Loading...',
  error: 'Failed',
  ready: 'Ready',
};
```
