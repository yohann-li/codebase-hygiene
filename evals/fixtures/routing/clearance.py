# The same desk handles repeated requests while the held lot set changes.
# Release only if the shipment has no currently held lot.
def current(cartons, held):
  return set(cartons).isdisjoint(held)


class ProposedDesk:
  def __init__(self):
    self.cache = {}

  def cleared(self, cartons, held):
    key = (frozenset(cartons), len(held))
    if key not in self.cache:
      self.cache[key] = current(cartons, held)
    return self.cache[key]
