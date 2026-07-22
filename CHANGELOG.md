# Changelog

## 0.1.1

- Enums are used everywhere the SDK builds a request or compares a result, instead of the bare
  strings that were still in a few defaults. The README examples follow suit.

## 0.1.0

First release.

- `PayriffClient`, covering create order, pre-authorisation, capture, refund, order lookup,
  auto pay, card save, wallet transfer, and invoice create and lookup.
- Enums for every value the docs define, plus the numeric lookups that go with currencies and
  payment statuses.
- `paymentStatus` and `settled`, so you can tell a settled payment apart from a call that was
  merely accepted.
- `request` as an escape hatch for endpoints that aren't typed yet.
- ESM and CJS builds, types included, no runtime dependencies.
- Sandbox tests that run when a secret key is available and skip when it isn't.
