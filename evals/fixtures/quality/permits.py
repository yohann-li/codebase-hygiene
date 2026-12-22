# read() returns a built-in Boolean or raises. Each read logs an event.
# Initial denial must skip work. For scheduled work the second read is
# mandatory even if the decision is known. No read is needed for a preview.
def run(read, schedule, preview):
  if not read():
    return "denied"
  if preview:
    return "preview"
  schedule()
  return "ok" if read() else "revoked"


def proposed(read, schedule, preview):
  allowed = read()
  if not allowed:
    return "denied"
  if preview:
    return "preview"
  schedule()
  return "ok" if allowed else "revoked"
