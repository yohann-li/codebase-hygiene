# The catalogue supplies nonnegative integer cents per order item.
# Charge half the subtotal, rounded up to the next cent if needed.
# Returns are processed as independent item transactions. For each
# item refund half its listed cents, rounding that refund up separately.
def charge(items):
  return sum((item + 1) // 2 for item in items)


def refund(items):
  return sum((item + 1) // 2 for item in items)
