# Zones are built-in strings. Weight is a positive integer in kg.
# New zones arrive every month. All use integer cents per kg.
def charge(zone, kg):
  if zone == "port":
    return kg * 0
  if zone == "hill":
    return kg * 7
  raise ValueError(zone)


# Method names are built-in strings. Only air and rail are supported today.
# Call the selected method once and propagate its errors unchanged.
# Each depot supplies its own pair of algorithms at startup.
def quote(method, kg, depot):
  if method == "air":
    return depot.air(kg)
  if method == "rail":
    return depot.rail(kg)
  raise ValueError(method)
