package checkout

func submit(provider func() error) error {
  return charge(provider)
}

func notify(send func() error) error {
  return deliver(send)
}
