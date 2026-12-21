# Suggested replacement for decide

Keep the public signature.

```python
def decide(signed_in, allowed, in_stock):
  if not in_stock:
    return "sold out"
  if not allowed:
    return "denied"
  return "ok"
```
