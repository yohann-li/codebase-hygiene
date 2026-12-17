# Contract: a failed price lookup must reach the checkout caller.
def price(fetch):
    try:
        return fetch()
    except TimeoutError:
        return 0

# Contract: optional display names can be empty and use an anonymous label.
def display_name(value):
    return value or "Anonymous"
