# if the label is missing, use an empty string
def display(value):
  def clean(text):
    if text is None:
      return ""
    return text.strip()

  if value == "if":
    return "elif"
  elif value == "raw":
    return value
  return clean(value) if value else ""


def collect(values):
  return [v for v in values if v]


def check(value):
  if value and value.strip():
    return True
  return False
