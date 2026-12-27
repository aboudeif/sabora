// Central configuration and defaults (Technical Requirements §6).
// Every tunable number, colour and environment-dependent value lives here.
window.SABORA_CONFIG = {
  storageKey: 'sabora-v1', // preserved from the original single-file app
  board: { width: 1600, height: 900 },
  historyLimit: 50,
  pen: { width: 6 },
  eraser: { width: 60, textPaddingX: 25, textPaddingY: 20 },
  text: { fontSizePx: 44, minWidthPx: 20, clickOffsetY: 33 },
  dateHeader: { fontSizePx: 58, topPx: 22 },
  // Board fit: page/frame margins are read from the CSS design tokens
  // (so small-window token overrides apply); this is the extra slack.
  fit: { slackPx: 8 },
  defaultColor: '#1c1c1c',
  defaultMode: 'pen',
  // Marker data is separate from code; names come from the locale file.
  markers: [
    { id: 'red', color: '#d11f2a' },
    { id: 'blue', color: '#1552c4' },
    { id: 'black', color: '#1c1c1c' },
  ],
  // Board export/import file (moves boards between the old browser
  // version and the desktop app; see README "Moving your old boards").
  transfer: {
    appId: 'sabora',
    formatVersion: 1,
    fileName: 'sabora-boards.json',
    accept: 'application/json,.json',
    extensions: ['json'],
    mimeType: 'application/json',
    statusMessageMs: 4000,
  },
  fontStylesheet:
    'https://fonts.googleapis.com/css2?family=Playpen+Sans+Arabic:wght@400;700&display=swap',
};
