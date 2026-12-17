def earlier():
    def nested():
        try:
            load()
        except Exception:
            pass
    try:
        sync()
    except Exception:
        pass

try:
    start()
except Exception:
    pass
