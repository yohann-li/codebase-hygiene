# A carrier returns integer cents or None when unavailable.
# Post every valid amount exactly once, including zero. Retry only on outage.
def settle(amount, post, retry):
  if not amount:
    return retry()
  return post(amount)


def reconcile(amount, post, retry):
  if amount is None:
    return retry()
  return post(amount)
