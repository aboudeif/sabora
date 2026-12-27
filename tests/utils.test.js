const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { isoDate, toArabicDigits, shiftDay } = require('../src/utils.js');

test('isoDate uses the local calendar date', () => {
  assert.equal(isoDate(new Date(2026, 11, 27)), '2026-12-27');
  assert.equal(isoDate(new Date(2027, 0, 5)), '2027-01-05');
});

test('toArabicDigits converts every digit', () => {
  assert.equal(toArabicDigits(27), '٢٧');
  assert.equal(toArabicDigits('2026'), '٢٠٢٦');
});

test('shiftDay crosses month and year boundaries', () => {
  assert.equal(shiftDay('2026-12-27', 1), '2026-12-28');
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDay('2027-01-01', -1), '2026-12-31');
  assert.equal(shiftDay('2028-02-28', 1), '2028-02-29'); // leap year
});

function loadWindowScript(rel) {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'), sandbox);
  return sandbox.window;
}

test('config keeps the original storage key and sane defaults', () => {
  const { SABORA_CONFIG: cfg } = loadWindowScript('src/config.js');
  assert.equal(cfg.storageKey, 'sabora-v1'); // existing boards must survive
  assert.ok(cfg.board.width > 0 && cfg.board.height > 0);
  assert.ok(cfg.markers.some((m) => m.color === cfg.defaultColor));
});

test('every marker and mode has an Arabic label', () => {
  const { SABORA_CONFIG: cfg } = loadWindowScript('src/config.js');
  const { SABORA_STRINGS: strings } = loadWindowScript('src/strings.ar.js');
  for (const marker of cfg.markers) assert.ok(strings.markers[marker.id], marker.id);
  for (const mode of ['pen', 'type', 'erase']) assert.ok(strings.modes[mode], mode);
});

// --- Export / import (old browser boards -> desktop app) ---

const {
  normalizeBoards, serializeBoards, parseBoardsImport, mergeBoards,
} = require('../src/utils.js');

const META = { appId: 'sabora', formatVersion: 1, storageKey: 'sabora-v1' };
const SAMPLE = {
  '2026-12-27': {
    s: [{ c: '#d11f2a', p: [[10, 20], [30, 40]] }, { c: null, p: [[5, 5]] }],
    t: [{ x: 100, y: 50, c: '#1552c4', v: 'اجتماع الساعة ٢' }],
  },
  '2026-12-28': { s: [], t: [] },
};

test('export/import round-trips every board exactly', () => {
  const text = serializeBoards(SAMPLE, META, '2026-12-27T00:00:00.000Z');
  assert.deepEqual(parseBoardsImport(text, META), SAMPLE);
});

test('import accepts the raw sabora-v1 localStorage value', () => {
  // What the old browser version stored under the sabora-v1 key, copied as-is.
  assert.deepEqual(parseBoardsImport(JSON.stringify(SAMPLE), META), SAMPLE);
});

test('import rejects files that are not Sabora boards', () => {
  assert.throws(() => parseBoardsImport('not json', META));
  assert.throws(() => parseBoardsImport('{"app":"other","format":1,"boards":{}}', META));
  assert.throws(() => parseBoardsImport('{"app":"sabora","format":99,"boards":{}}', META));
  assert.throws(() => parseBoardsImport('{"27/12/2026":{"s":[],"t":[]}}', META));
  assert.throws(() => parseBoardsImport('{"2026-12-27":{"s":[{"c":1,"p":[]}],"t":[]}}', META));
  assert.throws(() => parseBoardsImport('{"2026-12-27":{"s":[],"t":[{"x":"1","y":2,"c":"#000","v":"x"}]}}', META));
  assert.throws(() => parseBoardsImport('[1,2,3]', META));
});

test('normalizeBoards strips unknown fields', () => {
  const dirty = { '2026-12-27': { s: [{ c: '#000', p: [[1, 2]], extra: true }], t: [], junk: 1 } };
  assert.deepEqual(normalizeBoards(dirty), { '2026-12-27': { s: [{ c: '#000', p: [[1, 2]] }], t: [] } });
});

test('mergeBoards replaces imported days and keeps the rest', () => {
  const existing = { '2026-12-26': { s: [], t: [] }, '2026-12-27': { s: [], t: [] } };
  const merged = mergeBoards(existing, SAMPLE);
  assert.deepEqual(Object.keys(merged).sort(), ['2026-12-26', '2026-12-27', '2026-12-28']);
  assert.deepEqual(merged['2026-12-27'], SAMPLE['2026-12-27']);
  assert.deepEqual(existing['2026-12-27'], { s: [], t: [] }); // input untouched
});
