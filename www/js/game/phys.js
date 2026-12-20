/* اوربیگامی — phys.js : موتور فیزیکِ مأموریت‌ها (ذره‌ی آزمون در میدان گرانش اجرام روی ریل).
   خالص و قطعی؛ هم در بازی و هم در حل‌کننده/تست‌های node استفاده می‌شود.
   قرارداد: اندیس والدِ ریل همیشه کوچک‌تر از اندیس فرزند است. جرمِ 0 = «خانه». */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const P = {};
  const DT = 1 / 60;
  P.DT = DT;
  P.ARENA = { w: 1000, h: 1700 };
  P.PROBE_R = 5;
  P.DUST_R = 26;
  P.ANG_MIN = -Math.PI + 0.2;   // پایین‌ترین زاویه‌ی مجازِ پرتاب (چپ)
  P.ANG_MAX = -0.2;             // (راست)
  P.HOME_GRACE = 0.6;           // ثانیه‌ی مصونیت از برخورد با خانه
  const HZ = { NONE: 0, BURN: 1, CRASH: 2, ABSORB: 3, PORTAL: 4, DRAG: 6 };
  P.HZ = HZ;
  const KIND_HZ = { star: HZ.BURN, planet: HZ.CRASH, home: HZ.CRASH, moon: HZ.CRASH, asteroid: HZ.CRASH, repulsor: HZ.CRASH, pulsar: HZ.CRASH, blackhole: HZ.ABSORB, wormhole: HZ.PORTAL, dust: HZ.DRAG, target: HZ.NONE };
  const REASONS = { 1: 'burn', 2: 'crash', 3: 'absorb' };
  const COMPILED = new WeakMap(), TABLES = new WeakMap();

  function compile(m) {
    let c = COMPILED.get(m); if (c) return c;
    const B = m.bodies, n = B.length;
    c = { n, hz: new Uint8Array(n), r: new Float64Array(n), mu: new Float64Array(n), eps2: new Float64Array(n), mi: [], solid: [], portals: [], beams: [], drags: [], pair: new Int16Array(n).fill(-1), home: -1 };
    for (let i = 0; i < n; i++) {
      const b = B[i];
      c.hz[i] = KIND_HZ[b.kind] != null ? KIND_HZ[b.kind] : 0;
      c.r[i] = b.r || 0; c.mu[i] = b.mu || 0;
      const e = b.eps != null ? b.eps : Math.max(4, (b.r || 10) * .5); c.eps2[i] = e * e;
      if (c.mu[i] !== 0) c.mi.push(i);
      if (b.kind === 'home') c.home = i;
      const h = c.hz[i];
      if (h === HZ.BURN || h === HZ.CRASH || h === HZ.ABSORB) c.solid.push(i);
      if (h === HZ.PORTAL) { c.portals.push(i); c.pair[i] = b.pair != null ? b.pair : -1; }
      if (b.beam) c.beams.push(i);
      if (h === HZ.DRAG) c.drags.push(i);
    }
    c.nm = c.mi.length;
    COMPILED.set(m, c); return c;
  }
  P.compile = compile;
  P.invalidate = m => { COMPILED.delete(m); TABLES.delete(m); };

  /** موقعیت جرم i در زمان t (برای رندر و پرس‌وجوهای تکی) */
  function posAt(m, i, t, out) {
    const b = m.bodies[i], r = b.rail;
    if (!r) { out[0] = b.x; out[1] = b.y; return out; }
    let cx = r.cx, cy = r.cy;
    if (r.pi >= 0) { posAt(m, r.pi, t, out); cx = out[0]; cy = out[1]; }
    const a = r.w * t + r.ph;
    out[0] = cx + r.R * Math.cos(a); out[1] = cy + r.R * Math.sin(a); return out;
  }
  P.posAt = posAt;

  /** جدول موقعیت‌ها برای گام‌های 0..steps از لحظه‌ی k0. k0=0 کش می‌شود. reuse: جدول قبلی برای بازاستفاده از حافظه. */
  P.table = function (m, T, k0, reuse) {
    k0 = k0 || 0; T = T || m.probe.tmax;
    const n = m.bodies.length, steps = Math.ceil(T / DT) + 3;
    if (k0 === 0 && !reuse) { const ch = TABLES.get(m); if (ch && ch.steps >= steps) return ch; }
    const need = steps * n * 2;
    const pos = reuse && reuse.pos.length >= need ? reuse.pos : new Float64Array(need);
    const B = m.bodies;
    for (let k = 0; k < steps; k++) {
      const t = (k0 + k) * DT, base = k * n * 2;
      for (let i = 0; i < n; i++) {
        const b = B[i], r = b.rail, o = base + i * 2;
        if (!r) { pos[o] = b.x; pos[o + 1] = b.y; continue; }
        let cx = r.cx, cy = r.cy;
        if (r.pi >= 0) { cx = pos[base + r.pi * 2]; cy = pos[base + r.pi * 2 + 1]; }
        const a = r.w * t + r.ph;
        pos[o] = cx + r.R * Math.cos(a); pos[o + 1] = cy + r.R * Math.sin(a);
      }
    }
    const tab = { k0, steps, n, pos };
    if (k0 === 0 && !reuse) TABLES.set(m, tab);
    return tab;
  };

  function accelAt(c, tab, k, x, y, out) {
    const o = k * c.n * 2, pos = tab.pos; let ax = 0, ay = 0;
    for (let q = 0; q < c.nm; q++) {
      const i = c.mi[q], bx = pos[o + i * 2] - x, by = pos[o + i * 2 + 1] - y, d2 = bx * bx + by * by + c.eps2[i], inv = c.mu[i] / (d2 * Math.sqrt(d2));
      ax += bx * inv; ay += by * inv;
    }
    out[0] = ax; out[1] = ay;
  }
  const _a = [0, 0];

  /** موقعیت سکوی پرتاب (بالای خانه) در لحظه‌ی k از جدول */
  P.padAt = function (m, tab, k, out) {
    const c = compile(m), o = (k * c.n + c.home) * 2, pa = (m.pad && m.pad.a != null) ? m.pad.a : -Math.PI / 2, d = c.r[c.home] + 10;
    out = out || [0, 0]; out[0] = tab.pos[o] + Math.cos(pa) * d; out[1] = tab.pos[o + 1] + Math.sin(pa) * d; return out;
  };

  P.newState = function (m) {
    const nd = (m.obj.dust || []).length;
    return { k: 0, t: 0, x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, alive: true, done: false, success: false, reason: '', hit: -1,
      dust: new Uint8Array(nd), nd: 0, gate: 0, orbitT: 0, cd: 0, dist: 0, nudges: 0, portals: 0, minGap: 1e9, turn: 0, hdg: 0, ev: null, tease: 0, magnet: 1, maxSp: 0 };
  };

  /** پرتاب: زاویه (رادیان، y رو به پایین)، توان 0..1 */
  P.launch = function (m, tab, ang, pow) {
    const st = P.newState(m), c = compile(m), v = pow * m.probe.vmax, p = P.padAt(m, tab, 0);
    st.x = p[0]; st.y = p[1]; st.vx = Math.cos(ang) * v; st.vy = Math.sin(ang) * v; st.hdg = ang;
    accelAt(c, tab, 0, st.x, st.y, _a); st.ax = _a[0]; st.ay = _a[1];
    return st;
  };

  function segD2(ox, oy, x, y, cx, cy) {
    const dx = x - ox, dy = y - oy, l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((cx - ox) * dx + (cy - oy) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ox + dx * t - cx, py = oy + dy * t - cy; return px * px + py * py;
  }
  function wrapA(a) { while (a > Math.PI) a -= 6.283185307179586; while (a < -Math.PI) a += 6.283185307179586; return a; }

  /** یک گام DT. نتیجه در st؛ st.ev رویدادِ این گام (برای صدا/ذرات). */
  P.step = function (m, tab, st) {
    if (!st.alive || st.done) return st;
    const c = compile(m), n = c.n, pos = tab.pos, k = st.k, o1 = (k + 1) * n * 2, obj = m.obj, PR = P.PROBE_R;
    st.ev = null;
    let vx = st.vx + st.ax * DT * .5, vy = st.vy + st.ay * DT * .5;
    const ox = st.x, oy = st.y;
    let x = ox + vx * DT, y = oy + vy * DT;
    /* کرم‌چاله */
    if (st.cd > 0) st.cd -= DT;
    else for (let q = 0; q < c.portals.length; q++) {
      const i = c.portals[q], bx = pos[o1 + i * 2], by = pos[o1 + i * 2 + 1];
      if (c.pair[i] >= 0 && segD2(ox, oy, x, y, bx, by) < (c.r[i] + PR) * (c.r[i] + PR)) {
        const j = c.pair[i], jx = pos[o1 + j * 2], jy = pos[o1 + j * 2 + 1], sp = Math.hypot(vx, vy) || 1, ex = vx / sp, ey = vy / sp;
        x = jx + ex * (c.r[j] + PR + 5); y = jy + ey * (c.r[j] + PR + 5); st.cd = .5; st.portals++; st.ev = { t: 'portal', x, y, fx: bx, fy: by }; break;
      }
    }
    accelAt(c, tab, k + 1, x, y, _a);
    vx += _a[0] * DT * .5; vy += _a[1] * DT * .5;
    /* ابر غبار: ترمز */
    for (let q = 0; q < c.drags.length; q++) {
      const i = c.drags[q], bx = pos[o1 + i * 2] - x, by = pos[o1 + i * 2 + 1] - y;
      if (bx * bx + by * by < c.r[i] * c.r[i]) { const f = Math.exp(-(m.bodies[i].k || 1.6) * DT); vx *= f; vy *= f; }
    }
    st.dist += Math.hypot(x - ox, y - oy);
    const ph = Math.atan2(vy, vx); st.turn += Math.abs(wrapA(ph - st.hdg)); st.hdg = ph;
    const sp2 = Math.hypot(vx, vy); if (sp2 > st.maxSp) st.maxSp = sp2;
    st.x = x; st.y = y; st.vx = vx; st.vy = vy; st.ax = _a[0]; st.ay = _a[1]; st.k = k + 1; st.t = st.k * DT;
    const t = st.t, tAbs = (tab.k0 + st.k) * DT;
    /* برخورد با اجرام جامد */
    for (let q = 0; q < c.solid.length; q++) {
      const i = c.solid[q];
      if (i === c.home && t < P.HOME_GRACE) continue;
      const bx = pos[o1 + i * 2], by = pos[o1 + i * 2 + 1], d2 = segD2(ox, oy, x, y, bx, by), rr = c.r[i] + PR;
      if (d2 < rr * rr) { st.alive = false; st.reason = REASONS[c.hz[i]]; st.hit = i; st.ev = { t: 'die', why: st.reason, x, y, i }; return st; }
      const gap = Math.sqrt(d2) - c.r[i]; if (gap < st.minGap) st.minGap = gap;
    }
    /* تپ‌اختر: پرتوی چرخان (دوسویه) */
    for (let q = 0; q < c.beams.length; q++) {
      const i = c.beams[q], b = m.bodies[i].beam, bx = pos[o1 + i * 2], by = pos[o1 + i * 2 + 1], dx = x - bx, dy = y - by, d = Math.hypot(dx, dy);
      if (d > c.r[i] && d < b.len) {
        const phi = Math.atan2(dy, dx), th = b.ph + b.w * tAbs;
        if (Math.abs(wrapA(phi - th)) < b.half || Math.abs(wrapA(phi - th - Math.PI)) < b.half) { st.alive = false; st.reason = 'beam'; st.hit = i; st.ev = { t: 'die', why: 'beam', x, y, i }; return st; }
      }
    }
    /* خارج از میدان */
    if (x < -260 || x > P.ARENA.w + 260 || y < -260 || y > P.ARENA.h + 260) { st.alive = false; st.reason = 'lost'; st.ev = { t: 'die', why: 'lost', x, y, i: -1 }; return st; }
    /* ستاره‌ریزه‌ها */
    const dust = obj.dust;
    if (dust && dust.length) {
      const pr = st.magnet * P.DUST_R, pr2 = pr * pr;
      for (let j = 0; j < dust.length; j++) if (!st.dust[j]) {
        const dx = dust[j].x - x, dy = dust[j].y - y;
        if (dx * dx + dy * dy < pr2 || segD2(ox, oy, x, y, dust[j].x, dust[j].y) < pr2) { st.dust[j] = 1; st.nd++; st.ev = st.ev || { t: 'dust', j, x: dust[j].x, y: dust[j].y }; }
      }
    }
    /* دروازه‌ها (به ترتیب) */
    const gates = obj.gates;
    if (gates && st.gate < gates.length) {
      const g = gates[st.gate], s0 = (ox - g.x) * g.nx + (oy - g.y) * g.ny, s1 = (x - g.x) * g.nx + (y - g.y) * g.ny;
      if (s0 * s1 <= 0 && s0 !== s1) {
        const f = s0 / (s0 - s1), qx = ox + (x - ox) * f, qy = oy + (y - oy) * f, u = (qx - g.x) * (-g.ny) + (qy - g.y) * g.nx;
        if (Math.abs(u) <= g.hw) { st.gate++; st.ev = st.ev || { t: 'gate', j: st.gate - 1, x: qx, y: qy }; }
      }
    }
    /* نوار مداری */
    if (obj.orbit) {
      const ob = obj.orbit, bx = pos[o1 + ob.b * 2], by = pos[o1 + ob.b * 2 + 1], d = Math.hypot(x - bx, y - by);
      if (d >= ob.rIn && d <= ob.rOut) st.orbitT += DT; else st.orbitT = Math.max(0, st.orbitT - DT * 1.5);
      if (st.orbitT >= ob.hold && st.gate >= (gates ? gates.length : 0) && (!obj.dustReq || st.nd >= dust.length)) { st.done = st.success = true; st.ev = { t: 'win', x, y }; return st; }
    }
    /* هدف */
    if (obj.tb >= 0) {
      const bx = pos[o1 + obj.tb * 2], by = pos[o1 + obj.tb * 2 + 1];
      if (st.tease > 0) st.tease -= DT;
      if (segD2(ox, oy, x, y, bx, by) < obj.tr * obj.tr) {
        const needG = gates ? gates.length : 0, needD = obj.dustReq ? (dust ? dust.length : 0) : 0;
        if (st.gate >= needG && st.nd >= needD) { st.done = st.success = true; st.ev = { t: 'win', x, y }; return st; }
        if (st.tease <= 0) { st.tease = 1.2; st.ev = st.ev || { t: 'tease', x: bx, y: by }; }
      }
    }
    if (t >= m.probe.tmax) { st.alive = false; st.reason = 'timeout'; st.ev = { t: 'die', why: 'timeout', x, y, i: -1 }; }
    return st;
  };

  /** ضربه‌ی کمکی: شتاب/ترمز (روی راستای سرعت) */
  P.nudge = function (m, tab, st, kind, power) {
    if (!st.alive || st.done) return false;
    const c = compile(m), sp = Math.hypot(st.vx, st.vy) || 1, s = (kind === 'brake' ? -1 : 1) * (power || 55);
    st.vx += st.vx / sp * s; st.vy += st.vy / sp * s;
    accelAt(c, tab, st.k, st.x, st.y, _a); st.ax = _a[0]; st.ay = _a[1]; st.nudges++; return true;
  };

  /** اجرای کامل (برای حل‌کننده، پیش‌نمایش و تست). opts: {T, rec, every, magnet, onStep} */
  P.run = function (m, tab, ang, pow, opts) {
    opts = opts || {};
    const T = Math.min(opts.T || m.probe.tmax, m.probe.tmax), maxK = Math.floor(T / DT);
    const st = P.launch(m, tab, ang, pow); st.magnet = opts.magnet || 1;
    let xs = null, ys = null, cnt = 0;
    if (opts.rec) { xs = new Float32Array(maxK + 2); ys = new Float32Array(maxK + 2); xs[0] = st.x; ys[0] = st.y; cnt = 1; }
    const every = opts.every || 1;
    while (st.alive && !st.done && st.k < maxK) {
      P.step(m, tab, st);
      if (xs && (st.k % every === 0 || !st.alive || st.done)) { xs[cnt] = st.x; ys[cnt] = st.y; cnt++; }
      if (opts.onStep) opts.onStep(st);
    }
    return { st, xs, ys, n: cnt, ended: !st.alive || st.done };
  };

  /** ستاره‌ها (هدف‌محورِ مستقل): ★۱ تکمیل · ★۲ همه‌ی ستاره‌ریزه‌ها (بدون ستاره‌ریزه: ≤۳ پرتاب) · ★۳ ≤۲ پرتاب */
  P.starsFor = function (m, success, dustGot, launches) {
    if (!success) return 0;
    const nd = (m.obj.dust || []).length, g2 = nd > 0 ? dustGot >= nd : launches <= 3, g3 = launches <= 2;
    return 1 + (g2 ? 1 : 0) + (g3 ? 1 : 0);
  };

  P.pathAtLength = function (xs, ys, n, s) {
    let acc = 0;
    for (let i = 1; i < n; i++) {
      const d = Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
      if (acc + d >= s) { const f = d > 0 ? (s - acc) / d : 0; return { x: xs[i - 1] + (xs[i] - xs[i - 1]) * f, y: ys[i - 1] + (ys[i] - ys[i - 1]) * f, i }; }
      acc += d;
    }
    return { x: xs[n - 1], y: ys[n - 1], i: n - 1 };
  };
  P.pathLength = function (xs, ys, n) { let s = 0; for (let i = 1; i < n; i++) s += Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]); return s; };

  ORB.phys = P;
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
