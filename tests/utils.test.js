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
