# Changelog

## 0.2.0 — 2026-12-27

- Real desktop app: Sabora is now a Tauri 2 application with a single
  installer per platform (Windows x64 setup `.exe` and MSI, macOS `.dmg`
  for Apple Silicon and Intel, Linux `.deb`/`.rpm`/`.AppImage`), built by CI
  on a `v*` tag with a `SHA256SUMS` file. The multi-file zip bundle
  (`start.bat`/`start.sh`) is gone.
- All whiteboard functionality preserved: daily boards, pen, keyboard text,
  eraser, three markers, undo, clear, previous/next day, date picker, today.
- Boards still persist under the original `sabora-v1` storage key, now in
  the desktop app's own webview storage. New export/import
  (**تصدير** / **استيراد**) moves boards from the old
  browser version via one `sabora-boards.json` file (native save/open
  dialogs; imported days replace the same day, other days are kept).
- App icon, unsigned binaries (SmartScreen/Gatekeeper warn on first launch).

## 0.1.0 — 2026-12-27

- First open-source release (OSP-2026-008).
- Daily Arabic whiteboard: pen, keyboard text, eraser, three markers, undo,
  clear, previous/next day, date picker, today.
- Boards persist per day on the device; the original `sabora-v1` storage key
  is preserved, so existing boards carry over.
- Desktop bundle (`start.bat` for Windows via Edge app mode, `start.sh` for
  Linux/macOS), CI with unit tests and a secret scan, tag-driven releases.
