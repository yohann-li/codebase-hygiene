package checkout

func submit(provider func() error) error {
  return charge(provider)
}
