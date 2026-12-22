"""A renewal may reuse a grant for the same period and seat count.
Otherwise call register exactly once, even when seats exceed the limit.
register records the attempt and returns seats <= 10. Inputs are positive
integers. The previous tuple holds (period, seats, granted).
"""


def renew(previous, period, seats, register):
  if seats > 10:
    return False
  return register(period, seats)


def refresh(previous, period, seats, register):
  return register(period, seats)
