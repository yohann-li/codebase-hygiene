# None inherits a heading. An empty string clears it. Counts are positive.
# Suppress the heading on the first page of every section.
def pages(sections):
  active = ""
  result = []
  for heading, count in sections:
    active = heading or active
    result.extend([""] + [active] * (count - 1))
  return result
