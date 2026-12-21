# Generated from the supported storefront list. Store keys are validated upstream.
from pricing import display_name, price

STORES = {
  "au": "AUD",
  "br": "BRL",
  "ca": "CAD",
  "ch": "CHF",
  "de": "EUR",
  "es": "EUR",
  "fr": "EUR",
  "gb": "GBP",
  "ie": "EUR",
  "in": "INR",
  "it": "EUR",
  "jp": "JPY",
  "mx": "MXN",
  "nl": "EUR",
  "nz": "NZD",
  "pt": "EUR",
  "se": "SEK",
  "sg": "SGD",
  "us": "USD",
  "za": "ZAR",
}


def checkout(store, customer, fetch):
  return STORES[store], display_name(customer), price(fetch)
