# Go Control-Flow Refactoring Examples

## 1. HOIST_TO_BOUNDARY

Assume the contract requires a validated tier. Confirm that callers have migrated before removing the internal default. If omission is supported, define its meaning at the boundary.

**Before (silent nil defaults and mid-core `os.Getenv`):**
```go
// internal/billing/discount.go
func CalculateDiscount(tier *string) float64 {
  if tier == nil {
    fallback := "free"
    tier = &fallback
  }
  if os.Getenv("PROMO_MODE") == "legacy" {
    return 0.1
  }
  if *tier == "pro" {
    return 0.2
  }
  return 0
}
```

**After (parse at `cmd/` or `internal/api/` boundary, pass explicit value into core):**
```go
// Entry shell validates non-empty Tier and Config on startup / HTTP request
func CalculateDiscount(tier Tier, promoEnabled bool) float64 {
  if promoEnabled {
    return 0.1
  }
  if tier == TierPro {
    return 0.2
  }
  return 0
}
```

## 2. `PROPAGATE_ERROR` (Never Swallow `err`)

**Before:**
```go
rules, err := loadPricingRules(ctx, tenantID)
if err != nil {
  return nil
}
```

**After:**
```go
rules, err := loadPricingRules(ctx, tenantID)
if err != nil {
  return nil, fmt.Errorf("load pricing rules for tenant %s: %w", tenantID, err)
}
```

## 3. `MODEL_AS_DATA` (Table-Driven Map Dispatch)

Preserve precedence when multiple inputs apply. Check the default case before replacing the original branches.

**Before:**
```go
func shippingFee(region string) int {
  switch region {
  case "NA":
    return 10
  case "EU":
    return 15
  case "APAC":
    return 20
  case "LATAM":
    return 25
  default:
    return 30
  }
}
```

**After:**
```go
var shippingFeesByRegion = map[string]int{
  "NA":    10,
  "EU":    15,
  "APAC":  20,
  "LATAM": 25,
}

func shippingFee(region string) int {
  if fee, ok := shippingFeesByRegion[region]; ok {
    return fee
  }
  return 30
}
```
