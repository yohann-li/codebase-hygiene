# None inherits a heading. An empty string clears it. Counts are positive.
# Suppress the heading on the first page of every section.
def pages(sections):
  active = ""
  result = []
  for heading, count in sections:
    if heading is not None:
      active = heading
    for index in range(count):
      result.append(active if index else "")
  return result
