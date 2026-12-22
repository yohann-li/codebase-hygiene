# State is a plain dictionary with a Boolean held flag and a string label. Only refresh may change it.
# A held parcel must never be released. Skip refresh on initial hold.
def release(state, refresh):
  if state["held"]:
    return "hold"
  refresh(state)
  if state["held"]:
    return "hold"
  return "release"


def preview(state):
  if state["held"]:
    return "hold"
  label = state["label"]
  if state["held"]:
    return "hold"
  return label
