/* اوربیگامی — sandbox.js : صفحه‌ی ساندباکس (ساختنِ جرم با تیرکمان، پیش‌نمایشِ مسیر، زمان/بازگشت، پیش‌تنظیم‌ها، آزمایش‌ها، ۳ اسلات) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, C = ORB.content, N = ORB.nbody, RL = ORB.rules, h = ui.h;
  const S = () => ORB.store.state;
  const SB = {};
  const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16, 64];
  const NOTE = { star: 0, planet: 7, moon: 10, comet: 14, dwarf: 3, neutron: 5, blue: 2, blackhole: -4 };
  let st = null;

  I.add({
    'sb.title': ['ساندباکس', 'Sandbox'], 'sb.count': ['{a}/{b} جرم', '{a}/{b} bodies'], 'sb.menu': ['منو', 'Menu'], 'sb.pan': ['جابه‌جایی صفحه', 'Pan the view'], 'sb.zin': ['نزدیک‌تر', 'Zoom in'], 'sb.zout': ['دورتر', 'Zoom out'], 'sb.fit': ['همه را نشان بده', 'Fit everything'], 'sb.follow': ['دنبال کردنِ مرکزِ جرم', 'Follow centre of mass'],
    'sb.play': ['اجرا', 'Play'], 'sb.pause': ['مکث', 'Pause'], 'sb.rew': ['بازگشتِ زمان (نگه دار)', 'Rewind (hold)'], 'sb.speed': ['سرعتِ زمان', 'Time speed'], 'sb.mass': ['جرم', 'Mass'], 'sb.speedv': ['تندی', 'Speed'], 'sb.dist': ['فاصله', 'Distance'],
    'sb.full': ['ظرفیت پر است! جرمی را بردار یا در کارگاه «بومِ بزرگ‌تر» بخر.', 'Full! Remove a body or buy “Bigger Canvas” in the Workshop.'], 'sb.hint1': ['عقب بکش و رها کن؛ هرچه بیشتر بکشی، جرم تندتر پرتاب می‌شود. (دو انگشت = بزرگ‌نمایی)', 'Pull back and release — the farther, the faster. (Two fingers = zoom)'],
    'sb.hint2': ['روی یک جرم بزن تا ویرایشش کنی. ⏪ را نگه دار تا زمان برگردد!', 'Tap a body to edit it. Hold ⏪ to rewind time!'], 'sb.empty': ['اینجا خالی است؛ با کشیدنِ انگشت جرم بساز یا از منو یک پیش‌تنظیم بردار.', 'Empty! Drag to create bodies or pick a preset from the menu.'],
    'sb.nohist': ['دیگر چیزی برای بازگشت نمانده', 'Nothing left to rewind'], 'sb.locked': ['قفل است؛ با «جعبه‌ابزارِ نو» در کارگاه باز می‌شود.', 'Locked — unlock it with “New Toolbox” in the Workshop.'],
    'sb.t.pre': ['پیش‌تنظیم', 'Presets'], 'sb.t.exp': ['آزمایش', 'Lab'], 'sb.t.slot': ['ذخیره', 'Saves'], 'sb.t.opt': ['گزینه', 'Options'],
    'sb.slot': ['اسلات {n}', 'Slot {n}'], 'sb.save': ['ذخیره', 'Save'], 'sb.load': ['بارگذاری', 'Load'], 'sb.slotEmpty': ['خالی', 'Empty'], 'sb.saved': ['ذخیره شد', 'Saved'], 'sb.loaded': ['بارگذاری شد', 'Loaded'], 'sb.slotInfo': ['{n} جرم · {d}', '{n} bodies · {d}'],
    'sb.clear': ['پاک‌کردنِ همه', 'Clear everything'], 'sb.clear.q': ['همه‌ی جرم‌ها پاک شوند؟ (اگر پشیمان شدی با ⏪ برمی‌گردد.)', 'Remove every body? (⏪ can bring them back.)'], 'sb.cleared': ['پاک شد', 'Cleared'],
    'sb.trails': ['ردِ مسیر', 'Trails'], 'sb.labels': ['برچسبِ جرم‌ها', 'Body labels'], 'sb.help': ['راهنما', 'How it works'],
    'sb.help1': ['• روی صفحه بکش (مثل تیرکمان) تا جرم بسازی؛ نقطه‌چین نشان می‌دهد کجا می‌رود.', '• Drag on the canvas (like a slingshot) to launch a body; the dotted line shows its path.'],
    'sb.help2': ['• روی یک جرم بزن تا انتخابش کنی: حذف، مدارِ دایره‌ای، سنگین‌تر/سبک‌تر، دنبال‌کردن.', '• Tap a body to select it: delete, circular orbit, heavier/lighter, follow.'],
    'sb.help3': ['• اگر ستاره‌ای از جرم ۳۵۰۰ بگذرد، ابرنو‌اختر می‌شود و سیاه‌چاله می‌ماند!', '• Push a star past 3500 mass and it goes supernova, leaving a black hole!'],
    'sb.help4': ['• ⏪ را نگه دار تا زمان برگردد؛ ⏩ سرعت را بالا می‌برد (در کارگاه بیشترش می‌کنی).', '• Hold ⏪ to rewind time; ⏩ speeds things up (the Workshop raises the limit).'],
    'sb.exp.title': ['آزمایش‌های آزمایشگاه', 'Lab experiments'], 'sb.exp.done': ['{a} از {b} کامل شد', '{a} of {b} complete'], 'sb.exp.ok': ['آزمایش کامل شد: {n}', 'Experiment complete: {n}'],
    'sb.del': ['حذف', 'Remove'], 'sb.circ': ['مدارِ دایره‌ای', 'Circular orbit'], 'sb.up': ['سنگین‌تر', 'Heavier'], 'sb.down': ['سبک‌تر', 'Lighter'], 'sb.fol': ['دنبال کن', 'Follow'], 'sb.close': ['بستن', 'Close'], 'sb.nocirc': ['جرمِ سنگین‌تری برای چرخیدن دورش نیست.', 'There is no heavier body to orbit.'],
    'sb.boom': ['ابرنو‌اختر! 💥', 'Supernova! 💥'], 'sb.ignite': ['یک ستاره زاده شد! 🌟', 'A star is born! 🌟'], 'sb.eject': ['مسافری برای همیشه رفت 🚀', 'A traveller left for good 🚀'], 'sb.merge1': ['نخستین ادغام! 🤝', 'First merger! 🤝'],
    'sb.egg42': ['۴۲ — پاسخِ زندگی، جهان و همه‌چیز! 🐬', '42 — the answer to life, the universe and everything! 🐬'], 'sb.loadedP': ['{n} بارگذاری شد', '{n} loaded'], 'sb.pre.run': ['▶ را بزن', 'Press ▶'], 'sb.simsp': ['×{n}', '×{n}'],
    'sb.kind.hint': ['{k}: جرم {a} تا {b}', '{k}: mass {a}–{b}']
  });

  /* ---------- ابزارها ---------- */
  const perk = k => (ORB.workshop ? ORB.workshop.perk(k) : 0);
  const rm = () => document.documentElement.classList.contains('rm');
  const kname = k => I.L([N.KINDS[k].fa, N.KINDS[k].en]);
  const fmtM = m => (m >= 100 ? I.n(Math.round(m)) : I.n(+m.toFixed(m < 1 ? 2 : 1)));
  const maxSpeed = () => perk('sbSpeed') || 8;
  const speeds = () => SPEEDS.filter(v => v <= maxSpeed());
  const q = sel => (st ? st.el.querySelector(sel) : null);

  /* ---------- ساختِ صفحه ---------- */
  function build() {
    const el = h('div', { id: 'sc-sandbox', class: 'sbscreen' });
    const top = ui.topbar('🔭 ' + I.t('sb.title'), { back: false, right: h('div', { class: 'row gap6' }, h('span', { class: 'chip', id: 'sb-count' }, '0/12'), h('button', { class: 'btn btn-paper btn-icon btn-sm', id: 'sb-menu', 'aria-label': I.t('sb.menu'), on: { click: () => openMenu('pre') } }, '☰')) });
    const cv = h('canvas', { id: 'sb-cv' });
    const tool = (id, ic, label, fn) => h('button', { class: 'round-btn sm', id, 'aria-label': label, on: { click: fn } }, ic);
    const tools = h('div', { class: 'sbtools' }, tool('sb-pan', '✋', I.t('sb.pan'), () => { st.pan = !st.pan; q('#sb-pan').classList.toggle('on', st.pan); A.sfx('ui_toggle', { on: st.pan }); }),
      tool('sb-zin', '＋', I.t('sb.zin'), () => { st.view.zoomBy(1.4); A.sfx('ui_tap'); }), tool('sb-zout', '－', I.t('sb.zout'), () => { st.view.zoomBy(1 / 1.4); A.sfx('ui_tap'); }),
      tool('sb-fit', '⌖', I.t('sb.fit'), () => { st.view.fit(st.sim.bodies); A.sfx('swoosh'); }), tool('sb-follow', '🎥', I.t('sb.follow'), toggleFollowCom));
    const stage = h('div', { class: 'sbstage', id: 'sb-stage' }, cv, h('div', { class: 'sbtime', id: 'sb-time' }), tools, h('div', { class: 'sbinfo hidden', id: 'sb-info' }), h('div', { class: 'sbcoach hidden', id: 'sb-coach' }));
    const pal = h('div', { class: 'sbpal', id: 'sb-pal' }, N.KIND_LIST.map(k => h('button', { class: 'sbk', id: 'sb-k-' + k, 'aria-label': kname(k), on: { click: () => pickKind(k) } }, h('span', { class: 'e' }, N.KINDS[k].ic), h('span', { class: 'n' }, kname(k)), h('span', { class: 'lk' }, '🔒'))));
    const mass = h('div', { class: 'sbmass' }, h('span', { class: 'lbl', id: 'sb-mlabel' }), h('input', { type: 'range', class: 'slider', id: 'sb-mass', min: 0, max: 1, step: 1, value: 0, 'aria-label': I.t('sb.mass') }));
    const rew = h('button', { class: 'round-btn', id: 'sb-rew', 'aria-label': I.t('sb.rew') }, '⏪'), play = h('button', { class: 'round-btn big', id: 'sb-play', 'aria-label': I.t('sb.play'), on: { click: togglePlay } }, '▶'), spd = h('button', { class: 'round-btn wide', id: 'sb-speed', 'aria-label': I.t('sb.speed'), on: { click: cycleSpeed } }, '×1');
    const time = h('div', { class: 'sbctl' }, rew, play, spd);
    el.append(top, stage, h('div', { class: 'sbdock' }, pal, mass, time));
    return el;
  }

  /* ---------- نشست ---------- */
  function enter(el) {
    const cv = el.querySelector('#sb-cv'), view = ORB.sbView.create(cv);
    const sim = N.create({ cap: perk('sbBodies') || 12, seed: (Date.now() >>> 0) % 100000 + 1 });
    sim.setRewindWindow(perk('sbRewind') || 20);
    st = { el, cv, view, sim, running: true, speed: 1, rewinding: false, sel: null, kind: 'planet', mass: {}, pan: false, g: null, ptr: new Map(), raf: 0, last: performance.now(), preview: null, tickT: 0, secT: 0, secAcc: 0, expT: 0, labels: !!(S().sb.labels), trails: S().sb.trails !== false, chimeT: 0, firstMerge: false, done: S().sb.exp || (S().sb.exp = {}), ro: null, lastPred: 0, closed: false };
    N.KIND_LIST.forEach(k => { st.mass[k] = N.KINDS[k].m0; });
    view.resize(); restoreLast(); refreshAll();
    ORB.perf.reset(); st.offPerf = ORB.perf.onChange(() => { if (st) st.view.resize(); });
    bindCanvas(cv); bindControls();
    ui.on('hidden', () => saveLast()); ui.on('store:reset', () => { if (st) { st.sim.clear(); view.trailsClear(); refreshAll(); } });
    st.t0 = performance.now(); st.fitOnResize = !(S().sb.last && S().sb.last.cam);
    if (G.ResizeObserver) { st.ro = new G.ResizeObserver(() => { if (!st) return; st.view.resize(); if (st.fitOnResize && performance.now() - st.t0 < 1500) { st.view.fit(st.sim.bodies); st.view.snapCam(); } }); st.ro.observe(cv); } else G.addEventListener('resize', onResize);
    if (A.ready) { A.musicMode('sandbox'); A.setTempo(70); }
    st.last = performance.now(); st.raf = requestAnimationFrame(frame);
    const tips = S().tips; if (!tips.sbDrag && st.sim.bodies.length) setTimeout(() => { if (st && !tips.sbDrag) coach(I.t('sb.hint1'), 7000); }, 900); else if (!st.sim.bodies.length) coach(I.t('sb.empty'), 6000);
  }
  function onResize() { if (st) st.view.resize(); }
  function leave() {
    if (!st) return; st.closed = true; cancelAnimationFrame(st.raf); if (st.offPerf) st.offPerf(); saveLast(); flushSec(); if (st.ro) st.ro.disconnect(); else G.removeEventListener('resize', onResize);
    if (A.ready) { A.musicMode('menu'); A.setTempo(84); } st = null;
  }
  function saveLast() { if (!st) return; const c = st.view.cam; S().sb.last = { b: st.sim.snapshot(), cam: [+c.tx.toFixed(1), +c.ty.toFixed(1), +c.ts.toFixed(3)], p: st.sim.meta.preset || null, t: +st.sim.time.toFixed(1) }; S().sb.trails = st.trails; S().sb.labels = st.labels; ORB.store.touch(); }
  function restoreLast() {
    const last = S().sb.last, sim = st.sim, v = st.view;
    if (last && typeof last === 'object' && Array.isArray(last.b)) {
      sim.restoreSnapshot(last.b); sim.meta.preset = null;
      if (last.cam && last.cam.length === 3 && isFinite(last.cam[2])) { v.cam.tx = last.cam[0]; v.cam.ty = last.cam[1]; v.cam.ts = U.clamp(last.cam[2], 0.06, 2.2); v.snapCam(); } else { v.fit(sim.bodies); v.snapCam(); }
    } else { const id = typeof last === 'string' && N.preset(last) ? last : 'solar'; sim.load(N.preset(id).build(), { preset: id }); v.fit(sim.bodies); v.snapCam(); }
    v.trailsClear();
  }
  function flushSec() { if (st && st.secAcc >= 1) { ORB.store.stat('sandSec', Math.floor(st.secAcc)); st.secAcc -= Math.floor(st.secAcc); } }

  /* ---------- رابطِ پایین ---------- */
  function refreshAll() { refreshPalette(); refreshMass(); refreshCount(); refreshSpeed(); refreshPlay(); }
  function unlocked(k) { return N.KINDS[k].tools <= (perk('sbTools') || 0); }
  function refreshPalette() { N.KIND_LIST.forEach(k => { const b = q('#sb-k-' + k); if (!b) return; b.classList.toggle('on', st.kind === k); b.classList.toggle('lock', !unlocked(k)); }); }
  function pickKind(k) {
    if (!unlocked(k)) { A.sfx('error'); ui.toast(I.t('sb.locked'), { icon: '🔒', kind: 'bad', ms: 2800 }); return; }
    st.kind = k; A.sfx('ui_tap'); U.vib('tick'); refreshPalette(); refreshMass();
  }
  function refreshMass() {
    const K = N.KINDS[st.kind], sl = q('#sb-mass'); if (!sl) return;
    sl.min = K.lo; sl.max = K.hi; sl.step = K.step; sl.value = U.clamp(st.mass[st.kind], K.lo, K.hi); q('#sb-mlabel').textContent = kname(st.kind) + ' · ' + I.t('sb.mass') + ' ' + fmtM(+sl.value);
  }
  function bindControls() {
    const sl = q('#sb-mass');
    sl.addEventListener('input', () => { const v = +sl.value; st.mass[st.kind] = v; q('#sb-mlabel').textContent = kname(st.kind) + ' · ' + I.t('sb.mass') + ' ' + fmtM(v); if (st.kind === 'planet' && v === 42) egg42(); });
    sl.addEventListener('change', () => A.sfx('tick'));
    const rew = q('#sb-rew'), stopRew = () => { if (st && st.rewinding) { st.rewinding = false; rew.classList.remove('on'); } };
    rew.addEventListener('pointerdown', e => { e.preventDefault(); try { rew.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } if (!st.sim.rec.length) { ui.toast(I.t('sb.nohist'), { icon: '⏪' }); return; } st.rewinding = true; rew.classList.add('on'); A.sfx('rewind'); U.vib('tick'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => rew.addEventListener(ev, stopRew));
  }
  function refreshCount() { const c = q('#sb-count'); if (c) { c.textContent = I.t('sb.count', { a: I.n(st.sim.bodies.length), b: I.n(st.sim.cap) }); c.classList.toggle('full', st.sim.bodies.length >= st.sim.cap); } }
  function refreshSpeed() { const b = q('#sb-speed'); if (b) b.textContent = '×' + I.n(st.speed); }
  function refreshPlay() { const b = q('#sb-play'); if (b) { b.textContent = st.running ? '⏸' : '▶'; b.classList.toggle('pulse', !st.running); b.setAttribute('aria-label', I.t(st.running ? 'sb.pause' : 'sb.play')); } }
  function togglePlay() { st.running = !st.running; A.sfx('ui_toggle', { on: st.running }); U.vib('tap'); refreshPlay(); }
  function cycleSpeed() { const L = speeds(), i = L.indexOf(st.speed); st.speed = L[(i + 1) % L.length]; A.sfx('tick'); U.vib('tick'); refreshSpeed(); if (st.speed > 1 && !st.running) { st.running = true; refreshPlay(); } }
  function toggleFollowCom() { const on = st.view.follow !== 'com'; st.view.follow = on ? 'com' : null; q('#sb-follow').classList.toggle('on', on); A.sfx('ui_toggle', { on }); if (!on) st.view.cam.ty = st.view.cam.y, st.view.cam.tx = st.view.cam.x; }
  function coach(text, ms) {
    const c = q('#sb-coach'); if (!c) return; c.textContent = text; c.classList.remove('hidden'); clearTimeout(st.coachT); st.coachT = setTimeout(() => { const cc = q('#sb-coach'); if (cc) cc.classList.add('hidden'); }, ms || 5000);
  }
  function egg42() {
    const f = S().flags.egg || (S().flags.egg = {}); ui.toast(I.t('sb.egg42'), { icon: '🌌', kind: 'gold', ms: 3600 }); A.sfx('ach');
    if (!f.e42) { f.e42 = 1; ORB.store.addStardust(42, 'egg'); ORB.store.touch(); ui.floatText('+' + I.n(42) + ' ✨', G.innerWidth / 2, G.innerHeight / 2, '#ffe08a'); }
  }

  /* ---------- ورودیِ لمسی ---------- */
  function bindCanvas(cv) {
    const P = st.ptr, rect = () => cv.getBoundingClientRect();
    const pos = e => { const r = rect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => {
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      st.fitOnResize = false; const p = pos(e); P.set(e.pointerId, { x: p[0], y: p[1] });
      if (A.ready) A.resume();
      if (P.size === 2) { const it = Array.from(P.values()); st.g = { k: 'pinch', d: Math.hypot(it[0].x - it[1].x, it[0].y - it[1].y), mx: (it[0].x + it[1].x) / 2, my: (it[0].y + it[1].y) / 2 }; st.preview = null; }
      else if (P.size === 1) { const hit = st.view.pick(st.sim, p[0], p[1]); st.g = { k: 'one', sx: p[0], sy: p[1], hit, drag: false, lx: p[0], ly: p[1], launch: !st.pan && !hit }; }
    });
    cv.addEventListener('pointermove', e => {
      const pt = P.get(e.pointerId); if (!pt) return; const p = pos(e); pt.x = p[0]; pt.y = p[1]; const g = st.g; if (!g) return;
      if (g.k === 'pinch' && P.size >= 2) {
        const it = Array.from(P.values()), d = Math.hypot(it[0].x - it[1].x, it[0].y - it[1].y), mx = (it[0].x + it[1].x) / 2, my = (it[0].y + it[1].y) / 2;
        if (g.d > 8) st.view.zoomAt(d / g.d, mx, my); st.view.panBy(mx - g.mx, my - g.my); g.d = d; g.mx = mx; g.my = my; st.view.follow = null; q('#sb-follow').classList.remove('on');
      } else if (g.k === 'one') {
        if (!g.drag && Math.hypot(p[0] - g.sx, p[1] - g.sy) > 9) { g.drag = true; if (!g.launch) st.view.follow = null; }
        if (g.drag) { if (g.launch) updatePreview(p[0], p[1]); else { st.view.panBy(p[0] - g.lx, p[1] - g.ly); q('#sb-follow').classList.remove('on'); } }
        g.lx = p[0]; g.ly = p[1];
      }
    });
    const up = e => {
      const pt = P.get(e.pointerId); if (!pt) return; const g = st.g; P.delete(e.pointerId);
      if (g && g.k === 'one' && P.size === 0) {
        const p = pos(e);
        if (g.drag && g.launch) { const pv = updatePreview(p[0], p[1]); if (pv && pv.pullLen > 14) place(pv.x, pv.y, pv.vx, pv.vy); else if (pv) place(pv.x, pv.y, 0, 0); }
        else if (!g.drag) { if (g.hit) select(g.hit.id); else if (st.sel) select(null); else { const w = st.view.toWorld(g.sx, g.sy); place(w[0], w[1], 0, 0); } }
      }
      if (P.size === 0) { st.g = null; st.preview = null; } else if (P.size === 1 && g && g.k === 'pinch') { const it = Array.from(P.values())[0]; st.g = { k: 'one', sx: it.x, sy: it.y, hit: null, drag: true, lx: it.x, ly: it.y, launch: false }; }
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', e => { P.delete(e.pointerId); if (!P.size) { st.g = null; st.preview = null; } });
    cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); st.view.zoomAt(Math.exp(-e.deltaY * 0.0016), p[0], p[1]); }, { passive: false });
  }
  /** پیش‌نمایشِ پرتاب: کشیدن به عقب = سرعت */
  function updatePreview(px, py) {
    const g = st.g, v = st.view, w0 = v.toWorld(g.sx, g.sy); let dx = g.sx - px, dy = g.sy - py; const L = Math.hypot(dx, dy), cap = 190; if (L > cap) { dx *= cap / L; dy *= cap / L; }
    const k = 0.85 / v.cam.s, vx = dx * k, vy = dy * k, m = st.mass[st.kind];
    const pv = { x: w0[0], y: w0[1], vx, vy, kind: st.kind, m, pull: [g.sx - dx, g.sy - dy], pullLen: Math.min(L, cap), path: st.preview ? st.preview.path : null, end: st.preview ? st.preview.end : 'ok' };
    st.preview = pv; const now = performance.now();
    if (now - st.lastPred > 40) { st.lastPred = now; try { const r = st.sim.predict(st.kind, m, pv.x, pv.y, vx, vy, 3.4); pv.path = r.pts; pv.end = r.end; } catch (e) { ORB.reportError(e, 'sb.predict'); } }
    return pv;
  }
  function place(x, y, vx, vy) {
    const sim = st.sim, k = st.kind;
    if (!sim.canAdd()) { A.sfx('error'); U.vib('fail'); ui.toast(I.t('sb.full'), { icon: '🪐', kind: 'bad', ms: 2800 }); return null; }
    const b = sim.add(k, st.mass[k], x, y, vx, vy); if (!b) return null;
    ORB.store.stat('bodies'); S().tips.sbDrag = 1; st.view.fxRing(x, y, 36 / st.view.cam.s * 0.5 + 14, '#f4e9d4', 0.45); st.view.fxBurst(x, y, 6, '#f4e9d4', 50, 0.5);
    A.sfx('ui_tap'); A.bell(A.deg(NOTE[k] || 0, 0), 0.13); U.vib('tap'); refreshCount(); if (!st.running && st.speed >= 1 && sim.bodies.length < 3) { /* بازی در حالت مکث هم ساخت را اجازه می‌دهد */ }
    const c = q('#sb-coach'); if (c && !c.classList.contains('hidden')) { c.classList.add('hidden'); if (!S().tips.sbTap) { S().tips.sbTap = 1; setTimeout(() => { if (st) coach(I.t('sb.hint2'), 6000); }, 1200); } }
    saveSoon(); return b;
  }
  let saveT = 0; function saveSoon() { clearTimeout(saveT); saveT = setTimeout(() => { if (st) saveLast(); }, 1500); }

  /* ---------- انتخاب و ویرایش ---------- */
  function select(id) {
    st.sel = id; const box = q('#sb-info'); if (!box) return; if (id == null) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    const b = st.sim.get(id); if (!b) { st.sel = null; box.classList.add('hidden'); return; }
    A.sfx('ui_tap'); U.vib('tick');
    const btn = (cid, ic, label, fn) => h('button', { class: 'round-btn sm', id: cid, 'aria-label': label, title: label, on: { click: fn } }, ic);
    box.innerHTML = ''; box.classList.remove('hidden');
    box.append(h('div', { class: 'row gap6', style: { alignItems: 'center' } }, h('b', { class: 'grow', id: 'sbi-name' }), btn('sbi-close', '✖', I.t('sb.close'), () => select(null))), h('div', { class: 'sbi-stats', id: 'sbi-stats' }),
      h('div', { class: 'row gap6 sbi-act' }, btn('sbi-down', '➖', I.t('sb.down'), () => massBy(1 / 1.5)), btn('sbi-up', '➕', I.t('sb.up'), () => massBy(1.5)), btn('sbi-circ', '⭕', I.t('sb.circ'), circ), btn('sbi-follow', '🎯', I.t('sb.fol'), () => { st.view.follow = st.view.follow === id ? null : id; A.sfx('ui_toggle', { on: !!st.view.follow }); q('#sbi-follow').classList.toggle('on', st.view.follow === id); }), btn('sbi-del', '🗑️', I.t('sb.del'), del)));
    updateInfo();
  }
  function updateInfo() {
    if (st.sel == null) return; const b = st.sim.get(st.sel); if (!b) { select(null); return; }
    const n = q('#sbi-name'), s = q('#sbi-stats'); if (!n || !s) return; n.textContent = N.KINDS[b.kind].ic + ' ' + kname(b.kind);
    let par = null, bs = 0; st.sim.bodies.forEach(c => { if (c === b || c.m < b.m || (c.m === b.m && c.id > b.id)) return; const dx = c.x - b.x, dy = c.y - b.y, w = c.m / (dx * dx + dy * dy + 25); if (w > bs) { bs = w; par = c; } });
    s.textContent = I.t('sb.mass') + ' ' + fmtM(b.m) + ' · ' + I.t('sb.speedv') + ' ' + I.n(Math.round(Math.hypot(b.vx, b.vy))) + (par ? ' · ' + I.t('sb.dist') + ' ' + I.n(Math.round(Math.hypot(b.x - par.x, b.y - par.y))) : '');
  }
  function massBy(f) {
    const b = st.sim.get(st.sel); if (!b) return; const old = b.kind; st.sim.setMass(b.id, U.clamp(b.m * f, 0.05, 9000)); A.sfx('tick'); U.vib('tick'); if (b.kind !== old) A.sfx('unlock'); updateInfo(); refreshCount(); saveSoon();
  }
  function circ() {
    const b = st.sim.get(st.sel); if (!b) return;
    if (st.sim.circularize(b.id)) { A.sfx('unlock'); U.vib('ok'); st.view.fxRing(b.x, b.y, 70, '#7ee0ce', 0.6); updateInfo(); saveSoon(); } else { A.sfx('error'); ui.toast(I.t('sb.nocirc'), { icon: '⭕', kind: 'bad' }); }
  }
  function del() { const b = st.sim.get(st.sel); if (!b) return; st.view.fxBurst(b.x, b.y, 10, '#f4e9d4', 70, 0.6); st.sim.remove(b.id); A.sfx('ui_close'); U.vib('tap'); select(null); refreshCount(); saveSoon(); }

  /* ---------- حلقه‌ی اصلی ---------- */
  function frame(now) {
    if (!st || st.closed) return; st.raf = requestAnimationFrame(frame);
    if (document.hidden) { st.last = now; return; }
    ORB.perf.frame(now);
    const dt = Math.min(0.05, Math.max(0, (now - st.last) / 1000)); st.last = now; const sim = st.sim, view = st.view, modal = ui.hasModal();
    if (view.W < 70) view.resize();
    if (st.rewinding) {
      const got = sim.rewind(dt * 3); view.trailsCut(sim.time);
      if (got <= 1e-6) { st.rewinding = false; q('#sb-rew').classList.remove('on'); ui.toast(I.t('sb.nohist'), { icon: '⏪' }); if (S().tips) S().tips.sbRew = 1; }
    } else if (st.running && !modal && sim.bodies.length) { sim.advance(dt, st.speed, 900); view.trailStep(sim); }
    handleEvents(sim.drain());
    view.updateCam(dt, sim); view.updateFx(dt, rm());
    if (st.preview && st.g && st.g.k === 'one' && st.g.drag && st.g.launch) { /* پیش‌نمایش هر فریم نمایش داده می‌شود؛ مسیر با کشیدن تازه می‌شود */ }
    view.draw({ sim, th: C.themeById(S().equip.theme), sel: st.sel, preview: st.preview, trails: st.trails, labels: st.labels, lang: I.lang, rm: rm() });
    st.tickT += dt; st.secT += dt; st.expT += dt;
    if (st.secT >= 1) { st.secT -= 1; if (!modal) st.secAcc += 1; if (st.secAcc >= 5) flushSec(); }
    if (st.tickT >= 0.2) { st.tickT = 0; hudTick(); }
    if (st.expT >= 0.5) { st.expT = 0; checkExperiments(); }
  }
  function hudTick() {
    const sim = st.sim, t = q('#sb-time'); if (t) t.textContent = (st.rewinding ? '⏪ ' : st.running ? '' : '⏸ ') + I.n(sim.time, 1) + 's' + (st.speed !== 1 ? ' · ×' + I.n(st.speed) : '');
    refreshCount(); updateInfo(); if (st.sel != null && !sim.get(st.sel)) select(null);
    if (!sim.bodies.length && !S().tips.sbEmpty) { S().tips.sbEmpty = 1; coach(I.t('sb.empty'), 6000); }
  }
  function handleEvents(evs) {
    if (!evs.length) return; const sim = st.sim, v = st.view; let merged = 0, chime = 0;
    evs.forEach(e => {
      if (e.t === 'merge' || e.t === 'absorb') {
        merged++; ORB.store.stat('merges'); const bh = e.t === 'absorb'; v.fxRing(e.x, e.y, bh ? 90 : 60, bh ? '#c9a2ff' : '#ffe08a', 0.55); v.fxBurst(e.x, e.y, bh ? 14 : 10, bh ? '#c9a2ff' : '#ffe08a', 90, 0.7); v.shake = Math.max(v.shake, bh ? 4 : 3);
        if (!st.firstMerge) { st.firstMerge = true; if (!S().tips.sbMerge) { S().tips.sbMerge = 1; ui.toast(I.t('sb.merge1'), { icon: '🤝' }); } }
      } else if (e.t === 'supernova') {
        v.boom(e.x, e.y); A.sfx('supernova'); U.vib('big'); ORB.store.stat('supernovas'); ORB.store.stat('blackholes'); ui.toast(I.t('sb.boom'), { icon: '🎆', kind: 'gold', ms: 2600 });
        const b = sim.get(e.id); if (b) v.fxBurst(b.x, b.y, 16, '#c9a2ff', 120, 1.2);
      } else if (e.t === 'ignite') { v.fxRing(e.x, e.y, 120, '#ffd66b', 0.9); v.fxBurst(e.x, e.y, 18, '#ffd66b', 140, 0.9); A.sfx('unlock'); ui.toast(I.t('sb.ignite'), { icon: '⭐' }); }
      else if (e.t === 'eject') { if (!st.ejectToast) { st.ejectToast = 1; ui.toast(I.t('sb.eject'), { icon: '🏹' }); } }
      else if (e.t === 'orbit') { if (st.chimeT <= 0 && chime < 1 && st.speed <= 4) { chime++; st.chimeT = 0.35; A.bell(A.deg(U.clamp(Math.round(15 - e.r / 28), 0, 19), 0), 0.08); } }
    });
    if (merged) { A.sfx(evs.some(e => e.t === 'absorb') ? 'absorb' : 'merge'); U.vib('tick'); refreshCount(); }
    st.chimeT = Math.max(0, st.chimeT - 0.016);
  }

  /* ---------- آزمایش‌ها ---------- */
  function checkExperiments() {
    if (!st) return;
    N.EXPERIMENTS.forEach(e => { if (!st.done[e.id] && e.test(st.sim)) award(e); });
  }
  function award(e) {
    st.done[e.id] = 1; const s = Math.round(e.rew.s * (perk('expx') || 1)), c = e.rew.c || 0;
    ORB.store.addStardust(s, 'exp'); if (c) ORB.store.addCrystals(c, 'exp'); ORB.store.stat('exps'); if (RL && RL.addXp) RL.addXp(20, 'exp'); ORB.store.touch();
    A.sfx('ach'); U.vib('ok'); ui.confetti(G.innerWidth / 2, G.innerHeight * 0.35, 26);
    ui.toast(I.t('sb.exp.ok', { n: I.L([e.fa, e.en]) }) + '  ✨' + I.n(s) + (c ? '  💎' + I.n(c) : ''), { icon: e.ic, kind: 'gold', ms: 3600 });
  }

  /* ---------- منو ---------- */
  function loadPreset(id) {
    const p = N.preset(id); if (!p) return; const sim = st.sim;
    sim.cap = perk('sbBodies') || 12; sim.load(p.build(), { preset: id }); st.view.trailsClear(); st.view.fit(sim.bodies); st.view.snapCam(); select(null); st.running = true; st.speed = 1; st.view.follow = null; q('#sb-follow').classList.remove('on');
    refreshAll(); A.sfx('swoosh'); U.vib('ok'); ui.toast(I.t('sb.loadedP', { n: I.L([p.fa, p.en]) }), { icon: p.ic }); saveSoon();
  }
  function openMenu(tab) {
    let cur = tab || 'pre'; const body = h('div', { class: 'sbm-body' });
    const tabs = h('div', { class: 'tabs' }, ['pre', 'exp', 'slot', 'opt'].map(k => h('button', { id: 'sbm-t-' + k, class: k === cur ? 'on' : '', on: { click: () => { cur = k; tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.id === 'sbm-t-' + k)); render(); A.sfx('ui_tap'); } } }, I.t('sb.t.' + k))));
    const m = ui.modal({ cls: 'sbmenu', el: h('div', {}, h('div', { class: 'h2 center' }, '🔭 ' + I.t('sb.title')), tabs, body) });
    function render() {
      body.innerHTML = '';
      if (cur === 'pre') body.appendChild(h('div', { class: 'grid2' }, N.PRESETS.map(p => h('button', { class: 'card link sbpre', id: 'sbp-' + p.id, on: { click: () => { m.close(true); loadPreset(p.id); } } }, h('div', { class: 'ic' }, p.ic), h('b', {}, I.L([p.fa, p.en])), h('span', { class: 'sub' }, I.L([p.dfa, p.den]))))));
      else if (cur === 'exp') {
        const done = N.EXPERIMENTS.filter(e => st.done[e.id]).length;
        body.appendChild(h('div', { class: 'sub center', style: { marginBottom: '8px' } }, I.t('sb.exp.done', { a: I.n(done), b: I.n(N.EXPERIMENTS.length) })));
        N.EXPERIMENTS.forEach(e => body.appendChild(h('div', { class: 'card sbexp' + (st.done[e.id] ? ' ok' : ''), id: 'sbe-' + e.id }, h('div', { class: 'ic' }, st.done[e.id] ? '✅' : e.ic), h('div', { class: 'grow' }, h('b', {}, I.L([e.fa, e.en])), h('div', { class: 'sub' }, I.L([e.dfa, e.den]))),
          h('div', { class: 'col', style: { alignItems: 'flex-end', gap: '2px' } }, h('span', { class: 'chip gold' }, '✨' + I.n(Math.round(e.rew.s * (perk('expx') || 1)))), e.rew.c ? h('span', { class: 'chip sky' }, '💎' + I.n(e.rew.c)) : null))));
      } else if (cur === 'slot') {
        for (let i = 0; i < 3; i++) {
          const sl = S().sb.slots[i], info = sl ? I.t('sb.slotInfo', { n: I.n(sl.n || (sl.b ? sl.b.length : 0)), d: I.dateStr(U.dayIndex(sl.t || Date.now())) }) : I.t('sb.slotEmpty');
          body.appendChild(h('div', { class: 'card sbslot' }, h('div', { class: 'grow' }, h('b', {}, '💾 ' + I.t('sb.slot', { n: I.n(i + 1) })), h('div', { class: 'sub' }, info)),
            h('button', { class: 'btn btn-teal btn-sm', id: 'sbs-save-' + i, on: { click: () => { saveSlot(i); render(); } } }, I.t('sb.save')),
            sl ? h('button', { class: 'btn btn-sky btn-sm', id: 'sbs-load-' + i, on: { click: () => { if (loadSlot(i)) m.close(true); } } }, I.t('sb.load')) : null,
            sl ? h('button', { class: 'btn btn-paper btn-sm btn-icon', id: 'sbs-del-' + i, 'aria-label': I.t('sb.del'), on: { click: () => { S().sb.slots[i] = null; ORB.store.touch(); A.sfx('ui_close'); render(); } } }, '🗑️') : null));
        }
      } else {
        const sw = (id, label, on, fn) => h('div', { class: 'row', style: { justifyContent: 'space-between', alignItems: 'center', padding: '6px 2px' } }, h('span', { style: { fontWeight: 800 } }, label), (() => { const s = ui.switchEl(on, fn, label); s.id = id; return s; })());
        body.append(sw('sbo-trails', I.t('sb.trails'), st.trails, v => { st.trails = v; if (!v) st.view.trailsClear(); }), sw('sbo-labels', I.t('sb.labels'), st.labels, v => { st.labels = v; }),
          h('div', { class: 'card', style: { marginTop: '8px' } }, h('b', {}, '💡 ' + I.t('sb.help')), ['sb.help1', 'sb.help2', 'sb.help3', 'sb.help4'].map(k => h('div', { class: 'sub', style: { marginTop: '4px', lineHeight: 1.8 } }, I.t(k)))),
          h('button', { class: 'btn btn-terra btn-block', id: 'sbo-clear', style: { marginTop: '10px' }, on: { click: () => { m.close(true); clearAll(); } } }, '🧹 ' + I.t('sb.clear')));
      }
    }
    render(); A.sfx('ui_open'); return m;
  }
  function saveSlot(i) { const sim = st.sim; S().sb.slots[i] = { b: sim.snapshot(), t: Date.now(), n: sim.bodies.length, p: sim.meta.preset || null }; ORB.store.touch(); A.sfx('claim'); ui.toast(I.t('sb.saved'), { icon: '💾' }); }
  function loadSlot(i) {
    const sl = S().sb.slots[i]; if (!sl || !Array.isArray(sl.b)) return false; const sim = st.sim; sim.cap = perk('sbBodies') || 12; sim.restoreSnapshot(sl.b); st.view.trailsClear(); st.view.fit(sim.bodies); st.view.snapCam(); select(null); refreshAll(); A.sfx('swoosh'); ui.toast(I.t('sb.loaded'), { icon: '📂' }); saveSoon(); return true;
  }
  function clearAll() { const sim = st.sim; if (!sim.bodies.length) return; sim.bodies.forEach(b => st.view.fxBurst(b.x, b.y, 4, '#f4e9d4', 60, 0.5)); sim.bodies = []; sim.dirty = true; sim.meta.edited = true; st.view.trailsClear(); select(null); refreshCount(); A.sfx('ui_close'); ui.toast(I.t('sb.cleared'), { icon: '🧹' }); saveSoon(); }

  SB.session = () => st;
  ui.register('sandbox', { nav: 'sandbox', build, enter, leave, still: true });
  ORB.sandboxUI = SB;
})(typeof window !== 'undefined' ? window : globalThis);
