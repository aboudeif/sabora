// Sabora — a daily Arabic whiteboard. Local-first: boards are stored per
// calendar day in localStorage; nothing leaves the device.
(function () {
  const cfg = window.SABORA_CONFIG;
  const strings = window.SABORA_STRINGS;
  const { isoDate, toArabicDigits, shiftDay, serializeBoards, parseBoardsImport, mergeBoards } =
    window.SABORA_UTILS;
  const $ = (s) => document.querySelector(s);
  const all = (s) => document.querySelectorAll(s);

  // Optional web font; the app works offline with system fallbacks.
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = cfg.fontStylesheet;
  document.head.append(font);

  document.title = strings.title;
  $('#undo').textContent = strings.undo;
  $('#clear').textContent = strings.clear;
  $('#prev').textContent = strings.previousDay;
  $('#next').textContent = strings.nextDay;
  $('#today').textContent = strings.today;
  $('#pick').setAttribute('aria-label', strings.pickDay);
  $('#export').textContent = strings.exportBoards;
  $('#import').textContent = strings.importBoards;
  all('[data-mode]').forEach((b) => { b.textContent = strings.modes[b.dataset.mode]; });

  const stage = $('#stage');
  const cv = $('canvas');
  cv.width = cfg.board.width;
  cv.height = cfg.board.height;
  const ctx = cv.getContext('2d');
  const texts = $('#texts');

  let data = {};
  try { data = JSON.parse(localStorage.getItem(cfg.storageKey)) || {}; } catch (e) { data = {}; }
  let day = isoDate(new Date());
  let mode = cfg.defaultMode;
  let color = cfg.defaultColor;
  let history = [];
  let stroke = null;
  let scale = 1;
  let erasing = false;

  const board = () => data[day] || (data[day] = { s: [], t: [] });

  let statusTimer = null;
  function showStatus(text, ok) {
    const msg = $('#msg');
    msg.textContent = text;
    msg.classList.toggle('ok', Boolean(ok));
    msg.style.display = 'block';
    clearTimeout(statusTimer);
    if (ok) {
      statusTimer = setTimeout(() => { msg.style.display = 'none'; }, cfg.transfer.statusMessageMs);
    }
  }
  function save() {
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify(data));
      $('#msg').style.display = 'none';
      return true;
    } catch (e) {
      showStatus(strings.saveError, false);
      return false;
    }
  }
  const snap = () => JSON.stringify(board());
  function push(s = snap()) {
    history.push(s);
    if (history.length > cfg.historyLimit) history.shift();
  }

  function segment(s, a, b) {
    ctx.globalCompositeOperation = s.c ? 'source-over' : 'destination-out';
    ctx.strokeStyle = s.c || '#000';
    ctx.lineWidth = s.c ? cfg.pen.width : cfg.eraser.width;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  }
  function render() {
    ctx.clearRect(0, 0, cfg.board.width, cfg.board.height);
    for (const s of board().s) s.p.forEach((p, i) => segment(s, s.p[i - 1] || p, p));
    texts.innerHTML = '';
    board().t.forEach(addText);
    const [, m, d] = day.split('-').map(Number);
    $('#date').textContent = `${toArabicDigits(d)} / ${toArabicDigits(m)}`;
    $('#pick').value = day;
  }
  function addText(item) {
    const el = document.createElement('div');
    el.className = 't';
    el.dir = 'auto';
    el.contentEditable = 'plaintext-only';
    el.textContent = item.v;
    el.style.cssText = `right:${cfg.board.width - item.x}px;top:${item.y}px;color:${item.c}`;
    let before;
    el.onfocus = () => { before = snap(); };
    el.oninput = () => { if (before) { push(before); before = null; } item.v = el.innerText; save(); };
    el.onblur = () => {
      if (!item.v.trim()) { board().t = board().t.filter((t) => t !== item); el.remove(); save(); }
    };
    el.onkeydown = (e) => { if (e.key === 'Escape') el.blur(); };
    el.item = item;
    texts.append(el);
    return el;
  }
  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) / scale), Math.round((e.clientY - r.top) / scale)];
  };
  function eraseText([x, y]) {
    for (const el of [...texts.children]) {
      const l = el.offsetLeft;
      const t = el.offsetTop;
      const padX = cfg.eraser.textPaddingX;
      const padY = cfg.eraser.textPaddingY;
      if (x > l - padX && x < l + el.offsetWidth + padX && y > t - padY && y < t + el.offsetHeight + padY) {
        board().t = board().t.filter((i) => i !== el.item);
        el.remove();
      }
    }
  }
  cv.onpointerdown = (e) => {
    if (e.button) return;
    e.preventDefault();
    const p = pos(e);
    if (mode === 'type') {
      document.activeElement.blur();
      const item = { x: p[0], y: p[1] - cfg.text.clickOffsetY, c: color, v: '' };
      board().t.push(item);
      addText(item).focus();
      return;
    }
    push();
    cv.setPointerCapture(e.pointerId);
    erasing = mode === 'erase';
    stroke = { c: erasing ? null : color, p: [p] };
    board().s.push(stroke);
    segment(stroke, p, p);
    if (erasing) eraseText(p);
  };
  cv.onpointermove = (e) => {
    if (!stroke) return;
    const p = pos(e);
    segment(stroke, stroke.p.at(-1), p);
    stroke.p.push(p);
    if (erasing) eraseText(p);
  };
  cv.onpointerup = cv.onpointercancel = () => { if (stroke) { stroke = null; save(); } };

  function setMode(m) {
    mode = m;
    stage.classList.toggle('type', m === 'type');
    cv.style.cursor = m === 'type' ? 'text' : m === 'erase' ? 'cell' : 'crosshair';
    all('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  }
  all('[data-mode]').forEach((b) => { b.onclick = () => setMode(b.dataset.mode); });

  // Markers are built from config data + locale names.
  const markersHost = $('#markers');
  for (const marker of cfg.markers) {
    const b = document.createElement('button');
    b.className = 'marker' + (marker.color === cfg.defaultColor ? ' on' : '');
    b.dataset.color = marker.color;
    b.style.setProperty('--c', marker.color);
    b.title = strings.markers[marker.id];
    b.setAttribute('aria-label', strings.markers[marker.id]);
    b.onclick = () => {
      color = marker.color;
      all('.marker').forEach((x) => x.classList.toggle('on', x === b));
      if (mode === 'erase') setMode('pen');
    };
    markersHost.append(b);
  }

  function undo() {
    if (!history.length) return;
    data[day] = JSON.parse(history.pop());
    render();
    save();
  }
  $('#undo').onclick = undo;
  $('#clear').onclick = () => { push(); data[day] = { s: [], t: [] }; render(); save(); };
  function go(d) { if (!d) return; document.activeElement.blur(); day = d; history = []; render(); }
  $('#prev').onclick = () => go(shiftDay(day, -1));
  $('#next').onclick = () => go(shiftDay(day, 1));
  $('#today').onclick = () => go(isoDate(new Date()));
  $('#pick').onchange = (e) => go(e.target.value);
  // --- Export / import: move boards between the old browser version and
  // this desktop app (separate storage origins, same sabora-v1 key). ---
  const transferMeta = {
    appId: cfg.transfer.appId,
    formatVersion: cfg.transfer.formatVersion,
    storageKey: cfg.storageKey,
  };
  const tauri = window.__TAURI__; // present only inside the desktop app
  const fileFilters = [{ name: strings.transferFilterName, extensions: cfg.transfer.extensions }];

  async function exportBoards() {
    const contents = serializeBoards(data, transferMeta, new Date().toISOString());
    try {
      if (tauri) {
        const path = await tauri.dialog.save({
          defaultPath: cfg.transfer.fileName, filters: fileFilters,
        });
        if (!path) return; // user cancelled
        await tauri.core.invoke('export_boards', { path, contents });
      } else {
        const url = URL.createObjectURL(new Blob([contents], { type: cfg.transfer.mimeType }));
        const link = document.createElement('a');
        link.href = url;
        link.download = cfg.transfer.fileName;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      showStatus(strings.exportError, false);
    }
  }

  function applyImport(text) {
    try {
      data = mergeBoards(data, parseBoardsImport(text, transferMeta));
    } catch (e) {
      showStatus(strings.importError, false);
      return;
    }
    history = [];
    render();
    if (save()) showStatus(strings.importDone, true);
  }

  async function importBoards() {
    try {
      if (tauri) {
        const path = await tauri.dialog.open({ multiple: false, filters: fileFilters });
        if (!path) return; // user cancelled
        applyImport(await tauri.core.invoke('import_boards', { path }));
      } else {
        $('#import-file').click();
      }
    } catch (e) {
      showStatus(strings.importError, false);
    }
  }
  $('#export').onclick = exportBoards;
  $('#import').onclick = importBoards;
  const importFile = $('#import-file');
  importFile.accept = cfg.transfer.accept;
  importFile.onchange = async () => {
    const file = importFile.files[0];
    importFile.value = '';
    if (file) applyImport(await file.text());
  };

  addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.code === 'KeyZ' && !e.target.isContentEditable) { e.preventDefault(); undo(); }
  });
  const cssPx = (name) =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
  function fit() {
    const pagePadding = cssPx('--page-padding');
    const framePadding = cssPx('--frame-padding');
    const horizontalMargin = 2 * (pagePadding + framePadding);
    const verticalMargin =
      $('#tray').offsetHeight + 2 * pagePadding + cssPx('--page-gap') +
      2 * framePadding + cfg.fit.slackPx;
    scale = Math.min(
      (innerWidth - horizontalMargin) / cfg.board.width,
      (innerHeight - verticalMargin) / cfg.board.height,
    );
    stage.style.transform = `scale(${scale})`;
    $('#wrap').style.width = `${cfg.board.width * scale}px`;
    $('#wrap').style.height = `${cfg.board.height * scale}px`;
  }
  addEventListener('resize', fit);
  setMode(cfg.defaultMode);
  render();
  fit();
})();
