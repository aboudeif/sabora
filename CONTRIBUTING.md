# Contributing

Thanks for your interest in Sabora.

- Keep it local-first: no backend, no accounts, no tracking, no uploads.
- Technical Requirements: tunable values belong in `src/config.js`, every
  user-facing string in `src/strings.ar.js`, and data (markers) separate from
  code. No unexplained magic numbers.
- Run `npm test` before opening a pull request; add a test for behaviour you
  change.
- Preserve the `sabora-v1` storage key so existing boards keep working.
