# Each carrier sets its own inclusive capacity. Dispatch and booking must agree.
# The city sets a separate inspection limit for each carrier.
class Carrier:
  def __init__(self, code, bays, reserved):
    self.code = code
    self.bays = bays
    self.reserved = reserved


def book(carrier, units):
  return units <= carrier.bays - carrier.reserved


def dispatch(carrier, units):
  return units <= carrier.bays - carrier.reserved


def inspect_load(carrier, units, city_limits):
  return units > city_limits[carrier.code]
