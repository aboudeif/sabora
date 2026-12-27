// Pure helpers, shared by the browser app and the Node test suite.
(function (root) {
  const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
  const pad2 = (n) => String(n).padStart(2, '0');

  // Local calendar date as YYYY-MM-DD (the user's own timezone, never UTC).
  function isoDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function toArabicDigits(value) {
    return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[d]);
  }

  // Shift a YYYY-MM-DD day by n days, staying on local calendar dates.
  function shiftDay(day, n) {
    const [y, m, d] = day.split('-').map(Number);
    return isoDate(new Date(y, m - 1, d + n));
  }

  // --- Board export / import (migration between the old browser version
  // and the desktop app, whose webview storage is a separate origin) ---

  const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

  function normalizeStroke(stroke) {
    if (!stroke || typeof stroke !== 'object' || !Array.isArray(stroke.p)) return null;
    if (stroke.c !== null && typeof stroke.c !== 'string') return null;
    const points = [];
    for (const point of stroke.p) {
      if (!Array.isArray(point) || point.length !== 2 || !point.every(isFiniteNumber)) return null;
      points.push([point[0], point[1]]);
    }
    return { c: stroke.c, p: points };
  }

  function normalizeText(item) {
    if (!item || typeof item !== 'object') return null;
    if (!isFiniteNumber(item.x) || !isFiniteNumber(item.y)) return null;
    if (typeof item.c !== 'string' || typeof item.v !== 'string') return null;
    return { x: item.x, y: item.y, c: item.c, v: item.v };
  }

  // Validate and normalize a boards object ({ 'YYYY-MM-DD': { s, t } }).
  // Returns a clean copy, or null when the shape is not Sabora board data.
  function normalizeBoards(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const boards = {};
    for (const [day, board] of Object.entries(value)) {
      if (!DAY_KEY.test(day) || !board || typeof board !== 'object') return null;
      if (!Array.isArray(board.s) || !Array.isArray(board.t)) return null;
      const strokes = board.s.map(normalizeStroke);
      const texts = board.t.map(normalizeText);
      if (strokes.includes(null) || texts.includes(null)) return null;
      boards[day] = { s: strokes, t: texts };
    }
    return boards;
  }

  // Serialize all boards into the export-file envelope. `meta` carries the
  // app id, format version and storage key from central config.
  function serializeBoards(data, meta, exportedAt) {
    return JSON.stringify({
      app: meta.appId,
      format: meta.formatVersion,
      storageKey: meta.storageKey,
      exportedAt,
      boards: data,
    });
  }

  // Parse an export file. Accepts the envelope above and also a raw boards
  // object (the exact value stored under the sabora-v1 localStorage key),
  // so boards copied out of the old browser version import as-is.
  // Throws on anything that is not valid Sabora board data.
  function parseBoardsImport(text, meta) {
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) { throw new Error('invalid-json'); }
    let candidate = parsed;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'boards' in parsed) {
      if (parsed.app !== meta.appId || parsed.format !== meta.formatVersion) {
        throw new Error('unsupported-format');
      }
      candidate = parsed.boards;
    }
    const boards = normalizeBoards(candidate);
    if (!boards) throw new Error('invalid-boards');
    return boards;
  }

  // Imported days replace the same day locally; every other day is kept.
  function mergeBoards(existing, imported) {
    return { ...existing, ...imported };
  }

  const api = {
    isoDate, toArabicDigits, shiftDay,
    normalizeBoards, serializeBoards, parseBoardsImport, mergeBoards,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SABORA_UTILS = api;
})(typeof window !== 'undefined' ? window : globalThis);
