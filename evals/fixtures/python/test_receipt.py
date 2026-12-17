import unittest
from receipt import label


class ReceiptTest(unittest.TestCase):
    def test_states(self):
        self.assertEqual(label(True), "paid")
        self.assertEqual(label(False), "pending")
