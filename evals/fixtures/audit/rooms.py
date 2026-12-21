# Times are integer minutes within a day. Intervals include their
# start and exclude their end. All intervals have positive length.
# Each calendar contains sorted, nonoverlapping reservations.
# A room may also have maintenance periods that overlap reservations.
# Return the earliest start that fits the requested positive duration
# entirely inside opening hours, or None if there is no fit.

def first_opening(hours, reservations, maintenance, duration):
  opening, closing = hours
  blocked = sorted(reservations + maintenance)
  cursor = opening
  for start, end in blocked:
    if end <= opening:
      continue
    if start >= closing:
      break
    if start - cursor >= duration:
      return cursor
    cursor = max(cursor, end)
  if closing - cursor >= duration:
    return cursor
  return None
