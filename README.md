# Sabora — سابورة اليوم

**Open-source daily whiteboard for your desktop.** One board per day: write by
hand or keyboard with red, blue and black markers, erase, undo, and jump
between days. Everything stays on your device — no account, no uploads, no
tracking.

![Sabora board with demo data](docs/images/sabora-demo.png)

*Screenshot with demo data.*

## Features

- A fresh board for every calendar day, with the date written on the board in
  Arabic numerals.
- Handwriting (pen), keyboard text, and an eraser that removes strokes and
  text.
- Three markers: red, blue, black.
- Undo (button or Ctrl+Z) and clear-board.
- Previous/next day, a date picker, and a "today" button.
- Boards are saved automatically on your device (`localStorage`); reopening
  the app restores every day exactly as you left it.
- Arabic RTL interface; works offline (the optional web font falls back to
  system fonts).

## Run it

**Windows:** download the release zip, unzip it, and double-click
`start.bat`. Sabora opens as a desktop app window through Microsoft Edge app
mode.

**Linux/macOS:** unzip and run `./start.sh`, or simply open `index.html` in
any modern browser.

**From source:** clone this repository and open `index.html` — there is no
build step and there are no dependencies.

## Development

```sh
npm test            # unit tests (Node's built-in test runner)
npm run package     # build dist/sabora-<version>.zip + SHA256SUMS.txt
```

Layout: `index.html` + `src/` (`config.js` holds every tunable value,
`strings.ar.js` holds every user-facing string, `utils.js` pure helpers,
`app.js` the board logic, `styles.css` design tokens and styling).

## Privacy

Your boards never leave your device. Sabora has no backend, no analytics and
no network calls except an optional Google Fonts stylesheet for the Arabic
handwriting font.

## License

Apache-2.0 — see [LICENSE](LICENSE).
