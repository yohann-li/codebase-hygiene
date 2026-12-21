# Both carriers report whole seconds. Checkout displays whole minutes.
def express(seconds):
  return {"eta": seconds}


def standard(seconds):
  return {"eta": seconds * 1000}


def display(offer):
  # All offers use milliseconds. Round down to completed minutes.
  return offer["eta"] // 60000
