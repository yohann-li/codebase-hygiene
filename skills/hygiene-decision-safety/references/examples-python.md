# Python Control-Flow Refactoring Examples

## 1. HOIST_TO_BOUNDARY

Assume the contract requires a validated tier. Confirm that callers have migrated before removing the internal default. If omission is supported, define its meaning at the boundary.

**Before (silent `or` fallbacks & mutable defaults scattered inside core):**
```python
# src/billing/discount.py
def calculate_discount(user: dict | None = None, coupons: list[str] = []) -> float:
    data = user or {}
    tier = data.get("tier") or "free"
    return 0.2 if tier == "pro" else 0.0
```

**After (parse at entry shell, trust typed contract in core):**
```python
# Entry shell (src/api/checkout.py)
from pydantic import BaseModel
from typing import Literal

class CheckoutUser(BaseModel):
    tier: Literal["free", "pro"]

# Core (src/billing/discount.py)
def calculate_discount(user: CheckoutUser, coupons: tuple[str, ...] = ()) -> float:
    return 0.2 if user.tier == "pro" else 0.0
```

## 2. `PROPAGATE_ERROR` (No Silent `except`)

**Before:**
```python
try:
    return load_pricing_rules(tenant_id)
except Exception:
    return []  # masks DB or network outage
```

**After:**
```python
try:
    return load_pricing_rules(tenant_id)
except OSError as exc:
    raise RuntimeError(f"Failed to load pricing rules for tenant {tenant_id}") from exc
```

## 3. `MODEL_AS_DATA` (Table-Driven Mapping & Enum State)

Preserve precedence when multiple inputs apply. Check the default case before replacing the original branches.

**Before:**
```python
def status_label(is_loading: bool, has_error: bool, is_ready: bool) -> str:
    if is_loading and not has_error and not is_ready:
        return "Loading..."
    if has_error:
        return "Failed"
    if is_ready:
        return "Ready"
    return "Idle"
```

**After:**
```python
from enum import Enum

class ViewStatus(str, Enum):
    IDLE = "idle"
    LOADING = "loading"
    ERROR = "error"
    READY = "ready"

STATUS_LABELS: dict[ViewStatus, str] = {
    ViewStatus.IDLE: "Idle",
    ViewStatus.LOADING: "Loading...",
    ViewStatus.ERROR: "Failed",
    ViewStatus.READY: "Ready",
}
```
