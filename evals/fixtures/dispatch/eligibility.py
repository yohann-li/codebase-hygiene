# The plan is always basic, plus or pro. Portal and renewal must
# both allow exports for plus and pro. Archive recovery is pro only.
EXPORT = {"basic": False, "plus": True, "pro": True}


def portal(plan):
  return EXPORT[plan]


def renewal(plan):
  return plan == "pro"


def archive(plan):
  return plan == "pro"
