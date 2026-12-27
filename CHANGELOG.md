# Changelog

## 0.2.3 — 2026-12-27

- Reverted the post-0.2.2 layout edits and deleted that broken 0.2.3
  release (its assets were still named 0.2.2).
- The empty space around the board is now very small: page/frame/tray
  margins are a few pixels and the board fills the window area instead
  of leaving large empty bands. The window still opens at half the
  screen, centred and freely resizable, remembering its geometry.

## 0.2.2 — 2026-12-27

- Clarification: the half-screen change is about the app **window** only.
  The board keeps its original 1600×900 size and layout, and the frame,
  tray, markers and buttons are back to their original sizes — the
  small-window compression added in 0.2.1 is removed.
- The window still opens at half the screen's work area, centred, freely
  resizable/maximisable like any program window, and remembers the size
  and position you leave it at.

## 0.2.1 — 2026-12-27

- The window no longer opens larger than the screen. Sabora now opens
  like a sticky note: half the screen's work area in each dimension,
  centred, and freely resizable/maximisable from there.
- The size, position and maximised state you leave the window in are
  remembered and restored on the next launch, clamped inside the
  current screen (so a geometry remembered on a bigger or disconnected
  monitor can never reopen off-screen). Deleting `window-state.txt`
  from the app config directory resets to the half-screen default.
- Minimum window size lowered to 480×360 so the board stays usable at
  sticky-note sizes on smaller/high-DPI screens.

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
