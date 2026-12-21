# All three inputs are built-in Booleans. Permission denial takes precedence.
# A signed-in customer needs inventory. Guests need inventory too.
def decide(signed_in, allowed, in_stock):
  if not allowed:
    return "denied"
  if signed_in:
    if not in_stock:
      return "sold out"
  elif not in_stock:
    return "sold out"
  return "ok"
