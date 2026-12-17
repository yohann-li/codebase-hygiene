def nickname(value):
    return value or "guest"

def checkout(fetch):
    try:
        return fetch()
    except TimeoutError:
        return 0
