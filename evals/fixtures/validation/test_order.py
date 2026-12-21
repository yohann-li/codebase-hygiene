import unittest
from order import decide


class OrderTest(unittest.TestCase):
  def test_checkout(self):
    for member in (True, False):
      self.assertEqual(decide(member, False, False), "denied")
      self.assertEqual(decide(member, False, True), "denied")
      self.assertEqual(decide(member, True, False), "sold out")
      self.assertEqual(decide(member, True, True), "ok")
