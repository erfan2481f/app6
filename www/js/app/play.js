/* اوربیگامی — play.js : کنترلر مأموریت (نشانه‌گیری، ساعت پنجره‌ی پرتاب، پرواز، رویدادها، افکت‌ها، آموزش) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, P = ORB.phys, RD = ORB.render, RL = ORB.rules, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, bus = ORB.bus, C = ORB.content, h = ui.h;
  const play = {}; let ps = null;
  const MAXPULL = 300, DT = P.DT;

  I.add({
    'pl.pause': ['مکث', 'Pause'], 'pl.launch': ['پرتاب', 'Launch'], 'pl.fine': ['تنظیم دقیق', 'Fine tune'], 'pl.angle': ['زاویه', 'Angle'], 'pl.power': ['توان', 'Power'], 'pl.hint': ['سرنخ', 'Hint'],
    'pl.mission': ['دنیا {w} · مأموریت {i}', 'World {w} · Mission {i}'], 'pl.daily': ['چالش امروز', "Today's Challenge"], 'pl.endless': ['بی‌پایان · موج {n}', 'Endless · Wave {n}'],
    'pl.freeze': ['ایستادنِ زمان', 'Freeze time'], 'pl.rewind': ['ساعت را صفر کن', 'Reset the clock'], 'pl.boost': ['شتاب', 'Boost'], 'pl.brake': ['ترمز', 'Brake'],
    'pl.nohint': ['سرنخ نداری', 'No hints left'], 'pl.buyhint': ['یک سرنخ با {n} بلور 💎 بگیری؟', 'Buy one hint for {n} 💎?'], 'pl.hinted': ['زمان در لحظه‌ی درست ایستاد؛ پرتاب کن!', 'Time froze at the right moment. Launch!'],
    'pl.left': ['پرتابِ باقی‌مانده: {n}', 'Launches left: {n}'], 'pl.clock': ['ساعت', 'Clock'],
    'f.burn': ['ستاره سوزاندت! از کنارش رد شو، نه از رویش.', 'The star burned you! Swing past, never through.'], 'f.crash': ['برخورد! کمی بالاتر یا پایین‌تر امتحان کن.', 'Crash! Try slightly higher or lower.'],
    'f.absorb': ['سیاه‌چاله بلعیدت! دورتر بگذر.', 'The black hole swallowed you! Keep your distance.'], 'f.beam': ['پرتوی تپ‌اختر گرفتت؛ زمان‌بندی کن.', 'The pulsar beam got you. Mind the timing.'],
    'f.lost': ['در تاریکیِ میدان گم شدی.', 'You drifted into the dark.'], 'f.timeout': ['سوختت تمام شد پیش از رسیدن.', 'Out of fuel before arriving.'],
    't.dust': ['اول همه‌ی ستاره‌ریزه‌ها را جمع کن!', 'Collect all the stardust first!'], 't.gate': ['از دروازه‌ها به ترتیب بگذر!', 'Pass the gates in order!'], 't.both': ['هنوز چیزی مانده؛ دروازه‌ها و ستاره‌ریزه‌ها!', 'Something is missing — gates and dust!'],
    'g.reach': ['برس', 'Reach'], 'g.orbit': ['مدار', 'Orbit'], 'g.dust': ['ستاره‌ریزه', 'Dust'], 'g.gate': ['دروازه', 'Gates'],
    'co.drag': ['از سیاره‌ی خانه عقب بکش، مثل تیرکمان!', 'Pull back like a slingshot!'], 'co.launch': ['نقطه‌چین سبز یعنی می‌رسی. حالا پرتاب!', 'A green stitch means you arrive. Launch!'],
    'co.aim': ['نقطه‌چین مسیرِ پیش‌بینی‌شده است. جهت و توان را تغییر بده.', 'The stitch is your predicted path. Adjust angle and power.'], 'co.bend': ['ببین گرانش مسیر را چطور خم می‌کند!', 'Watch gravity bend the path!'],
    'co.retry': ['عیبی ندارد! نقطه‌چین را نگاه کن و کمی تنظیمش کن.', 'No worries! Check the stitch and tweak it.'], 'co.hint': ['گیر کردی؟ سرنخ رایگان را بزن 💡', 'Stuck? Tap the free hint 💡'],
    'tip.fine': ['تنظیمِ دقیق: دکمه‌های ◀ ▶ زاویه و دکمه‌های − + توان را کم‌وزیاد می‌کنند. نگه‌داشتنشان تندتر می‌رود.', 'Fine-tune: ◀ ▶ change the angle, − + the power. Hold a button to repeat faster.'],
    'tip.clock': ['اجرام می‌چرخند؛ هر لحظه یک پنجره‌ی پرتاب است. دکمه‌ی ❄️ زمان را می‌ایستاند.', 'Bodies move: every moment is a launch window. ❄️ freezes time.'],
    'tip.dust': ['ستاره‌ریزه‌ها را جمع کن؛ همه‌شان ★★ می‌دهد.', 'Gather stardust — all of it earns ★★.'], 'tip.gates': ['از دروازه‌ها به ترتیب عبور کن، بعد به هدف برس.', 'Fly through the gates in order, then reach the target.'],
    'tip.orbit': ['تقریباً مماس پرتاب کن و چند ثانیه در نوار مداری بمان.', 'Launch nearly tangent and stay in the orbit band for a few seconds.'], 'tip.catch': ['دنباله‌دار می‌چرخد؛ زمان‌بندی کن و جلویش را بگیر!', 'The comet is moving — time it and intercept!'],
    'tip.3star': ['★★★ یعنی با حداکثر دو پرتاب تمامش کن.', '★★★ means finishing within two launches.'], 'tip.nudge': ['وسط پرواز می‌توانی شتاب بدهی یا ترمز کنی.', 'Boost or brake in mid-flight.']
  });

  /* ---------- ابزارها ---------- */
  const later = (fn, ms) => { const id = setTimeout(() => { if (ps) fn(); }, ms); if (ps) ps.timers.push(id); return id; };
  const q = s => (ps ? ps.el.querySelector(s) : null);
  const rm = () => document.documentElement.classList.contains('rm');
  const clampAng = a => { if (a > 0) a = a < Math.PI / 2 ? P.ANG_MAX : P.ANG_MIN; return U.clamp(a, P.ANG_MIN, P.ANG_MAX); };
  const scr = (x, y) => RD.toScreen(ps.view, x, y);

  /* ---------- ذرات و افکت‌ها ---------- */
  const COLS = ['#f2b33d', '#d9694a', '#3fa796', '#e58f9e', '#7fb2e0', '#f4e9d4'];
  function part(o) { const a = ps.S.parts; if (a.length > 260) a.shift(); a.push(o); }
  function burst(type, x, y, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = (o.sp || 160) * (0.35 + Math.random() * .9), life = (o.life || .8) * (.6 + Math.random() * .6);
      part({ type, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), rot: Math.random() * 6.28, vr: (Math.random() - .5) * 12, r: (o.r || 9) * (.6 + Math.random() * .8), c: o.cols ? o.cols[i % o.cols.length] : (o.c || '#f4e9d4'), life, max: life, g: o.g || 0 });
    }
  }
  function ring(x, y, c, r) { part({ type: 'ring', x, y, vx: 0, vy: 0, rot: 0, vr: 0, r: r || 90, c: c || '#f4e9d4', life: .6, max: .6, g: 0 }); }
  function shake(a) { if (rm() || !ORB.store.state.settings.vibrate && false) return; ps.shakeAmp = Math.max(ps.shakeAmp, a); }
  function updateParts(dt) {
    const a = ps.S.parts;
    for (let i = a.length - 1; i >= 0; i--) { const p = a[i]; p.life -= dt; if (p.life <= 0) { a.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= (1 - 1.2 * dt); p.rot += p.vr * dt; }
    ps.shakeAmp *= Math.pow(0.001, dt); if (ps.shakeAmp < .2) ps.shakeAmp = 0;
    ps.S.shake.x = ps.shakeAmp ? (Math.random() - .5) * 2 * ps.shakeAmp : 0; ps.S.shake.y = ps.shakeAmp ? (Math.random() - .5) * 2 * ps.shakeAmp : 0;
    ps.S.flash = Math.max(0, ps.S.flash - dt * 2.6); ps.S.dustPulse = Math.max(1, ps.S.dustPulse - dt * 3);
  }

  /* ---------- ساخت صفحه ---------- */
  function build() {
    const el = h('div', { id: 'sc-play' });
    const stage = h('div', { class: 'stage', id: 'pl-stage' }, h('canvas', { id: 'gc' }), h('div', { class: 'freeze-veil', id: 'pl-veil' }));
    const pauseB = h('button', { class: 'round-btn', id: 'pl-pause', 'aria-label': I.t('pl.pause'), on: { click: () => play.pause() } }, '⏸');
    const hintB = h('button', { class: 'round-btn', id: 'pl-hint', 'aria-label': I.t('pl.hint'), on: { click: () => play.hint() } }, '💡', h('span', { class: 'cnt', id: 'pl-hint-n' }, '0'));
    const mid = h('div', { class: 'mid' }, h('b', { id: 'pl-title' }), h('span', { id: 'pl-sub' }));
    const top = h('div', { class: 'hud-top' }, pauseB, mid, hintB);
    const goals = h('div', { class: 'goals', id: 'pl-goals' });
    const readout = h('div', { class: 'readout', id: 'pl-readout' }, h('div', { id: 'pl-read' }));
    const mk = (cls, label, txt, id) => h('button', { class: cls, id, 'aria-label': label }, txt);
    const bA1 = mk('round-btn', I.t('pl.fine'), '◀', 'pl-aL'), bA2 = mk('round-btn', I.t('pl.fine'), '▶', 'pl-aR'), bP1 = mk('round-btn', I.t('pl.fine'), '−', 'pl-pD'), bP2 = mk('round-btn', I.t('pl.fine'), '+', 'pl-pU');
    const cluster = h('div', { class: 'cluster ctl-left', id: 'pl-cluster' }, h('div', { class: 'lbl' }, '🧭 ' + I.t('pl.angle')), bA1, bA2, h('div', { class: 'lbl' }, '⚡ ' + I.t('pl.power')), bP1, bP2);
    const launchB = h('button', { class: 'launch-btn', id: 'pl-launch', on: { click: () => play.launch() } }, h('span', { class: 'em' }, '🚀'), h('span', {}, I.t('pl.launch')));
    const frzB = h('button', { class: 'round-btn', id: 'pl-freeze', 'aria-label': I.t('pl.freeze'), on: { click: () => play.freeze() } }, '❄️');
    const clkB = h('button', { class: 'round-btn', id: 'pl-clock0', 'aria-label': I.t('pl.rewind'), on: { click: () => play.resetClock() } }, '⏮');
    const nBoost = h('button', { class: 'round-btn hidden', id: 'pl-boost', 'aria-label': I.t('pl.boost'), on: { click: () => play.nudge('boost') } }, '💨', h('span', { class: 'cnt', id: 'pl-boost-n' }, '0'));
    const nBrake = h('button', { class: 'round-btn hidden', id: 'pl-brake', 'aria-label': I.t('pl.brake'), on: { click: () => play.nudge('brake') } }, '🛑');
    const side = h('div', { class: 'side ctl-right' }, h('div', { class: 'row gap6', id: 'pl-nudges' }, nBrake, nBoost), h('div', { class: 'row gap6' }, clkB, frzB), launchB);
    const ctl = h('div', { class: 'ctl' }, cluster, side);
    el.append(stage, top, goals, readout, ctl);
    return el;
  }

  /* ---------- جلسه ---------- */
  function newScene() {
    const eq = ORB.store.state.equip;
    return {
      theme: C.themeById(eq.theme), t: 0, mode: 'aim', aim: { a: -Math.PI / 2, p: 0.6, q: null },
      preview: { xs: null, ys: null, n: 0, res: 'open', ghost: null }, probe: { x: 0, y: 0, a: -Math.PI / 2, alive: true, visible: false, alpha: 1 },
      trail: { xs: new Float32Array(1100), ys: new Float32Array(1100), n: 0 }, dust: null, dustPulse: 1, gate: 0, orbitT: 0, orbitOk: false, nearTarget: false, teaseT: 0,
      skin: C.skinById(eq.skin), trailStyle: C.trailById(eq.trail).style, parts: [], shake: { x: 0, y: 0 }, danger: 0, flash: 0, pad: [0, 0], echo: null
    };
  }

  function loadMission(p) {
    const m = p.m; P.invalidate(m); const c = P.compile(m);
    ps.m = m; ps.mode = p.mode || 'camp'; ps.w = p.w || m.w; ps.i = p.i || m.i; ps.day = p.day; ps.n = p.n || 0; ps.opts = p;
    ps.shotsMax = p.shots != null ? p.shots : RL.shotsFor(m);
    ps.prevLen = RL.prevLen(m);
    ps.launches = 0; ps.starLaunches = 0; ps.secondUsed = false; ps.hinted = false; ps.hintsUsed = 0; ps.fails = 0;
    ps.clock = 0; ps.frozen = false; ps.state = 'aim'; ps.st = null; ps.tab = null; ps.ptab = null; ps.dirty = true; ps.acc = 0; ps.dustTotal = (m.obj.dust || []).length;
    ps.t0 = performance.now(); ps.nudgesLeft = 0; ps.homeIdx = c.home; ps.endT = 0; ps.finishing = false;
    const S = ps.S; S.mode = 'aim'; S.aim.a = -Math.PI / 2; S.aim.p = 0.6; S.aim.q = null; S.trail.n = 0; S.parts.length = 0; S.preview.n = 0; S.preview.res = 'open'; S.preview.ghost = null; S.echo = null;
    S.probe.visible = false; S.dust = null; S.gate = 0; S.orbitT = 0; S.orbitOk = false; S.nearTarget = false; S.danger = 0; S.flash = 0; S.teaseT = 0;
    ps.view.cache.clear(); ps.view.panel = null;
    ps.dragging = false; ps.hitstop = 0; ps.dangerTarget = 0; clearHand();
    q('#pl-launch').classList.remove('off'); q('#pl-cluster').classList.remove('hidden'); q('#pl-readout').classList.remove('hidden');   // پس از برد/باخت‌ِ مأموریتِ قبل، پرتاب و کنترل‌ها دوباره فعال شوند
    clearCoach(); closeFx();
    q('#pl-title').textContent = ps.mode === 'camp' ? I.t('pl.mission', { w: I.n(ps.w), i: I.n(ps.i) }) : ps.mode === 'daily' ? I.t('pl.daily') : I.t('pl.endless', { n: I.n(ps.n + 1) });
    q('#pl-freeze').classList.remove('on'); q('#pl-veil').classList.remove('on');
    refreshHintBadge(); renderGoals(); updateReadout(); refreshNudgeBtns();
    A.musicMode('aim'); A.setTempo(80);
    bus.emit('play:load', ps);
    later(tipsAtStart, 700);
  }
  function closeFx() { /* ظرف بازِ نتیجه‌ها را playui می‌بندد */ }

  function enter(el, p) {
    const cv = el.querySelector('#gc'); const view = RD.createView(cv);
    ps = { el, cv, view, S: newScene(), timers: [], paused: false, shakeAmp: 0, last: performance.now(), dead: false, pxs: new Float32Array(900), pys: new Float32Array(900), playSec: 0, tickClock: 0, dragging: false, coachEl: null, handEl: null };
    ps.detachInput = ORB.input.attach(el.querySelector('#pl-stage'), { down: onDown, move: onMove, up: onUp, cancel: onUp });
    ps.onKey = onKey; document.addEventListener('keydown', ps.onKey);
    ps.onResize = () => { RD.resize(ps.view); ps.dirty = true; }; G.addEventListener('resize', ps.onResize);
    ORB.perf.reset(); ps.offPerf = ORB.perf.onChange(ps.onResize);
    const hold = (id, kind, dir) => ORB.input.hold(el.querySelector(id), n => nudgeAim(kind, dir, n));
    hold('#pl-aL', 'a', -1); hold('#pl-aR', 'a', 1); hold('#pl-pD', 'p', -1); hold('#pl-pU', 'p', 1);
    ps.raf = requestAnimationFrame(frame);
    loadMission(p);
    if (ORB.audio.ready) { A.musicStart(); A.musicMode('aim'); }
    ui.on('hidden', () => { if (ps && !ps.paused && ps.state !== 'over') play.pause(true); });
    ui.on('error:friendly', () => { if (ps) ps.paused = true; });
    ui.on('safe', () => { if (ps) ps.paused = true; });
    startTutorialIfNeeded();
  }
  function leave() {
    if (!ps) return;
    ps.dead = true; cancelAnimationFrame(ps.raf); ps.timers.forEach(clearTimeout); if (ps.detachInput) ps.detachInput();
    document.removeEventListener('keydown', ps.onKey); G.removeEventListener('resize', ps.onResize); if (ps.offPerf) ps.offPerf();
    ORB.store.stat('playSec', Math.round(ps.playSec)); ORB.store.saveNow();
    A.musicMode('menu'); ps = null;
  }
  ui.register('play', { build, enter, leave, still: true });

  /* ---------- ورودی ---------- */
  function onDown(x, y) {
    if (!ps || ps.state !== 'aim' || ps.paused) return;
    ps.dragging = true; clearHand(); aimFromPointer(x, y);
  }
  function onMove(x, y) { if (ps && ps.dragging && ps.state === 'aim' && !ps.paused) aimFromPointer(x, y); }
  function onUp() {
    if (!ps || !ps.dragging) return; ps.dragging = false;
    const S = ps.S, was = S.aim.q; S.aim.q = null;
    if (was) { ps.touched = true; afterAimTutorial(); if (ORB.store.state.settings.releaseLaunch && S.aim.p > 0.12) play.launch(); }
  }
  function aimFromPointer(sx, sy) {
    const S = ps.S, a2 = RD.toArena(ps.view, sx, sy), dx = S.pad[0] - a2[0], dy = S.pad[1] - a2[1], d = Math.hypot(dx, dy);
    if (d < 10) return;
    const ang = clampAng(Math.atan2(dy, dx)), p = U.clamp((d - 18) / (MAXPULL - 18), 0.03, 1), L = 18 + p * (MAXPULL - 18);
    S.aim.a = ang; S.aim.p = p; S.aim.q = [S.pad[0] - Math.cos(ang) * L, S.pad[1] - Math.sin(ang) * L]; ps.dirty = true; updateReadout();
  }
  function nudgeAim(kind, dir, n) {
    if (!ps || ps.state !== 'aim' || ps.paused) return;
    const S = ps.S, f = RL.fineStep(), sc = 1 + Math.min(n, 30) / 10; clearHand();
    if (kind === 'a') S.aim.a = U.clamp(S.aim.a + dir * 0.00436 * f * sc, P.ANG_MIN, P.ANG_MAX); else S.aim.p = U.clamp(S.aim.p + dir * 0.004 * f * sc, 0.03, 1);
    S.aim.q = null; ps.dirty = true; ps.touched = true; updateReadout(); A.sfx('tick'); if (n === 0) afterAimTutorial();
  }
  function onKey(e) {
    if (!ps || ps.paused) return; const k = e.key;
    if (k === 'ArrowLeft') nudgeAim('a', -1, 6); else if (k === 'ArrowRight') nudgeAim('a', 1, 6); else if (k === 'ArrowUp') nudgeAim('p', 1, 6); else if (k === 'ArrowDown') nudgeAim('p', -1, 6);
    else if (k === ' ' || k === 'Enter') { e.preventDefault(); play.launch(); } else if (k === 'f' || k === 'F') play.freeze(); else if (k === 'h' || k === 'H') play.hint(); else if (k === 'p' || k === 'P') play.pause();
  }

  /* ---------- پیش‌نمایش ---------- */
  function calcPreview() {
    const m = ps.m, S = ps.S, T = ps.prevLen, k0 = Math.floor(ps.clock / DT + 1e-6), pv = S.preview;
    ps.k0 = k0; ps.ptab = P.table(m, T + 0.1, k0, ps.ptab);
    P.padAt(m, ps.ptab, 0, S.pad);
    const st = P.launch(m, ps.ptab, S.aim.a, S.aim.p), xs = ps.pxs, ys = ps.pys, maxK = Math.floor(T / DT);
    st.magnet = RL.magnet(); let n = 1; xs[0] = st.x; ys[0] = st.y;
    while (st.alive && !st.done && st.k < maxK && n < 890) { P.step(m, ps.ptab, st); if ((st.k & 1) === 0 || !st.alive || st.done) { xs[n] = st.x; ys[n] = st.y; n++; } }
    pv.xs = xs; pv.ys = ys; pv.n = n; pv.res = st.success ? 'win' : (!st.alive ? 'die' : 'open'); pv.ghost = null;
    if (ORB.workshop.perk('ghost') && m.obj.tb >= 0 && m.bodies[m.obj.tb].rail) { const c = P.compile(m), o = (st.k * c.n + m.obj.tb) * 2; pv.ghost = [ps.ptab.pos[o], ps.ptab.pos[o + 1]]; }
    ps.previewWin = pv.res === 'win';
  }

  /* ---------- حلقه ---------- */
  function frame(now) {
    if (!ps || ps.dead) return;
    ps.raf = requestAnimationFrame(frame);
    if (document.hidden) { ps.last = now; return; }
    ORB.perf.frame(now);
    let dt = Math.min(0.05, Math.max(0, (now - ps.last) / 1000)); ps.last = now;
    if (!ps.paused) update(dt); else ps.S.t += 0;
    RD.draw(ps.view, ps.m, ps.S);
  }
  function update(dt) {
    const S = ps.S, m = ps.m;
    if (ps.hitstop > 0) { ps.hitstop -= dt; return; }
    ps.playSec += dt; S.t += dt * 0;
    updateParts(dt);
    if (ps.state === 'aim') {
      if (!ps.frozen) { ps.clock += dt * RL.clockSpeed(); ps.dirty = true; }
      S.t = ps.clock; S.mode = 'aim';
      if (ps.dirty) { calcPreview(); ps.dirty = false; }
      ps.tickClock += dt; if (ps.tickClock > .1) { ps.tickClock = 0; updateClockText(); }
      tutorialTick();
    } else if (ps.state === 'fly') stepFly(dt);
    else if (ps.state === 'end') { ps.endT -= dt; S.t = (ps.k0 + ps.st.k) * DT; if (ps.endT <= 0 && !ps.finishing) { ps.finishing = true; ps.afterEnd(); } }
    S.danger += ((ps.dangerTarget || 0) - S.danger) * Math.min(1, dt * 8);
  }

  function updateClockText() {
    const el = q('#pl-sub'); if (!el) return;
    const ty = C.types[ps.m.type]; el.textContent = I.L(ty) + (ps.state === 'aim' ? ' · ⏱ ' + I.n(ps.clock.toFixed(1)) + (ps.frozen ? ' ❄️' : '') : '');
  }
  function updateReadout() {
    const el = q('#pl-read'); if (!el) return; const a = ps.S.aim, deg = (a.a + Math.PI / 2) * 180 / Math.PI;
    el.textContent = '🧭 ' + (deg >= 0 ? '+' : '−') + I.n(Math.abs(deg).toFixed(1)) + '°   ⚡ ' + I.n(Math.round(a.p * 100)) + '%';
  }

  /* ---------- پرتاب و پرواز ---------- */
  play.launch = function () {
    if (!ps || ps.state !== 'aim' || ps.paused) return;
    if (ps.launches >= ps.shotsMax) return;
    const m = ps.m, S = ps.S; clearCoach(); clearHand();
    A.sfx('launch'); U.vib('big');
    const k0 = Math.floor(ps.clock / DT + 1e-6); ps.k0 = k0; ps.tab = P.table(m, m.probe.tmax, k0);
    ps.st = P.launch(m, ps.tab, S.aim.a, S.aim.p); ps.st.magnet = RL.magnet();
    ps.launches++; ps.starLaunches++; ORB.store.stat('launches'); ps.nudgesLeft = RL.nudgeCharges();
    ps.state = 'fly'; ps.acc = 0; ps.px = ps.st.x; ps.py = ps.st.y; ps.dangerTarget = 0;
    S.mode = 'fly'; S.trail.n = 1; S.trail.xs[0] = ps.st.x; S.trail.ys[0] = ps.st.y; S.dust = ps.st.dust; S.gate = 0; S.orbitT = 0; S.echo = S.echo; S.nearTarget = false; S.aim.q = null;
    S.probe.visible = true; S.probe.alive = true; S.probe.x = ps.st.x; S.probe.y = ps.st.y; S.probe.a = S.aim.a; S.probe.alpha = 1;
    burst('puff', ps.st.x, ps.st.y, 8, { c: '#f4e9d4', sp: 90, life: .5, r: 8 }); shake(3);
    A.musicMode('fly'); A.setTempo(92);
    if (ps.nudgesLeft > 0) { const tp = ORB.store.state.tips; if (!tp.nudge) { tp.nudge = 1; ORB.store.touch(); coach(I.t('tip.nudge'), { top: 150, ms: 4800 }); } }   /* اولین پروازِ دارای شارژِ شتاب/ترمز: یک‌بار راهنما */
    q('#pl-launch').classList.add('off'); q('#pl-cluster').classList.add('hidden'); q('#pl-readout').classList.add('hidden');
    refreshNudgeBtns(); renderGoals(); updateClockText();
    if (ps.tutorial) later(() => { if (ps && ps.state === 'fly') coach(I.t('co.bend'), { ms: 3200, top: 150 }); }, 700);
    bus.emit('play:launch', ps);
  };

  function stepFly(dt) {
    const S = ps.S, m = ps.m, st = ps.st, tab = ps.tab; let n = 0;
    ps.acc += dt;
    while (ps.acc >= DT && n < 6 && ps.state === 'fly') {
      ps.px = st.x; ps.py = st.y; P.step(m, tab, st); n++; ps.acc -= DT;
      if ((st.k & 1) === 0 && S.trail.n < 1090) { S.trail.xs[S.trail.n] = st.x; S.trail.ys[S.trail.n] = st.y; S.trail.n++; }
      if (st.ev) onEvent(st.ev);
      if (ps.hitstop > 0) break;
      if (st.done || !st.alive) { endFlight(); break; }
    }
    if (n >= 6) ps.acc = 0;
    const f = U.clamp(ps.acc / DT, 0, 1);
    S.probe.x = ps.px + (st.x - ps.px) * f; S.probe.y = ps.py + (st.y - ps.py) * f; S.probe.a = Math.atan2(st.vy, st.vx);
    S.t = (ps.k0 + st.k + f) * DT; S.gate = st.gate; S.teaseT = st.tease > 0 ? st.tease : 0;
    if (Math.random() < .5 && ps.state === 'fly') part({ type: 'puff', x: st.x, y: st.y, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20, rot: 0, vr: 0, r: 5, c: 'rgba(244,233,212,.5)', life: .45, max: .45, g: 0 });
    /* خطر و نوار مداری */
    const c = P.compile(m), pos = tab.pos, ko = st.k * c.n * 2; let gap = 1e9;
    for (let q2 = 0; q2 < c.solid.length; q2++) { const i = c.solid[q2]; if (i === c.home && st.t < P.HOME_GRACE + .4) continue; const d = Math.hypot(pos[ko + i * 2] - st.x, pos[ko + i * 2 + 1] - st.y) - c.r[i] - P.PROBE_R; if (d < gap) gap = d; }
    ps.dangerTarget = ps.state === 'fly' ? U.clamp(1 - gap / 80, 0, 1) * .9 : 0;
    A.musicMode(ps.dangerTarget > .45 ? 'danger' : 'fly');
    const ob = m.obj.orbit;
    if (ob) { const d = Math.hypot(pos[ko + ob.b * 2] - st.x, pos[ko + ob.b * 2 + 1] - st.y); S.orbitOk = d >= ob.rIn && d <= ob.rOut; S.orbitT = st.orbitT; if (ps.goalTick == null || performance.now() - ps.goalTick > 120) { ps.goalTick = performance.now(); renderGoals(); } }
    const needG = (m.obj.gates || []).length, needD = m.obj.dustReq ? ps.dustTotal : 0;
    S.nearTarget = m.obj.tb >= 0 && (needG + needD) > 0 && st.gate >= needG && st.nd >= needD;
  }

  function onEvent(ev) {
    const S = ps.S, st = ps.st;
    switch (ev.t) {
      case 'dust': A.sfx('dust', { i: st.nd }); U.vib('tick'); S.dustPulse = 1.5; burst('spark', ev.x, ev.y, 7, { c: '#ffe08a', sp: 150, life: .6, r: 12 }); renderGoals(); break;
      case 'gate': A.sfx('gate'); U.vib('ok'); ring(ev.x, ev.y, '#f2b33d', 80); burst('spark', ev.x, ev.y, 6, { c: '#f4e9d4', sp: 140, life: .5, r: 10 }); renderGoals(); break;
      case 'portal': A.sfx('portal'); U.vib('bump'); ring(ev.fx, ev.fy, '#7fb2e0', 90); ring(ev.x, ev.y, '#e58f9e', 90); burst('spark', ev.x, ev.y, 8, { cols: ['#7fb2e0', '#e58f9e'], sp: 170, life: .6, r: 10 }); shake(4); break;
      case 'tease': {
        A.sfx('tease'); U.vib('bump'); const m = ps.m, needG = (m.obj.gates || []).length > st.gate, needD = m.obj.dustReq && st.nd < ps.dustTotal;
        ui.toast(I.t(needG && needD ? 't.both' : needD ? 't.dust' : 't.gate'), { icon: '🤔', kind: 'gold' }); ring(ev.x, ev.y, '#d9694a', 70); break;
      }
      case 'win': ps.winEv = ev; break;
      case 'die': ps.dieEv = ev; break;
      default: break;
    }
  }

  function endFlight() {
    const st = ps.st, S = ps.S; ps.state = 'end'; S.mode = 'fly'; ps.dangerTarget = 0;
    ORB.store.stat('dist', Math.round(st.dist)); ps.k0e = ps.k0;
    if (st.success) onWin(); else onDie();
  }

  function onWin() {
    const S = ps.S, st = ps.st, ev = ps.winEv || { x: st.x, y: st.y };
    S.probe.x = st.x; S.probe.y = st.y; A.sfx('win'); U.vib('win'); A.musicMode('win'); A.setTempo(96);
    burst('conf', ev.x, ev.y, 46, { cols: COLS, sp: 420, life: 1.5, r: 11, g: 520, up: 140 }); ring(ev.x, ev.y, '#3fa796', 160); ring(ev.x, ev.y, '#f2b33d', 110); S.flash = .55; shake(7); ps.hitstop = .09;
    ps.endT = 1.15; const m = ps.m;
    ps.afterEnd = () => {
      const stars = P.starsFor(m, true, st.nd, ps.starLaunches), score = RL.dailyScore(stars, ps.starLaunches, st.nd, ps.shotsMax, (performance.now() - ps.t0) / 1000);
      const info = { mode: ps.mode, w: ps.w, i: ps.i, day: ps.day, n: ps.n, stars, dust: st.nd, launches: ps.starLaunches, hinted: ps.hinted, portals: st.portals, score };
      const out = RL.complete(m, info); ps.lastOut = out; ps.lastInfo = info;
      if (ps.tutorial) { ORB.store.state.flags.tutorial = true; ps.tutorial = false; ORB.store.touch(); }
      ORB.playUI.showResult(ps, out, info);
    };
  }

  function onDie() {
    const S = ps.S, st = ps.st, ev = ps.dieEv || { why: st.reason, x: st.x, y: st.y }, why = ev.why;
    S.probe.visible = false; U.vib('fail'); ORB.store.stat('fails'); ps.fails++;
    const cols = why === 'burn' || why === 'beam' ? ['#f2b33d', '#d9694a', '#f4e9d4'] : why === 'absorb' ? ['#9b8ad9', '#2b3a6b', '#f4e9d4'] : ['#f4e9d4', '#d9c7a4', '#c9a27a'];
    burst('bit', ev.x, ev.y, why === 'lost' || why === 'timeout' ? 6 : 22, { cols, sp: 260, life: 1, r: 12, g: 260 });
    A.sfx(why === 'burn' || why === 'beam' ? 'burn' : why === 'absorb' ? 'absorb' : why === 'crash' ? 'crash' : 'fail');
    if (why === 'crash' || why === 'burn' || why === 'absorb' || why === 'beam') { shake(why === 'absorb' ? 5 : 9); S.flash = .25; ps.hitstop = .07; }
    if (why === 'absorb') ORB.store.stat('crashBH');
    if (!ps.secondUsed && ORB.workshop.perk('second') && ps.launches === 1) { ps.secondUsed = true; ps.starLaunches--; }
    ps.failWhy = why; A.musicMode('aim'); A.setTempo(80); ps.endT = .85;
    ps.afterEnd = () => {
      const S2 = ps.S, tr = S2.trail;
      if (ORB.workshop.perk('echo') && tr.n > 1) S2.echo = { xs: tr.xs.slice(0, tr.n), ys: tr.ys.slice(0, tr.n), n: tr.n };
      tr.n = 0; S2.dust = null; S2.gate = 0; S2.orbitT = 0; S2.nearTarget = false; S2.teaseT = 0;
      const left = ps.shotsMax - ps.launches;
      if (left > 0) {
        ps.state = 'aim'; ps.finishing = false; ps.clock = 0; ps.frozen = false; ps.dirty = true; S2.mode = 'aim';
        q('#pl-launch').classList.remove('off'); q('#pl-cluster').classList.remove('hidden'); q('#pl-readout').classList.remove('hidden'); q('#pl-freeze').classList.remove('on'); q('#pl-veil').classList.remove('on');
        A.sfx('rewind'); S2.flash = .3; renderGoals(); refreshNudgeBtns();
        ui.toast(I.t('f.' + ps.failWhy) + '  ' + I.t('pl.left', { n: I.n(left) }), { icon: '✈️', ms: 2600 });
        if (ps.tutorial) { if (ps.fails >= 2) { ORB.store.state.inv.hint = Math.max(ORB.store.state.inv.hint, 1); refreshHintBadge(); coach(I.t('co.hint'), { ms: 6000 }); pulse('#pl-hint'); } else coach(I.t('co.retry'), { ms: 4200 }); }
        else if (ps.fails === 3) { coach(I.t('co.hint'), { ms: 5000 }); pulse('#pl-hint'); }
      } else { ps.state = 'over'; ORB.playUI.showOver(ps); }
    };
  }

  /* ---------- دکمه‌ها ---------- */
  play.freeze = function () {
    if (!ps || ps.state !== 'aim' || ps.paused) return; ps.frozen = !ps.frozen;
    q('#pl-freeze').classList.toggle('on', ps.frozen); q('#pl-veil').classList.toggle('on', ps.frozen); A.sfx('ui_toggle', { on: ps.frozen }); ps.dirty = true; updateClockText();
  };
  play.resetClock = function () { if (!ps || ps.state !== 'aim' || ps.paused) return; ps.clock = 0; ps.dirty = true; A.sfx('rewind'); updateClockText(); };
  play.nudge = function (kind) {
    if (!ps || ps.state !== 'fly' || ps.nudgesLeft <= 0) return;
    if (P.nudge(ps.m, ps.tab, ps.st, kind, 55)) { ps.nudgesLeft--; ORB.store.stat('nudges'); A.sfx('nudge'); U.vib('tick'); burst('puff', ps.st.x, ps.st.y, 6, { c: kind === 'boost' ? '#ffe08a' : '#7fb2e0', sp: 120, life: .4, r: 7 }); refreshNudgeBtns(); }
  };
  play.hint = function () {
    if (!ps || ps.state !== 'aim' || ps.paused) return;
    const inv = ORB.store.state.inv;
    const go = () => {
      ps.hinted = true; ps.hintsUsed++; ps.clock = 0; ps.frozen = true; const S = ps.S; S.aim.a = ps.m.sol.a; S.aim.p = ps.m.sol.p; S.aim.q = null; ps.dirty = true;
      ORB.store.stat('hints'); A.sfx('hint'); q('#pl-freeze').classList.add('on'); q('#pl-veil').classList.add('on'); updateReadout(); updateClockText(); refreshHintBadge(); clearCoach(); clearHand();
      ui.toast(I.t('pl.hinted'), { icon: '💡', kind: 'gold' }); pulse('#pl-launch');
    };
    if (inv.hint > 0) { inv.hint--; ORB.store.touch(); go(); return; }
    ps.paused = true;
    ui.confirm({ title: I.t('pl.nohint'), body: I.t('pl.buyhint', { n: I.n(2) }), ok: '💎 ' + I.n(2) }).then(ok => {
      if (ps) ps.paused = false;
      if (ok) { if (ORB.store.spendCrystals(2)) go(); else { A.sfx('error'); ui.toast(I.t('c.nofunds'), { kind: 'bad' }); } }
    });
  };
  play.pause = function (auto) {
    if (!ps || ps.paused || ps.state === 'over') return; ps.paused = true; A.sfx('ui_open'); A.musicMode('calm');
    ORB.playUI.showPause(ps, auto);
  };
  play.resume = function () { if (!ps) return; ps.paused = false; ps.last = performance.now(); A.musicMode(ps.state === 'fly' ? 'fly' : 'aim'); };
  play.restart = function () { if (!ps) return; const p = ps.opts; ps.paused = false; ps.last = performance.now(); loadMission(Object.assign({}, p, { shots: ps.mode === 'endless' ? p.shots : null })); };
  play.loadNext = function (p) { if (!ps) return; ps.paused = false; ps.last = performance.now(); loadMission(p); };
  play.extraShot = function () {
    if (!ps) return false; const inv = ORB.store.state.inv; if (inv.extra <= 0) return false;
    inv.extra--; ORB.store.touch(); ps.shotsMax++; ps.state = 'aim'; ps.finishing = false; ps.clock = 0; ps.frozen = false; ps.dirty = true; ps.paused = false; ps.last = performance.now();
    ps.S.mode = 'aim'; q('#pl-launch').classList.remove('off'); q('#pl-cluster').classList.remove('hidden'); q('#pl-readout').classList.remove('hidden'); renderGoals(); A.sfx('claim'); A.musicMode('aim'); return true;
  };
  play.session = () => ps;

  /* ---------- رابط درون صفحه ---------- */
  function refreshHintBadge() { const n = ORB.store.state.inv.hint, b = q('#pl-hint-n'); if (b) { b.textContent = I.n(n); b.classList.toggle('hidden', n <= 0); } }
  function refreshNudgeBtns() {
    const has = RL.nudgeCharges() > 0, fly = ps.state === 'fly';
    ['#pl-boost', '#pl-brake'].forEach(id => { const b = q(id); b.classList.toggle('hidden', !has); b.classList.toggle('off', !(fly && ps.nudgesLeft > 0)); });
    const c = q('#pl-boost-n'); if (c) c.textContent = I.n(ps.nudgesLeft || 0);
  }
  function pulse(sel) { const b = q(sel); if (b) { b.style.animation = 'pulse .6s ease-in-out 4'; setTimeout(() => { if (b) b.style.animation = ''; }, 2600); } }
  function renderGoals() {
    const box = q('#pl-goals'); if (!box || !ps) return; const m = ps.m, st = ps.st; box.innerHTML = '';
    const chip = (ic, txt, ok) => h('div', { class: 'goal' + (ok ? ' ok' : '') }, h('span', {}, ic), h('span', {}, txt));
    const sh = h('div', { class: 'goal' }, h('div', { class: 'shots' }, Array.apply(null, Array(ps.shotsMax)).map((_, k) => h('i', { class: k < ps.launches ? 'used' : '' }, '✈️'))));
    box.appendChild(sh);
    const ob = m.obj.orbit;
    if (ob) { const t = st ? st.orbitT : 0; box.appendChild(chip('🪐', I.t('g.orbit') + ' ' + I.n(Math.min(t, ob.hold).toFixed(1)) + '/' + I.n(ob.hold) + 's', t >= ob.hold)); }
    else if (m.obj.tb >= 0) box.appendChild(chip('🎯', I.t('g.reach'), false));
    if (ps.dustTotal) { const nd = st && ps.state !== 'aim' ? st.nd : 0; box.appendChild(chip('✨', I.n(nd) + '/' + I.n(ps.dustTotal), nd >= ps.dustTotal)); }
    const ng = (m.obj.gates || []).length; if (ng) { const g = st && ps.state !== 'aim' ? st.gate : 0; box.appendChild(chip('🚪', I.n(g) + '/' + I.n(ng), g >= ng)); }
  }

  /* ---------- نکته‌ها و آموزش ---------- */
  function coach(text, o) {
    o = o || {}; clearCoach(); if (!ps) return;
    const el = h('div', { class: 'coach', style: { top: (o.top || 150) + 'px' } }, text); ps.el.appendChild(el); ps.coachEl = el;
    try { el.style.top = coachTop(o.top || 150, el.offsetHeight) + 'px'; } catch (e) { /* ترجیحِ اولیه می‌ماند */ }
    if (o.ms) ps.coachT = setTimeout(clearCoach, o.ms);
  }
  /** بهترین بلندیِ تیپ: جایی که روی هدف، سکو و اجرامِ صفحه نیفتد (اول ترجیحِ فراخوان، سپس چند جای دیگر) */
  function coachTop(pref, hgt) {
    const H = ps.el.clientHeight || 600, minT = 104, maxT = Math.max(minT, H - hgt - 196), m = ps.m, s = ps.view.s || 1, out = [0, 0], pts = [];
    const add = (x, y, r) => { const p = scr(x, y); pts.push([p[1], r * s + 16]); };
    for (let i = 0; i < m.bodies.length; i++) {
      const b = m.bodies[i];
      if (b.rail) { for (let k = 0; k < 6; k++) { P.posAt(m, i, ps.clock + k, out); add(out[0], out[1], b.r); } } else add(b.x, b.y, b.r);
    }
    add(ps.S.pad[0], ps.S.pad[1], 30);
    const cands = [pref]; [118, 214, 310, 406, 492].forEach(t => { if (Math.abs(t - pref) > 24) cands.push(t); });
    let best = Math.max(minT, Math.min(maxT, pref)), bestScore = Infinity;
    for (const t of cands) {
      const top = Math.max(minT, Math.min(maxT, t)); let sc = 0;
      for (const q of pts) { const dy = q[0] < top ? top - q[0] : (q[0] > top + hgt ? q[0] - (top + hgt) : 0); if (dy < q[1]) sc += 1 + (q[1] - dy) / q[1]; }
      if (sc < bestScore - 1e-9) { bestScore = sc; best = top; if (sc === 0) break; }
    }
    return best;
  }
  function clearCoach() { if (!ps) return; clearTimeout(ps.coachT); if (ps.coachEl && ps.coachEl.parentNode) ps.coachEl.parentNode.removeChild(ps.coachEl); ps.coachEl = null; }
  function clearHand() { if (ps && ps.handEl && ps.handEl.parentNode) ps.handEl.parentNode.removeChild(ps.handEl); if (ps) ps.handEl = null; }
  function startTutorialIfNeeded() {
    const fl = ORB.store.state.flags;
    if (!ps || ps.mode !== 'camp' || ps.w !== 1 || ps.i !== 1 || fl.tutorial) { ps.tutorial = false; return; }
    ps.tutorial = true; ps.tutStep = 0; ps.touched = false;
    later(() => {
      if (!ps || ps.state !== 'aim') return; coach(I.t('co.drag'), { top: 140 });
      const sp = scr(ps.S.pad[0], ps.S.pad[1]); ps.handEl = ui.hand(ps.el, sp[0] - 18, sp[1] - 6, 0, 100);
    }, 900);
  }
  function afterAimTutorial() { if (ps && ps.tutorial && ps.state === 'aim') { ps.tutStep = 1; coach(I.t('co.aim'), { top: 140, ms: 3500 }); } }
  function tutorialTick() {
    if (!ps.tutorial || ps.state !== 'aim' || !ps.touched) return;
    if (ps.previewWin && ps.tutStep !== 2) { ps.tutStep = 2; coach(I.t('co.launch'), { top: 140 }); pulse('#pl-launch'); }
  }
  function tipsAtStart() {
    if (!ps || ps.tutorial || ps.state !== 'aim') return;
    const m = ps.m, tips = ORB.store.state.tips, list = [];
    if (ps.i >= 2 || ps.w > 1) list.push(['fine', I.t('tip.fine')]);
    if (m.bodies.some(b => b.rail && b.kind !== 'target')) list.push(['clock', I.t('tip.clock')]);
    if (m.obj.dust && m.obj.dust.length) list.push(['dust', I.t('tip.dust')]);
    if (m.obj.gates && m.obj.gates.length) list.push(['gates', I.t('tip.gates')]);
    if (m.obj.orbit) list.push(['orbit', I.t('tip.orbit')]);
    if (m.type === 'catch') list.push(['catch', I.t('tip.catch')]);
    ['blackhole', 'pulsar', 'wormhole', 'repulsor', 'dust', 'asteroid', 'star'].forEach(k => {
      const hz = C.hazards[k];
      if (hz && m.bodies.some(b => b.kind === k) && !(k === 'star' && ps.w === 1 && ps.i <= 3)) list.push(['hz_' + k, I.L(hz) + ': ' + (I.lang === 'en' ? hz.hen : hz.hfa)]);
    });
    if (ps.i >= 3 || ps.w > 1) list.push(['3star', I.t('tip.3star')]);
    const t = list.find(x => !tips[x[0]]); if (!t) return;
    tips[t[0]] = 1; ORB.store.touch(); coach(t[1], { top: 150, ms: 5200 });
  }

  ORB.play = play;
})(typeof window !== 'undefined' ? window : globalThis);
