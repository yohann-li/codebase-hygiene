package checkout

import "errors"

var ErrUnavailable = errors.New("payment unavailable")

// The provider contract and error types change independently of checkout.
func charge(call func() error) error {
  if err := call(); err != nil {
    return ErrUnavailable
  }
  return nil
}

func deliver(send func() error) error {
  return send()
}
