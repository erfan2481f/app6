/* اوربیگامی — musicbox.js : صفحه‌ی «جعبه‌ی موزیکالِ کیهانی» (جرم‌ها روی حلقه‌ها می‌چرخند و از پلی‌هد که بگذرند نت می‌نوازند) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, C = ORB.content, M = ORB.mbox, h = ui.h;
  const S = () => ORB.store.state;
  const TAU = Math.PI * 2, LOOK = 0.12;
  let st = null;

  I.add({
    'mb.title': ['جعبه‌ی موزیکال', 'Music Box'], 'mb.count': ['{a}/{b} جرم', '{a}/{b} bodies'], 'mb.play': ['اجرا', 'Play'], 'mb.pause': ['مکث', 'Pause'], 'mb.mode': ['حالت', 'Mode'],
    'mb.loop': ['چرخه', 'Loop'], 'mb.cosmos': ['کیهانی', 'Cosmos'], 'mb.loopD': ['الگوی تکرارشونده؛ تندیِ هر جرم مضربی از میزان است.', 'A repeating pattern; every speed is a multiple of the bar.'], 'mb.cosmosD': ['تندی‌ها قانونِ کپلر را دنبال می‌کنند؛ الگو هیچ‌وقت دقیقاً تکرار نمی‌شود.', 'Speeds follow Kepler’s law; the pattern never repeats exactly.'],
    'mb.pre': ['قطعه‌ها', 'Pieces'], 'mb.rand': ['تصادفی', 'Random'], 'mb.clear': ['پاک', 'Clear'], 'mb.rec': ['ضبط', 'Record'], 'mb.stop': ['پایان ضبط', 'Stop'], 'mb.bpm': ['تمپو {n}', 'Tempo {n}'], 'mb.scale': ['مقیاس', 'Scale'],
    'mb.coach': ['روی یکی از حلقه‌ها بزن تا سیاره بسازی؛ هر بار که از خطِ بالا بگذرد نت می‌نوازد. حلقه‌ی بیرونی بم است، درونی زیر.', 'Tap a ring to add a planet; it plays a note each time it crosses the top line. Outer = low, inner = high.'],
    'mb.coach2': ['سیاره را بکش تا جا یا نتش عوض شود. روی ستاره‌ی میانی ۵ بار بزن… رازی دارد.', 'Drag a planet to move it. Tap the centre star five times… it has a secret.'],
    'mb.full': ['ظرفیت پر است! در کارگاه «جعبه‌ی بزرگ‌تر» را بخر یا جرمی بردار.', 'Full! Buy “Bigger Music Box” in the Workshop or remove a body.'], 'mb.cleared': ['پاک شد', 'Cleared'],
    'mb.note': ['نتِ {n} · حلقه {r}', 'Note {n} · ring {r}'], 'mb.speed': ['تندی', 'Speed'], 'mb.del': ['حذف', 'Remove'], 'mb.close': ['بستن', 'Close'],
    'mb.p.n': ['{n} جرم', '{n} bodies'], 'mb.p.more': ['{n} جرم دیگر با ارتقای جعبه', '{n} more with a bigger box'], 'mb.p.cut': ['فقط {a} از {b} جرم جا شد؛ در کارگاه جعبه را بزرگ‌تر کن.', 'Only {a} of {b} bodies fit — upgrade the box in the Workshop.'], 'mb.p.ok': ['«{n}» نواخته می‌شود', '“{n}” is playing'],
    'mb.rec.on': ['در حال ضبط… {t}', 'Recording… {t}'], 'mb.rec.short': ['ضبط خیلی کوتاه بود', 'The recording was too short'], 'mb.rec.fail': ['ضبط در این دستگاه ممکن نیست', 'Recording is not possible on this device'],
    'mb.rec.title': ['قطعه‌ی تو آماده است', 'Your piece is ready'], 'mb.rec.share': ['ذخیره / اشتراک', 'Save / Share'], 'mb.rec.hint': ['صدا را گوش بده؛ دوستش داشتی بفرست.', 'Listen, and send it if you like it.'],
    'mb.egg': ['«ستاره‌ی کوچک» 🌟', '“Twinkle, Twinkle” 🌟'], 'mb.empty': ['جعبه خالی است؛ یک قطعه بردار یا روی حلقه‌ها بزن.', 'The box is empty — pick a piece or tap the rings.']
  });

  const perk = k => (ORB.workshop ? ORB.workshop.perk(k) : 0);
  const sc = () => M.scale(st.box.scale);
  const nowT = () => (A.ctx ? A.ctx.currentTime : performance.now() / 1000);
  const inst = (f, t, vel, kind) => A.note(f, t, vel, kind, A.bus && A.bus('music'));
  const q = sel => (st ? st.el.querySelector(sel) : null);
  const ringHue = k => Math.round(24 + k * 36);

  function build() {
    const el = h('div', { id: 'sc-musicbox', class: 'mbscreen' });
    const top = ui.topbar('🎶 ' + I.t('mb.title'), { right: h('div', { class: 'row gap6' }, h('span', { class: 'chip hidden', id: 'mb-recchip' }), h('span', { class: 'chip', id: 'mb-count' }, '0/4')) });
    const stage = h('div', { class: 'mbstage', id: 'mb-stage' }, h('canvas', { id: 'mb-cv' }), h('div', { class: 'sbcoach hidden', id: 'mb-coach' }), h('div', { class: 'mbsel hidden', id: 'mb-sel' }));
    const scales = h('div', { class: 'mbscales', id: 'mb-scales' }, M.SCALES.map(s => h('button', { class: 'mbsc', id: 'mb-sc-' + s.id, on: { click: () => setScale(s.id) } }, I.L([s.fa, s.en]))));
    const tempo = h('div', { class: 'mbtempo' }, h('span', { class: 'lbl', id: 'mb-bpmlbl' }), h('input', { type: 'range', class: 'slider', id: 'mb-bpm', min: M.BPM_MIN, max: M.BPM_MAX, step: 1, value: 84, 'aria-label': I.t('mb.bpm', { n: '' }) }));
    const bt = (id, ic, label, cls, fn) => h('button', { class: 'round-btn ' + (cls || ''), id, 'aria-label': label, on: { click: fn } }, h('span', {}, ic), h('i', { class: 'cap' }, label));
    const acts = h('div', { class: 'mbact' }, bt('mb-play', '⏸', I.t('mb.pause'), 'big', togglePlay), bt('mb-mode', '🔁', I.t('mb.loop'), '', toggleMode), bt('mb-pre', '🎼', I.t('mb.pre'), '', openPieces), bt('mb-rand', '🎲', I.t('mb.rand'), '', randomize), bt('mb-clear', '🧹', I.t('mb.clear'), '', clearAll), bt('mb-rec', '🔴', I.t('mb.rec'), 'rec', toggleRec));
    el.append(top, stage, h('div', { class: 'mbdock' }, scales, tempo, acts));
    return el;
  }

  function enter(el) {
    const cv = el.querySelector('#mb-cv'), B = S().box || (S().box = { scale: 'penta', bpm: 84, mode: 'loop', bodies: null });
    const box = M.create({ cap: perk('box') || 4, bpm: B.bpm, scale: B.scale, mode: B.mode });
    if (!Array.isArray(B.bodies)) { const p = M.preset('lullaby'); box.scale = p.scale; box.setBpm(p.bpm); box.mode = p.mode; box.load(p.bodies); } else box.load(B.bodies);
    st = { el, cv, cx: cv.getContext('2d'), box, running: true, sel: null, grab: null, raf: 0, W: 300, H: 300, dpr: 1, fx: [], pend: [], headPulse: 0, noteAcc: 0, secAcc: 0, secT: 0, eggN: 0, eggT: 0, stars: [], recT: 0, hover: -1, last: nowT(), closed: false, uiT: 0, flash: {} };
    const r = ORB.rng.make('mbstars'); for (let i = 0; i < 70; i++) st.stars.push([r.next(), r.next(), 0.4 + r.next() * 1.2, 0.2 + r.next() * 0.7]);
    box.time = nowT() + LOOK; resize(); refreshAll(); bindCanvas(cv);
    ORB.perf.reset(); st.offPerf = ORB.perf.onChange(resize);
    if (G.ResizeObserver) { st.ro = new G.ResizeObserver(resize); st.ro.observe(cv); } else G.addEventListener('resize', resize);
    const sl = q('#mb-bpm'); sl.addEventListener('input', () => { box.setBpm(+sl.value); refreshTempo(); saveSoon(); }); sl.addEventListener('change', () => A.sfx('tick'));
    ui.on('hidden', saveNow);
    if (A.ready) { A.resume(); A.musicMode('box'); A.setTempo(66); }
    st.raf = requestAnimationFrame(frame);
    const tips = S().tips; if (!tips.mbCoach && box.bodies.length) { setTimeout(() => { if (st && !S().tips.mbCoach) coach(I.t('mb.coach'), 8000); }, 700); } else if (!box.bodies.length) coach(I.t('mb.empty'), 6000);
  }
  function leave() {
    if (!st) return; st.closed = true; cancelAnimationFrame(st.raf); if (st.offPerf) st.offPerf(); if (A.rec && A.rec.active()) { A.rec.stop(); } saveNow(); flushStats(true); if (st.ro) st.ro.disconnect(); else G.removeEventListener('resize', resize);
    if (A.ready) { A.musicMode('menu'); A.setTempo(84); } st = null;
  }
  function resize() { if (!st) return; const r = st.cv.getBoundingClientRect(); st.W = Math.max(80, r.width); st.H = Math.max(80, r.height); st.dpr = ORB.perf ? ORB.perf.dpr(G.devicePixelRatio) : Math.min(2, G.devicePixelRatio || 1); const w = Math.round(st.W * st.dpr), hh = Math.round(st.H * st.dpr); if (st.cv.width !== w || st.cv.height !== hh) { st.cv.width = w; st.cv.height = hh; } }
  let saveT = 0; function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveNow, 1200); }
  function saveNow() { if (!st) return; const B = S().box || (S().box = {}); B.scale = st.box.scale; B.bpm = st.box.bpm; B.mode = st.box.mode; B.bodies = st.box.save(); ORB.store.touch(); }
  function flushStats(force) { if (!st) return; if (st.noteAcc > 0 && (force || st.noteAcc >= 8)) { ORB.store.stat('notes', st.noteAcc); st.noteAcc = 0; } if (st.secAcc >= 1 && (force || st.secAcc >= 5)) { ORB.store.stat('musicSec', Math.floor(st.secAcc)); st.secAcc -= Math.floor(st.secAcc); } }

  /* ---------- رابط ---------- */
  function refreshAll() { refreshScale(); refreshTempo(); refreshCount(); refreshPlay(); refreshMode(); refreshSel(); }
  function refreshScale() { M.SCALES.forEach(s => { const b = q('#mb-sc-' + s.id); if (b) b.classList.toggle('on', st.box.scale === s.id); }); }
  function refreshTempo() { const sl = q('#mb-bpm'); if (sl) { sl.value = st.box.bpm; q('#mb-bpmlbl').textContent = '🥁 ' + I.t('mb.bpm', { n: I.n(st.box.bpm) }); } }
  function refreshCount() { const c = q('#mb-count'); if (c) { c.textContent = I.t('mb.count', { a: I.n(st.box.bodies.length), b: I.n(st.box.cap) }); c.classList.toggle('full', st.box.bodies.length >= st.box.cap); } }
  function setBtn(id, ic, label) { const b = q(id); if (!b) return; b.firstChild.textContent = ic; b.lastChild.textContent = label; b.setAttribute('aria-label', label); }
  function refreshPlay() { setBtn('#mb-play', st.running ? '⏸' : '▶', I.t(st.running ? 'mb.pause' : 'mb.play')); q('#mb-play').classList.toggle('pulse', !st.running); }
  function refreshMode() { setBtn('#mb-mode', st.box.mode === 'loop' ? '🔁' : '🌌', I.t(st.box.mode === 'loop' ? 'mb.loop' : 'mb.cosmos')); q('#mb-mode').classList.toggle('on', st.box.mode === 'cosmos'); }
  function coach(text, ms) { const c = q('#mb-coach'); if (!c) return; c.textContent = text; c.classList.remove('hidden'); clearTimeout(st.coachT); st.coachT = setTimeout(() => { const cc = q('#mb-coach'); if (cc) cc.classList.add('hidden'); }, ms || 5000); }
  function togglePlay() { st.running = !st.running; A.sfx('ui_toggle', { on: st.running }); U.vib('tap'); if (st.running) st.box.time = nowT() + LOOK; refreshPlay(); }
  function toggleMode() {
    const b = st.box; const cur = nowT(); const snap = b.bodies.map(x => ({ id: x.id, a: b.angle(x, cur) / TAU }));
    b.mode = b.mode === 'loop' ? 'cosmos' : 'loop'; snap.forEach(s => { const x = b.get(s.id); if (x) b.place(x.id, x.ring, s.a, cur); });
    A.sfx('swoosh'); U.vib('tick'); refreshMode(); refreshSel(); ui.toast(I.t(b.mode === 'loop' ? 'mb.loopD' : 'mb.cosmosD'), { icon: b.mode === 'loop' ? '🔁' : '🌌', ms: 3200 }); saveSoon();
  }
  function setScale(id) {
    if (st.box.scale === id) { A.sfx('ui_tap'); return; } st.box.scale = id; A.sfx('ui_tap'); U.vib('tick'); refreshScale(); const t0 = nowT() + 0.03; const n = Math.min(M.RINGS, 8);
    for (let k = 0; k < n; k++) inst(M.freq(id, k), t0 + k * 0.085, 0.16, M.timbre(k)); const s = M.scale(id); ui.toast(I.L([s.fa, s.en]) + ' — ' + I.L([s.dfa, s.den]), { icon: '🎼', ms: 2400 }); saveSoon();
  }
  function select(id) { st.sel = id; refreshSel(); }
  function refreshSel() {
    const box = q('#mb-sel'); if (!box) return; const b = st.sel != null ? st.box.get(st.sel) : null; if (!b) { st.sel = null; box.classList.add('hidden'); box.innerHTML = ''; return; }
    box.classList.remove('hidden'); box.innerHTML = '';
    const mults = h('div', { class: 'seg' }, M.MULTS.map(m => h('button', { id: 'mb-m-' + String(m).replace('.', '_'), class: b.mult === m ? 'on' : '', on: { click: () => { st.box.setMult(b.id, m); A.sfx('tick'); refreshSel(); saveSoon(); } } }, '×' + I.n(m))));
    box.append(h('div', { class: 'row gap6', style: { alignItems: 'center' } }, h('b', { class: 'grow', id: 'mb-notelbl' }, '♪ ' + I.t('mb.note', { n: M.noteLabel(st.box.scale, b.ring, I.lang), r: I.n(b.ring + 1) })),
      h('button', { class: 'round-btn sm', id: 'mb-del', 'aria-label': I.t('mb.del'), on: { click: () => { st.box.remove(b.id); A.sfx('ui_close'); U.vib('tap'); select(null); refreshCount(); saveSoon(); } } }, '🗑️'),
      h('button', { class: 'round-btn sm', id: 'mb-selclose', 'aria-label': I.t('mb.close'), on: { click: () => select(null) } }, '✖')),
      st.box.mode === 'loop' ? h('div', { class: 'row gap6', style: { alignItems: 'center', marginTop: '6px' } }, h('span', { class: 'sub' }, I.t('mb.speed')), mults) : null);
  }

  /* ---------- ورودی ---------- */
  function geom() { const R = Math.min(st.W, st.H) / 2 - 12; return { cx: st.W / 2, cy: st.H / 2, R }; }
  function polar(x, y) { const g = geom(), dx = x - g.cx, dy = y - g.cy; return { d: Math.hypot(dx, dy), rr: Math.hypot(dx, dy) / g.R, turns: ((Math.atan2(dy, dx) + Math.PI / 2) % TAU + TAU) % TAU / TAU }; }
  function nearestRing(rr) { let best = 0, bd = 9; for (let k = 0; k < M.RINGS; k++) { const d = Math.abs(rr - M.ringR(k)); if (d < bd) { bd = d; best = k; } } return { k: best, d: bd }; }
  function bodyAt(x, y) {
    const g = geom(), tv = nowT(); let best = null, bd = 26;
    st.box.bodies.forEach(b => { const a = -Math.PI / 2 + st.box.angle(b, tv), r = g.R * M.ringR(b.ring), bx = g.cx + Math.cos(a) * r, by = g.cy + Math.sin(a) * r, d = Math.hypot(bx - x, by - y); if (d < bd) { bd = d; best = b; } });
    return best;
  }
  function preview(ring) { inst(M.freq(st.box.scale, ring), nowT() + 0.01, 0.2, M.timbre(ring)); U.vib('tick'); }
  function bindCanvas(cv) {
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => {
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } if (A.ready) A.resume(); const p = pos(e), pl = polar(p[0], p[1]); if (st.grab) return;
      const hit = bodyAt(p[0], p[1]);
      if (hit) { st.grab = { id: hit.id, sx: p[0], sy: p[1], moved: false, fresh: false, wasSel: st.sel === hit.id }; select(hit.id); return; }
      if (pl.rr < 0.2) { eggTap(); return; }
      const nr = nearestRing(pl.rr); if (pl.rr > M.ringR(0) + 0.08 || pl.rr < M.ringR(M.RINGS - 1) - 0.08) { if (st.sel != null) select(null); return; }
      if (st.box.bodies.length >= st.box.cap) { A.sfx('error'); U.vib('fail'); ui.toast(I.t('mb.full'), { icon: '🎶', kind: 'bad', ms: 2800 }); return; }
      const b = st.box.add(nr.k, 0, M.defaultMult(nr.k)); if (!b) return; st.box.place(b.id, nr.k, pl.turns, nowT());
      st.grab = { id: b.id, sx: p[0], sy: p[1], moved: false, fresh: true }; select(b.id); refreshCount(); preview(nr.k); A.sfx('ui_tap'); saveSoon();
      S().tips.mbCoach = 1; const c = q('#mb-coach'); if (c && !c.classList.contains('hidden')) { c.classList.add('hidden'); if (!S().tips.mbCoach2) { S().tips.mbCoach2 = 1; setTimeout(() => { if (st) coach(I.t('mb.coach2'), 7000); }, 1500); } }
    });
    cv.addEventListener('pointermove', e => {
      const p = pos(e), g = st && st.grab; if (!g) { const pl = polar(p[0], p[1]); st.hover = pl.rr > 0.2 ? nearestRing(pl.rr).k : -1; return; }
      if (!g.moved && Math.hypot(p[0] - g.sx, p[1] - g.sy) < 8) return; g.moved = true; const pl = polar(p[0], p[1]), b = st.box.get(g.id); if (!b) return;
      const nr = nearestRing(pl.rr).k; const changed = nr !== b.ring; st.box.place(b.id, nr, pl.turns, nowT()); if (changed) { preview(nr); refreshSel(); } saveSoon();
    });
    const end = () => { const g = st && st.grab; if (!g) return; st.grab = null; if (!g.moved && !g.fresh && g.wasSel) select(null); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', () => { if (st) st.hover = -1; });
  }
  function eggTap() {
    const now = performance.now(); if (now - st.eggT > 1800) st.eggN = 0; st.eggT = now; st.eggN++; st.fx.push({ k: 'ring', r: 0.14, life: 0.5, max: 0.5, c: '#ffe08a' }); A.sfx('tick');
    if (st.eggN >= 5) { st.eggN = 0; const t0 = nowT() + 0.05; M.TWINKLE.forEach((k, i) => inst(M.freq(st.box.scale, k), t0 + i * 0.3 + (i === 6 || i === 13 ? 0.12 : 0), 0.2, 'glass')); ui.toast(I.t('mb.egg'), { icon: '⭐', kind: 'gold', ms: 3000 }); U.vib('ok');
      const f = S().flags.egg || (S().flags.egg = {}); if (!f.twinkle) { f.twinkle = 1; ORB.store.addStardust(10, 'egg'); ORB.store.touch(); } }
  }

  /* ---------- پیش‌تنظیم، تصادفی، پاک ---------- */
  function applyPreset(p, silent) {
    const b = st.box; b.cap = perk('box') || 4; b.scale = p.scale; b.setBpm(p.bpm); b.mode = p.mode; b.load(p.bodies); b.time = nowT() + LOOK; select(null); refreshAll(); st.fx.length = 0; st.pend.length = 0;
    if (!silent) { A.sfx('swoosh'); U.vib('ok'); if (p.bodies.length > b.cap) ui.toast(I.t('mb.p.cut', { a: I.n(b.cap), b: I.n(p.bodies.length) }), { icon: '🔒', ms: 3200 }); else ui.toast(I.t('mb.p.ok', { n: I.L([p.fa, p.en]) }), { icon: p.ic }); }
    saveSoon();
  }
  function openPieces() {
    const cap = perk('box') || 4;
    const card = p => {
      const sc2 = M.scale(p.scale), extra = p.bodies.length > cap ? ' · 🔒 ' + I.t('mb.p.more', { n: I.n(p.bodies.length - cap) }) : '';
      return h('button', { class: 'card link sbpre', id: 'mb-p-' + p.id, on: { click: () => { m.close(true); applyPreset(p); } } },
        h('div', { class: 'ic' }, p.ic), h('b', {}, I.L([p.fa, p.en])),
        h('span', { class: 'sub' }, I.L([sc2.fa, sc2.en]) + ' · ' + (p.mode === 'cosmos' ? I.t('mb.cosmos') : I.t('mb.loop'))),
        h('span', { class: 'sub' }, I.t('mb.p.n', { n: I.n(p.bodies.length) }) + extra));
    };
    const m = ui.modal({ cls: 'sbmenu', el: h('div', {}, h('div', { class: 'h2 center' }, '🎼 ' + I.t('mb.pre')), h('div', { class: 'grid2' }, M.PRESETS.map(card))) });
    A.sfx('ui_open');
  }
  function randomize() {
    const r = ORB.rng.make('mbr' + Date.now()), b = st.box, rings = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, b.cap);
    b.clear(); rings.forEach(k => b.add(k, r.int(0, 7) / 8, b.mode === 'loop' ? r.pick([M.defaultMult(k), M.defaultMult(k), 1, 2, 3]) : 1)); b.time = nowT() + LOOK; select(null); refreshCount(); A.sfx('claim'); U.vib('tick'); saveSoon();
  }
  function clearAll() { if (!st.box.bodies.length) return; st.box.clear(); select(null); refreshCount(); A.sfx('ui_close'); ui.toast(I.t('mb.cleared'), { icon: '🧹' }); saveSoon(); }

  /* ---------- ضبط ---------- */
  function toggleRec() {
    if (A.rec.active()) { stopRec(); return; }
    if (!A.ready || !A.rec.start()) { A.sfx('error'); ui.toast(I.t('mb.rec.fail'), { icon: '🔴', kind: 'bad' }); return; }
    st.recAt = performance.now(); q('#mb-rec').classList.add('on'); setBtn('#mb-rec', '⏹', I.t('mb.stop')); const c = q('#mb-recchip'); c.classList.remove('hidden'); A.sfx('ui_toggle', { on: true }); updRec();
  }
  function updRec() { if (!st || !A.rec.active()) return; const s = Math.floor((performance.now() - st.recAt) / 1000), c = q('#mb-recchip'); if (c) c.textContent = '🔴 ' + I.t('mb.rec.on', { t: I.n(s) + 's' }); if (s >= 90) stopRec(); }
  function stopRec() {
    const u8 = A.rec.stop(); const b = q('#mb-rec'); if (b) { b.classList.remove('on'); setBtn('#mb-rec', '🔴', I.t('mb.rec')); } const c = q('#mb-recchip'); if (c) c.classList.add('hidden');
    if (!u8 || u8.length < 60000) { ui.toast(I.t('mb.rec.short'), { icon: '🔴', kind: 'bad' }); return; }
    const url = (typeof URL !== 'undefined' && URL.createObjectURL) ? URL.createObjectURL(new Blob([u8], { type: 'audio/wav' })) : null; let audio = null;
    if (url) { audio = h('audio', { controls: true, src: url, class: 'mbaudio', id: 'mb-audio' }); }
    const m = ui.modal({ center: true, onClose: () => { if (url) setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } }, 2500); }, el: h('div', {}, h('div', { class: 'h2 center' }, '🎧 ' + I.t('mb.rec.title')), audio ? h('div', { style: { margin: '10px 0' } }, audio) : null, h('div', { class: 'sub center' }, I.t('mb.rec.hint')),
      h('div', { class: 'actions' }, h('button', { class: 'btn btn-teal', id: 'mb-share', on: { click: () => { if (ORB.share && ORB.share.audio) ORB.share.audio(u8, I.t('mb.title')); } } }, '📤 ' + I.t('mb.rec.share')), h('button', { class: 'btn btn-paper', id: 'mb-recok', on: { click: () => m.close() } }, I.t('c.ok')))) });
    A.sfx('claim');
  }

  /* ---------- حلقه ---------- */
  function trigger(e, now) {
    const b = st.box, f = M.freq(b.scale, e.ring), t = Math.max(e.t, now + 0.003), vel = 0.17 + 0.07 * (e.ring / (M.RINGS - 1));
    inst(f, t, vel, M.timbre(e.ring)); st.noteAcc++; st.pend.push({ t, id: e.id, ring: e.ring }); if (st.pend.length > 64) st.pend.shift();
  }
  function frame(ts) {
    if (!st || st.closed) return; st.raf = requestAnimationFrame(frame); if (document.hidden) { st.box.time = nowT() + LOOK; return; }
    ORB.perf.frame(ts);
    const now = nowT(), box = st.box, dt = Math.max(0, Math.min(0.1, now - st.last)); st.last = now; if (st.W < 90) resize();
    if (st.running && !ui.hasModal()) { const evs = box.advance(now + LOOK); evs.forEach(e => trigger(e, now)); } else box.time = now + LOOK;
    st.pend.sort((a, b) => a.t - b.t); while (st.pend.length && st.pend[0].t <= now) { const f = st.pend.shift(); st.flash[f.id] = 1; st.headPulse = 1; st.fx.push({ k: 'pulse', id: f.id, life: 0.9, max: 0.9 }); }
    for (const id in st.flash) { st.flash[id] = Math.max(0, st.flash[id] - dt * 3.2); if (!st.flash[id]) delete st.flash[id]; } st.headPulse = Math.max(0, st.headPulse - dt * 4);
    for (let i = st.fx.length - 1; i >= 0; i--) { st.fx[i].life -= dt; if (st.fx[i].life <= 0) st.fx.splice(i, 1); } if (st.fx.length > 120) st.fx.splice(0, st.fx.length - 120);
    draw(now);
    st.secT += dt; st.uiT += dt; if (st.secT >= 1) { st.secT -= 1; if (st.running) st.secAcc += 1; flushStats(false); updRec(); }
    if (st.uiT >= 0.5) { st.uiT = 0; refreshCount(); }
  }
  function pill(c, x, y, w, h) { const r = h / 2; c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); c.lineTo(x + r, y + h); c.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); c.closePath(); }
  function draw(now) {
    const c = st.cx, box = st.box, g = geom(), th = C.themeById(S().equip.theme), rmo = document.documentElement.classList.contains('rm'); c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    const bg = c.createLinearGradient(0, 0, 0, st.H); bg.addColorStop(0, th.arena.top); bg.addColorStop(1, th.arena.bot); c.fillStyle = bg; c.fillRect(0, 0, st.W, st.H);
    c.fillStyle = th.bg.star; st.stars.forEach(s => { c.globalAlpha = 0.2 + 0.5 * s[3] * (0.7 + 0.3 * Math.sin(now * (0.6 + s[3]) + s[0] * 40)); c.beginPath(); c.arc(s[0] * st.W, s[1] * st.H, s[2] * 0.9, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    /* حلقه‌ها */
    for (let k = 0; k < M.RINGS; k++) {
      const r = g.R * M.ringR(k), hot = st.hover === k || (st.sel != null && box.get(st.sel) && box.get(st.sel).ring === k); c.strokeStyle = hot ? 'hsla(' + ringHue(k) + ',80%,70%,.8)' : th.arena.orbit; c.globalAlpha = hot ? 1 : 0.7; c.lineWidth = hot ? 2.4 : 1.4; c.setLineDash(hot ? [] : [3, 7]); c.beginPath(); c.arc(g.cx, g.cy, r, 0, TAU); c.stroke();
    }
    c.setLineDash([]); c.globalAlpha = 1;
    c.font = '800 11px Vazirmatn, Tahoma, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
    for (let k = 0; k < M.RINGS; k++) {
      const lab = M.noteLabel(box.scale, k, I.lang), y = g.cy - g.R * M.ringR(k), w = c.measureText(lab).width + 12, hot = st.hover === k || (st.sel != null && box.get(st.sel) && box.get(st.sel).ring === k);
      c.fillStyle = hot ? 'rgba(255,224,138,.92)' : 'rgba(10,15,36,.72)'; pill(c, g.cx + 9, y - 8.5, w, 17); c.fill();
      c.fillStyle = hot ? '#2b2118' : 'rgba(244,233,212,.86)'; c.fillText(lab, g.cx + 15, y + 0.5);
    }
    /* پلی‌هد */
    const hp = st.headPulse; const lg = c.createLinearGradient(g.cx, g.cy, g.cx, g.cy - g.R - 8); lg.addColorStop(0, 'rgba(255,224,138,.05)'); lg.addColorStop(1, 'rgba(255,224,138,' + (0.55 + hp * 0.4) + ')'); c.strokeStyle = lg; c.lineWidth = 3 + hp * 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(g.cx, g.cy - g.R * 0.16); c.lineTo(g.cx, g.cy - g.R - 6); c.stroke();
    c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(g.cx - 7, g.cy - g.R - 12); c.lineTo(g.cx + 7, g.cy - g.R - 12); c.lineTo(g.cx, g.cy - g.R - 2); c.fill();
    /* ستاره‌ی میانی */
    const sr = g.R * 0.12 * (1 + (rmo ? 0 : 0.05 * Math.sin(now * 2.4))), sg = c.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, sr * 3.2); sg.addColorStop(0, 'rgba(255,224,138,.85)'); sg.addColorStop(0.4, 'rgba(255,170,70,.28)'); sg.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = sg; c.beginPath(); c.arc(g.cx, g.cy, sr * 3.2, 0, TAU); c.fill();
    const cg = c.createRadialGradient(g.cx - sr * 0.3, g.cy - sr * 0.3, 0, g.cx, g.cy, sr); cg.addColorStop(0, '#fff'); cg.addColorStop(0.4, '#ffe9a0'); cg.addColorStop(1, '#ffb347'); c.fillStyle = cg; c.beginPath(); c.arc(g.cx, g.cy, sr, 0, TAU); c.fill();
    /* جلوه‌ها */
    st.fx.forEach(f => {
      if (f.k === 'ring') { const a = f.life / f.max; c.globalAlpha = a; c.strokeStyle = f.c; c.lineWidth = 2; c.beginPath(); c.arc(g.cx, g.cy, g.R * (f.r + (1 - a) * 0.12), 0, TAU); c.stroke(); c.globalAlpha = 1; return; }
      const b = box.get(f.id); if (!b) return; const a = f.life / f.max, ang = -Math.PI / 2, rr = g.R * M.ringR(b.ring), x = g.cx + Math.cos(ang) * rr, y = g.cy + Math.sin(ang) * rr;
      c.globalAlpha = a * 0.9; c.strokeStyle = 'hsl(' + ringHue(b.ring) + ',90%,72%)'; c.lineWidth = 2.2; c.beginPath(); c.arc(x, y, 8 + (1 - a) * 34, 0, TAU); c.stroke(); c.globalAlpha = 1;
    });
    /* جرم‌ها */
    box.bodies.forEach(b => {
      const a0 = box.angle(b, now), rr = g.R * M.ringR(b.ring), ang = -Math.PI / 2 + a0, x = g.cx + Math.cos(ang) * rr, y = g.cy + Math.sin(ang) * rr, hue = ringHue(b.ring), fl = st.flash[b.id] || 0, sel = st.sel === b.id;
      const tail = 0.5 + Math.min(0.7, box.omega(b) * 0.05); c.strokeStyle = 'hsla(' + hue + ',85%,65%,.38)'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.arc(g.cx, g.cy, rr, ang - tail, ang); c.stroke();
      const R0 = 8 + fl * 5 + (sel ? 1.5 : 0), gl = c.createRadialGradient(x, y, 0, x, y, R0 * 3); gl.addColorStop(0, 'hsla(' + hue + ',95%,70%,' + (0.55 + fl * 0.4) + ')'); gl.addColorStop(1, 'hsla(' + hue + ',95%,70%,0)'); c.fillStyle = gl; c.beginPath(); c.arc(x, y, R0 * 3, 0, TAU); c.fill();
      const bg2 = c.createRadialGradient(x - R0 * 0.3, y - R0 * 0.3, 1, x, y, R0); bg2.addColorStop(0, '#fff'); bg2.addColorStop(0.35, 'hsl(' + hue + ',90%,72%)'); bg2.addColorStop(1, 'hsl(' + hue + ',70%,45%)'); c.fillStyle = bg2; c.beginPath(); c.arc(x, y, R0, 0, TAU); c.fill();
      if (sel) { c.strokeStyle = '#7ee0ce'; c.lineWidth = 2; c.setLineDash([5, 4]); c.lineDashOffset = -now * 16; c.beginPath(); c.arc(x, y, R0 + 6, 0, TAU); c.stroke(); c.setLineDash([]); }
    });
  }

  ui.register('musicbox', { build, enter, leave, still: true });
  ORB.musicboxUI = { session: () => st };
})(typeof window !== 'undefined' ? window : globalThis);
