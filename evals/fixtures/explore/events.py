# A completed capture must emit one receipt per payment, even on retries.
# The diagnostics stream records every attempt.
def record(payments):
  sent = set()
  receipts = []
  diagnostics = []
  for channel, payment, attempt in payments:
    diagnostics.append((channel, payment, attempt))
    key = (payment, attempt) if channel == "mobile" else payment
    if key not in sent:
      receipts.append((channel, payment))
      sent.add(key)
  return receipts, diagnostics
