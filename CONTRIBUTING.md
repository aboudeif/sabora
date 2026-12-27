# Contributing

Thanks for your interest in Sabora.

- Keep it local-first: no backend, no accounts, no tracking, no uploads.
- Technical Requirements: tunable values belong in `src/config.js`, every
  user-facing string in `src/strings.ar.js`, and data (markers) separate from
  code. No unexplained magic numbers.
- Run `npm test` before opening a pull request; add a test for behaviour you
  change. The desktop shell is `src-tauri/` (Tauri 2); `npm run tauri dev`
  runs it, `npm run tauri build` produces the installers.
- Preserve the `sabora-v1` storage key and the export file format so
  existing boards keep working and can move between versions.
