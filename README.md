# Sabora — سابورة اليوم

**Open-source daily whiteboard desktop app.** One board per day: write by
hand or keyboard with red, blue and black markers, erase, undo, and jump
between days. Everything stays on your device — no account, no uploads, no
tracking.

![Sabora board with demo data](docs/images/sabora-demo.png)

*Screenshot with demo data, in the half-screen starting window. The board fills the window with only a few pixels of margin around it.*

## Download

**Windows (single installer):**
https://github.com/aboudeif/sabora/releases/download/v0.2.3/Sabora_0.2.3_x64-setup.exe

Download that one file, run it, and Sabora installs like any desktop app —
no zip to unpack and no extra files. The same release also carries a
Windows MSI, macOS disk images (.dmg for Apple Silicon and Intel), and
Linux packages (.deb/.rpm/.AppImage), plus a `SHA256SUMS` file:
https://github.com/aboudeif/sabora/releases/latest

Binaries are unsigned, so Windows SmartScreen and macOS Gatekeeper will
warn on first launch (Windows: "More info" → "Run anyway"; macOS:
right-click → Open).

## Features

- A fresh board for every calendar day, with the date written on the board in
  Arabic numerals.
- Handwriting (pen), keyboard text, and an eraser that removes strokes and
  text.
- Three markers: red, blue, black.
- Undo (button or Ctrl+Z) and clear-board.
- Previous/next day, a date picker, and a "today" button.
- Boards are saved automatically on your device (`localStorage`, key
  `sabora-v1`); reopening the app restores every day exactly as you left it.
- Export/import all boards to a single `sabora-boards.json` file
  (**تصدير** / **استيراد** in the tray).
- Arabic RTL interface; works offline (the optional web font falls back to
  system fonts).
- The app window opens at half the screen, centred, never larger than the
  screen, and can be enlarged or maximised like any program window; it
  remembers the size and position you leave it at. The board fills the
  window with only a few pixels of margin around it (its internal
  1600×900 coordinate system is unchanged).

## Moving your old boards

The old browser version (the single HTML file / zip bundle) stored boards in
that browser's storage. The desktop app has its own storage, so old boards do
not appear automatically — but the storage key and format are unchanged
(`sabora-v1`), and moving them takes one file:

1. Download this repository's source (Code → Download ZIP) and open its
   `index.html` in the same browser you used for the old version. Your old
   boards appear as-is, because browser storage for local files is shared
   and the key is unchanged. Click **تصدير** (Export) and save
   `sabora-boards.json`.
2. Open the desktop app, click **استيراد** (Import), and pick that file.

Imported days replace the same day in the app; every other day is kept. If
step 1 does not show your boards, open the old version, press F12, and in
the Console run `copy(localStorage.getItem('sabora-v1'))`, paste the result
into a file named `sabora-boards.json`, and import that — the import also
accepts this raw stored value.

## Privacy

Your boards never leave your device. Sabora has no backend, no analytics and
no network calls except an optional Google Fonts stylesheet for the Arabic
handwriting font.

## Build from source

Prerequisites: [Rust](https://rustup.rs), Node.js 20+, and the
[Tauri system dependencies](https://tauri.app/start/prerequisites/) for
your OS (on Linux: WebKitGTK 4.1 and GTK 3 development libraries).

```sh
npm install
npm run tauri dev     # run the desktop app in development
npm run tauri build   # produce installers in src-tauri/target/release/bundle
npm test              # unit tests (Node's built-in test runner)
```

Layout: `index.html` + `src/` is the whiteboard itself (`config.js` holds
every tunable value, `strings.ar.js` holds every user-facing string,
`utils.js` pure helpers shared with the tests, `app.js` the board logic,
`styles.css` design tokens and styling); `src-tauri/` is the Tauri 2 desktop
shell (native save/open dialogs for board export/import, nothing else). The
frontend has no bundler and no dependencies — `npm run build` copies
`index.html` + `src/` into `dist/` for Tauri to embed. Opening `index.html`
in a browser still works for a quick look.

## License

Apache-2.0 — see [LICENSE](LICENSE).
