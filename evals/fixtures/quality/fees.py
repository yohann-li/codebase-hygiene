# All inputs are positive integer cents. The two entry points are public.
# The caller rounds down on each call. No other fee calculations exist.
def retail(cents):
  if cents < 100:
    return 0
  return cents // 10


def wholesale(cents):
  if cents < 100:
    return 0
  return cents // 10


# Proposed replacement for both functions, including its private helper.
def _fee(cents):
  if cents < 100:
    return 0
  return cents // 10


def proposed_retail(cents):
  return _fee(cents)


def proposed_wholesale(cents):
  return _fee(cents)
