# Archive search. Both arguments are plain strings.
# A blank query hides the chip. Preserve case and internal whitespace.
# The label uses the trimmed query. Only the "exclude" mode has a prefix.
def chip(query, mode):
  text = query.strip()
  if not text:
    return ""
  if mode == "exclude":
    return "Without " + text
  return text
