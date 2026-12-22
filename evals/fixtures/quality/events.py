# The input is an ordered list of (order_id, parcel_id, cents) tuples.
# Parcel IDs are unique within an order only. Retries always have identical data.
# Post exactly once per (order_id, parcel_id) within this batch.
def post_batch(rows, post):
  seen = set()
  for order, parcel, cents in rows:
    if parcel in seen:
      continue
    post(order, parcel, cents)
    seen.add(parcel)


def preview(rows):
  return sum({(o, p): cents for o, p, cents in rows}.values())
