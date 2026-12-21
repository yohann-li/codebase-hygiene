def pay(method, card, cash):
  if method == "card":
    return card()
  if method == "cash":
    return cash()
  raise ValueError(method)
