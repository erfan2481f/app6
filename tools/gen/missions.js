/* اوربیگامی — tools/gen/missions.js : مولد الگوریتمیِ مأموریت‌ها (فقط زمانِ بیلد/تست؛ داخلِ APK نمی‌رود)
   خط تولید: بذر ← چینش اجرام ← حل‌کننده‌ی brute-force (همان موتور فیزیک بازی) ← تزئین روی مسیر حل (غبار/دروازه)
            ← سنجش پایداری حل (ناحیه‌ی جذب) ← گردکردن اعداد ← راستی‌آزمایی نهایی.
   همه‌ی ۸۰ مأموریت‌ی کمپین، چالش روزانه و بانک بی‌پایان در زمان بیلد با همین مولد ساخته و در mission_cache.js ذخیره می‌شوند. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('../../www/js/core/util.js');
  const RNGm = ORB.rng || require('../../www/js/core/rng.js');
  const P = ORB.phys || require('../../www/js/game/phys.js');
  const M = {};
  const TAU = Math.PI * 2, A = P.ARENA;

  /* ---------- پارامترهای دنیاها ---------- */
  M.WORLDS = [
    { id: 1, prev: 9, tr: 52, shots: 6, tmax: 14 },
    { id: 2, prev: 6.5, tr: 46, shots: 6, tmax: 14 },
    { id: 3, prev: 5, tr: 42, shots: 5, tmax: 15 },
    { id: 4, prev: 4, tr: 38, shots: 5, tmax: 15 },
    { id: 5, prev: 3, tr: 34, shots: 4, tmax: 16 }
  ];
  M.TYPES = ['reach', 'reach', 'collect', 'reach', 'gates', 'collect', 'catch', 'gates', 'orbit', 'collect', 'catch', 'gates', 'orbit', 'combo', 'combo', 'boss'];
  M.PER_WORLD = 16;

  M.recipe = function (w, i, seed, dOverride) {
    const type = M.TYPES[i - 1];
    const d = dOverride != null ? dOverride : U.clamp((i - 1) / 15 * 0.74 + (w - 1) * 0.065, 0, 1);
    return { w, i, type, d, boss: i === 16, tut: w === 1 && i <= 2, seed: seed || ('orb|' + w + '|' + i) };
  };

  /* ---------- چینش ---------- */
  function add(m, b) { m.bodies.push(b); return m.bodies.length - 1; }
  function syncXY(m) { const t = [0, 0]; for (let i = 0; i < m.bodies.length; i++) { const b = m.bodies[i]; if (b.rail) { P.posAt(m, i, 0, t); b.x = t[0]; b.y = t[1]; } } }
  const clampX = x => U.clamp(x, 120, 880);
  /** بیشینه‌ی شعاعی که مدار هنوز داخل میدان می‌ماند؛ اگر از کمینه کمتر بود 0 (مدار را بیانداز) */
  function orbitFit(cx, cy, want, min, margin) {
    const mx = Math.min(cx - margin, A.w - cx - margin, cy - margin, A.h - cy - margin);
    return mx < min ? 0 : Math.min(want, mx);
  }

  function ctxFor(hx, hy, tx, ty) {
    const dx = tx - hx, dy = ty - hy, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    return { hx, hy, tx, ty, ux, uy, nx, ny, len, at: (f, off) => ({ x: clampX(hx + dx * f + nx * off), y: hy + dy * f + ny * off }) };
  }
  function freeSpot(m, R, x0, x1, y0, y1, rad, pad) {
    for (let t = 0; t < 60; t++) {
      const x = R.range(x0, x1), y = R.range(y0, y1); let ok = true;
      for (let j = 0; j < m.bodies.length && ok; j++) { const b = m.bodies[j]; if (b.kind === 'dust') continue; if (Math.hypot(x - b.x, y - b.y) < b.r + rad + pad) ok = false; }
      if (ok) return { x, y };
    }
    return null;
  }
  function statics(m, R, n, c, rmin, rmax, mu) {
    for (let k = 0; k < n; k++) {
      const r = R.range(rmin, rmax), p = freeSpot(m, R, 140, 860, Math.min(c.ty + 140, 700), c.hy - 230, r, 55);
      if (p) add(m, { kind: 'asteroid', x: p.x, y: p.y, r, mu: mu || R.range(3e5, 8e5) });
    }
  }
  function dustCloud(m, R, c, n) {
    for (let k = 0; k < n; k++) {
      const p = c.at(R.range(.3, .8), R.sign() * R.range(0, 150)), r = R.range(75, 105);
      add(m, { kind: 'dust', x: p.x, y: p.y, r, mu: 0, k: +R.range(1.5, 2.3).toFixed(2) });
    }
  }

  function pcW1(m, R, rc, c) {
    const mu = R.range(8.5e6, 1.1e7), r = R.range(50, 58);
    const off = R.sign() * (rc.tut ? R.range(150, 220) : R.range(40, 170)), p = c.at(rc.tut ? R.range(.5, .6) : R.range(.38, .62), off);
    add(m, { kind: 'star', x: p.x, y: p.y, r, mu, eps: r * .55 });
    const np = rc.boss ? 3 : rc.i <= 2 ? 0 : rc.i < 8 ? 1 : 2;
    let prev = r + 120;
    for (let k = 0; k < np; k++) {
      const want = prev + R.range(100, 125) + (k === 0 ? R.range(0, 40) : 0), Rk = orbitFit(p.x, p.y, want, r + 150, 70);
      if (!Rk) break; prev = Rk;
      const w = R.sign() * Math.sqrt(mu / (Rk * Rk * Rk)) * R.range(.55, .9);
      const pi = add(m, { kind: 'planet', x: p.x + Rk, y: p.y, r: R.range(24, 32), mu: R.range(1.8e6, 3.0e6), rail: { cx: p.x, cy: p.y, R: Rk, w, ph: R.range(0, TAU), pi: -1 } });
      if (rc.i >= 8 && k === 0 && R.chance(.65)) add(m, { kind: 'moon', x: 0, y: 0, r: 10, mu: 3e5, rail: { cx: 0, cy: 0, R: R.range(62, 78), w: R.sign() * R.range(1.5, 2.3), ph: R.range(0, TAU), pi } });
    }
  }
  function pcW2(m, R, rc, c) {
    const hasStar = rc.i % 2 === 0 || rc.boss || R.chance(.4);
    let cx, cy;
    if (hasStar) { const r = R.range(42, 48), p = c.at(R.range(.4, .6), R.sign() * R.range(30, 150)); add(m, { kind: 'star', x: p.x, y: p.y, r, mu: R.range(6e6, 8e6), eps: r * .55 }); cx = p.x; cy = p.y; }
    else { const p = c.at(R.range(.45, .55), R.sign() * R.range(0, 90)); cx = p.x; cy = p.y; }
    if (rc.i >= 3 && (rc.i % 3 !== 0 || rc.boss)) {
      const cnt = R.int(6, 8), Rb = orbitFit(cx, cy, (hasStar ? 190 : 150) + R.range(0, 70), hasStar ? 170 : 120, 60), w = R.sign() * R.range(.3, .55), ph0 = R.range(0, TAU);
      for (let k = 0; Rb && k < cnt; k++) add(m, { kind: 'asteroid', x: 0, y: 0, r: R.range(9, 13), mu: 2.5e5, rail: { cx, cy, R: Rb + R.range(-12, 12), w, ph: ph0 + k * TAU / cnt + R.range(-.12, .12), pi: -1 } });
    }
    statics(m, R, R.int(2, 3 + Math.floor(rc.d * 4)), c, 12, 22);
    if (rc.i >= 2) dustCloud(m, R, c, R.int(1, 2));
  }
  function pcW3(m, R, rc, c) {
    const p = c.at(R.range(.4, .6), R.sign() * R.range(0, 110)), Rb = R.range(105, 140), w = R.sign() * R.range(.6, .9), ph = R.range(0, TAU), mu = R.range(5.2e6, 6.4e6), r = R.range(40, 46);
    add(m, { kind: 'star', x: p.x, y: p.y, r, mu, eps: r * .55, rail: { cx: p.x, cy: p.y, R: Rb, w, ph, pi: -1 } });
    add(m, { kind: 'star', x: p.x, y: p.y, r: r * R.range(.85, 1), mu: mu * R.range(.8, 1), eps: r * .5, rail: { cx: p.x, cy: p.y, R: Rb, w, ph: ph + Math.PI, pi: -1 } });
    const Rp = orbitFit(p.x, p.y, Rb + r + 150 + R.range(0, 80), Rb + r + 120, 60);
    if (rc.i >= 4 && Rp && R.chance(.7)) add(m, { kind: 'planet', x: 0, y: 0, r: R.range(22, 28), mu: 2e6, rail: { cx: p.x, cy: p.y, R: Rp, w: R.sign() * R.range(.25, .38), ph: R.range(0, TAU), pi: -1 } });
    statics(m, R, R.int(0, 2 + Math.floor(rc.d * 2)), c, 12, 20);
    if (rc.i >= 6 && R.chance(.5)) dustCloud(m, R, c, 1);
  }
  function pcW4(m, R, rc, c) {
    const off = R.sign() * R.range(30, 140), p = c.at(R.range(.42, .58), off);
    add(m, { kind: 'blackhole', x: p.x, y: p.y, r: 30, mu: R.range(1.5e7, 1.9e7), eps: 12 });
    if (rc.i >= 5 || rc.boss) {
      const q = c.at(R.range(.25, .75), -Math.sign(off) * R.range(190, 300));
      add(m, { kind: 'pulsar', x: q.x, y: q.y, r: 14, mu: 3e6, eps: 14, beam: { len: R.range(330, 430), half: R.range(.06, .09), w: R.sign() * R.range(.8, 1.4), ph: R.range(0, TAU) } });
    }
    statics(m, R, R.int(2, 3 + Math.floor(rc.d * 2)), c, 12, 20);
    if (rc.i >= 3 && R.chance(.5)) dustCloud(m, R, c, 1);
  }
  function pcW5(m, R, rc, c) {
    if (rc.i % 2 === 0) { const r = R.range(44, 50), p = c.at(R.range(.45, .6), R.sign() * R.range(40, 150)); add(m, { kind: 'star', x: p.x, y: p.y, r, mu: R.range(8e6, 9.5e6), eps: r * .55 }); }
    else { const p = c.at(R.range(.45, .6), R.sign() * R.range(40, 150)); add(m, { kind: 'blackhole', x: p.x, y: p.y, r: 30, mu: R.range(1.4e7, 1.8e7), eps: 12 }); }
    const padX = c.hx, padY = c.hy - 44;
    for (let t = 0; t < 10; t++) {
      const E = c.at(R.range(.26, .42), R.sign() * R.range(60, 220)), ex = E.x - padX, ey = E.y - padY, el = Math.hypot(ex, ey), dist = R.range(220, 420);
      const X = { x: c.tx - ex / el * dist, y: c.ty - ey / el * dist };
      if (X.x < 140 || X.x > 860 || X.y < 160 || X.y > E.y - 200) continue;
      const a = add(m, { kind: 'wormhole', x: E.x, y: E.y, r: 28, mu: 0 }), b = add(m, { kind: 'wormhole', x: X.x, y: X.y, r: 28, mu: 0 });
      m.bodies[a].pair = b; m.bodies[b].pair = a; break;
    }
    const nr = R.int(1, rc.boss ? 3 : 2);
    for (let k = 0; k < nr; k++) { const p = freeSpot(m, R, 150, 850, Math.min(c.ty + 160, 800), c.hy - 260, 26, 90); if (p) add(m, { kind: 'repulsor', x: p.x, y: p.y, r: 26, mu: -R.range(4e6, 7e6), eps: 22 }); }
    if (rc.i >= 8 || rc.boss) {
      const q = freeSpot(m, R, 160, 840, 500, 1100, 14, 120);
      if (q) add(m, { kind: 'pulsar', x: q.x, y: q.y, r: 14, mu: 3e6, eps: 14, beam: { len: R.range(300, 400), half: R.range(.06, .085), w: R.sign() * R.range(.8, 1.3), ph: R.range(0, TAU) } });
    }
    if (R.chance(.6)) dustCloud(m, R, c, 1);
  }
  const PIECES = [pcW1, pcW2, pcW3, pcW4, pcW5];

  function newMission(rc, att) {
    const W = M.WORLDS[rc.w - 1];
    return { v: 1, w: rc.w, i: rc.i, type: rc.type, seed: rc.seed, att, bodies: [], obj: { tb: -1, tr: rc.tut ? W.tr + 10 : W.tr, dust: [], gates: [], dustReq: false }, probe: { vmax: 380, tmax: W.tmax, shots: W.shots, prev: W.prev }, pad: { a: -Math.PI / 2 } };
  }

  function layoutOrbit(m, R, rc) {
    const side = R.sign(), D = R.range(180, 290), mu = rc.w === 3 ? R.range(1.0e7, 1.2e7) : R.range(8.5e6, 1.2e7), r = R.range(46, 54);
    const px = side > 0 ? R.range(300, 520) : R.range(480, 700), py = R.range(760, 980), padX = px + side * D, padY = py + R.range(-30, 30);
    add(m, { kind: 'home', x: padX, y: padY + 44, r: 34, mu: 0 });
    const star = add(m, { kind: rc.w === 4 || rc.w === 5 && rc.i % 2 === 1 ? 'blackhole' : 'star', x: px, y: py, r: rc.w >= 4 ? 30 : r, mu: rc.w >= 4 ? mu * 1.5 : mu, eps: rc.w >= 4 ? 12 : r * .55 });
    m.obj.orbit = { b: star, rIn: D * .74, rOut: D * 1.32, hold: +(2.6 + rc.w * .25 + rc.d * 1.2).toFixed(2) };
    m.bodies[star].mu = m.bodies[star].kind === 'blackhole' ? mu * 1.2 : mu;
    // مزاحم‌ها در بیرون از نوار
    const out = D * 1.32 + 80, c = { hx: padX, hy: padY + 44, tx: px, ty: py - 600, at: (f, off) => ({ x: R.range(140, 860), y: R.range(240, 1300) }) };
    if (rc.i >= 13 || rc.w >= 2) {
      const np = rc.w >= 3 ? 2 : 1;
      for (let k = 0; k < np; k++) {
        const Rk = orbitFit(px, py, out + R.range(40, 160) + k * 130, out + 30, 70);
        if (!Rk) continue;
        add(m, { kind: 'planet', x: 0, y: 0, r: R.range(22, 28), mu: R.range(1.8e6, 2.6e6), rail: { cx: px, cy: py, R: Rk, w: R.sign() * Math.sqrt(mu / (Rk * Rk * Rk)) * R.range(.5, .85), ph: R.range(0, TAU), pi: -1 } });
      }
    }
    if (rc.w === 2 || rc.w === 4) statics(m, R, 2, { ty: 300, hy: padY + 44 }, 12, 18);
    if (rc.w === 4 && rc.i >= 5) {
      const q = freeSpot(m, R, 140, 860, 220, 520, 14, 80);
      if (q) add(m, { kind: 'pulsar', x: q.x, y: q.y, r: 14, mu: 3e6, eps: 14, beam: { len: 380, half: .07, w: R.sign() * 1.0, ph: R.range(0, TAU) } });
    }
    return m;
  }

  M.layout = function (rc, att) {
    const R = RNGm.make(rc.seed + '|' + att), m = newMission(rc, att), TY = rc.type;
    if (TY === 'orbit') { const mm = layoutOrbit(m, R, rc); syncXY(mm); return mm; }
    const hx = R.range(300, 700), hy = R.range(1450, 1560);
    add(m, { kind: 'home', x: hx, y: hy, r: 34, mu: 0 });
    let tx, ty;
    if (TY === 'catch') {
      const cx = R.range(380, 620), cy = R.range(470, 700), RR = R.range(170, 270);
      m.obj.tb = add(m, { kind: 'target', comet: true, x: cx + RR, y: cy, r: 24, mu: 1.0e6, eps: 20, rail: { cx, cy, R: RR, w: R.sign() * R.range(.34, .58), ph: R.range(0, TAU), pi: -1 } });
      tx = cx; ty = cy;
    } else {
      tx = R.range(230, 770); ty = R.range(190, 480);
      m.obj.tb = add(m, { kind: 'target', x: tx, y: ty, r: 30, mu: 1.2e6, eps: 24 });
    }
    PIECES[rc.w - 1](m, R, rc, ctxFor(hx, hy, tx, ty));
    syncXY(m);
    return m;
  };

  /** سلامتِ چینش: فاصله‌ها در طول زمان، مرزها، سکوی پرتاب */
  M.layoutOK = function (m) {
    const B = m.bodies, n = B.length, tmp = [0, 0], T = Math.min(m.probe.tmax, 12), pp = [];
    const pad = P.padAt(m, P.table(m, 2), 0), homeI = B.findIndex(b => b.kind === 'home');
    for (let t = 0; t <= T + 1e-9; t += 0.6) {
      pp.length = 0;
      for (let i = 0; i < n; i++) { P.posAt(m, i, t, tmp); pp.push([tmp[0], tmp[1]]); }
      for (let i = 0; i < n; i++) {
        const bi = B[i], pi = pp[i];
        if (bi.kind !== 'dust' && (pi[0] < bi.r + 20 || pi[0] > A.w - bi.r - 20 || pi[1] < bi.r + 20 || pi[1] > A.h - bi.r - 20)) return false;
        if (t <= 1.3 && i !== homeI && (bi.kind !== 'dust' && bi.kind !== 'target') && Math.hypot(pi[0] - pad[0], pi[1] - pad[1]) < bi.r + 95) return false;
        for (let j = i + 1; j < n; j++) {
          const bj = B[j]; if (bi.kind === 'dust' || bj.kind === 'dust') continue;
          if ((bi.rail && bi.rail.pi === j) || (bj.rail && bj.rail.pi === i)) continue;
          if (bi.kind === 'star' && bj.kind === 'star' && bi.rail && bj.rail) continue;   // دوتایی‌ها همدیگر را قطع نمی‌کنند
          const minD = bi.r + bj.r + (bi.kind === 'asteroid' && bj.kind === 'asteroid' ? 12 : 34);
          if (Math.hypot(pi[0] - pp[j][0], pi[1] - pp[j][1]) < minD) return false;
        }
      }
    }
    return true;
  };

  /* ---------- حل‌کننده (قابل تکه‌تکه‌شدن با yield) ---------- */
  const DA = U.rad(0.4), DP = 0.008;
  function* solveGen(m, o) {
    o = o || {};
    const tab = P.table(m, m.probe.tmax), NA = o.na || 79, NP = o.np || 17, pLo = o.pLo || 0.12, aMin = P.ANG_MIN, aMax = P.ANG_MAX, succ = [];
    let total = 0;
    for (let ia = 0; ia < NA; ia++) {
      const a = aMin + (aMax - aMin) * ia / (NA - 1);
      for (let ip = 0; ip < NP; ip++) {
        const p = pLo + (1 - pLo) * ip / (NP - 1); total++;
        if (P.run(m, tab, a, p).st.success) succ.push([a, p]);
      }
      if ((ia & 7) === 7) yield 0;
    }
    const res = { ok: false, frac: succ.length / total, nsucc: succ.length, total };
    if (!succ.length) return res;
    const cands = [], step = Math.max(1, Math.floor(succ.length / (o.ncand || 18)));
    for (let i = 0; i < succ.length && cands.length < (o.ncand || 18); i += step) cands.push(succ[i]);
    const infos = [], dd = o.d != null ? o.d : .5, iMin = o.iMin || 0;
    for (let ci = 0; ci < cands.length; ci++) {
      const a0 = cands[ci][0], p0 = cands[ci][1], g = [];
      for (let ja = -5; ja <= 5; ja++) {
        const row = [];
        for (let jp = -5; jp <= 5; jp++) {
          const a = a0 + ja * DA, p = p0 + jp * DP;
          row.push(a >= aMin && a <= aMax && p > 0.03 && p <= 1.0 && P.run(m, tab, a, p).st.success ? 1 : 0);
        }
        g.push(row);
      }
      let cells = 0, bs = -1, bi = 0, bj = 0;
      for (let ja = 0; ja < 11; ja++) for (let jp = 0; jp < 11; jp++) if (g[ja][jp]) {
        cells++; let s = 0;
        for (let x = Math.max(0, ja - 2); x <= Math.min(10, ja + 2); x++) for (let y = Math.max(0, jp - 2); y <= Math.min(10, jp + 2); y++) s += g[x][y];
        if (s > bs) { bs = s; bi = ja; bj = jp; }
      }
      const sa = a0 + (bi - 5) * DA, sp = p0 + (bj - 5) * DP, rr = P.run(m, tab, sa, sp).st;
      infos.push({ interior: bs, cells, a: sa, p: sp, tf: rr.t, turn: rr.turn });
      yield 0;
    }
    // انتخاب: بین حل‌های به‌اندازه‌ی کافی پایدار، آسان‌ها کوتاه و ساده، سخت‌ها پرپیچ‌وخم
    let pool = infos.filter(x => x.interior >= iMin); if (!pool.length) pool = infos;
    let best = null;
    for (let k = 0; k < pool.length; k++) {
      const x = pool[k], sc = x.interior - (1 - dd) * (x.tf * 1.5 + x.turn * 2.5) + dd * Math.min(x.turn, 6) * 0.8;
      if (!best || sc > best.sc) best = { sc, x };
    }
    const bx = best.x;
    res.ok = true; res.interior = bx.interior; res.cells = bx.cells; res.tf = bx.tf; res.turn = bx.turn; res.sol = { a: bx.a, p: bx.p };
    return res;
  }
  M.solveGen = solveGen;

  /** سنجش پایداریِ حل پس از تزئین (فقط شبکه‌ی ریز ۱۱×۱۱ اطراف حل) */
  function interiorAt(m, a0, p0) {
    const tab = P.table(m, m.probe.tmax); let s = 0;
    for (let ja = -2; ja <= 2; ja++) for (let jp = -2; jp <= 2; jp++) {
      const a = a0 + ja * DA, p = p0 + jp * DP;
      if (a >= P.ANG_MIN && a <= P.ANG_MAX && p > 0.03 && p <= 1 && P.run(m, tab, a, p).st.success) s++;
    }
    return s;
  }
  M.interiorAt = interiorAt;

  /* ---------- تزئین روی مسیر حل ---------- */
  function counts(rc) {
    const d = rc.d;
    switch (rc.type) {
      case 'reach': return { dust: rc.w === 1 && rc.i <= 3 ? 0 : (d > .5 ? 3 : 2), req: false, gates: 0 };
      case 'collect': return { dust: 4 + Math.round(d * 4), req: true, gates: 0 };
      case 'gates': return { dust: 2, req: false, gates: 2 + (d > .6 ? 1 : 0) };
      case 'catch': return { dust: d > .3 ? 2 : 0, req: false, gates: 0 };
      case 'orbit': return { dust: rc.w === 1 ? 0 : 3, req: false, gates: 0 };
      case 'combo': return { dust: 4, req: false, gates: 2 };
      default: return { dust: 5 + (rc.w > 3 ? 1 : 0), req: true, gates: 2 };   // boss
    }
  }
  function decorate(m, R, rc, sol) {
    const tab = P.table(m, m.probe.tmax), run = P.run(m, tab, sol.a, sol.p, { rec: true });
    if (!run.st.success) return null;
    const xs = run.xs, ys = run.ys, n = run.n, L = P.pathLength(xs, ys, n), cn = counts(rc), pad = P.padAt(m, tab, 0);
    const tgt = m.obj.tb >= 0 ? m.bodies[m.obj.tb] : null;
    const placed = [];
    function pointAt(s) {
      const q = P.pathAtLength(xs, ys, n, s), j = Math.min(n - 1, q.i + 3), i0 = Math.max(0, q.i - 3);
      let tx = xs[j] - xs[i0], ty = ys[j] - ys[i0]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      return { x: q.x, y: q.y, tx, ty, i: q.i };
    }
    const okSpot = (x, y, gap) => {
      if (x < 80 || x > A.w - 80 || y < 80 || y > A.h - 80) return false;
      if (Math.hypot(x - pad[0], y - pad[1]) < 90) return false;
      if (tgt) { const tp = [0, 0]; P.posAt(m, m.obj.tb, run.st.t, tp); if (Math.hypot(x - tp[0], y - tp[1]) < m.obj.tr + 30) return false; }
      for (let k = 0; k < placed.length; k++) if (Math.hypot(x - placed[k][0], y - placed[k][1]) < gap) return false;
      return true;
    };
    const total = cn.dust + cn.gates;
    if (total > 0) {
      // ترتیب مکانی: دروازه‌ها و غبارها در نقاط تقریباً هم‌فاصله با جابه‌جایی تصادفی
      const slots = []; for (let k = 0; k < total; k++) slots.push(0.12 + 0.76 * (k + .5) / total);
      const kinds = []; for (let k = 0; k < cn.dust; k++) kinds.push('d'); for (let k = 0; k < cn.gates; k++) kinds.push('g');
      const order = R.shuffle(kinds);
      const dust = [], gates = [];
      for (let k = 0; k < total; k++) {
        let ok = false;
        for (let tr = 0; tr < 14 && !ok; tr++) {
          const s = L * (slots[k] + R.range(-.035, .035)), p = pointAt(s);
          const off = order[k] === 'd' ? R.range(-12, 12) : 0, x = p.x - p.ty * off, y = p.y + p.tx * off;
          if (!okSpot(x, y, order[k] === 'd' ? 66 : 80)) continue;
          placed.push([x, y]); ok = true;
          if (order[k] === 'd') dust.push({ x, y, s });
          else gates.push({ x: p.x, y: p.y, nx: p.tx, ny: p.ty, hw: +(58 - rc.d * 12).toFixed(1), s });
        }
        if (!ok && order[k] === 'g') return null;      // دروازه‌ی لازم جا نشد
      }
      if (cn.req && dust.length < cn.dust) return null;
      dust.sort((a, b) => a.s - b.s); gates.sort((a, b) => a.s - b.s);
      m.obj.dust = dust.map(d => ({ x: d.x, y: d.y })); m.obj.gates = gates.map(g => ({ x: g.x, y: g.y, nx: g.nx, ny: g.ny, hw: g.hw }));
      m.obj.dustReq = !!cn.req && dust.length > 0;
    }
    m.meta = { turn: +run.st.turn.toFixed(3), tf: +run.st.t.toFixed(2), len: Math.round(L), gap: Math.round(run.st.minGap), maxSp: Math.round(run.st.maxSp) };
    return run;
  }

  /* ---------- گردکردن اعداد (حجم کم) ---------- */
  const KEY4 = { w: 1, ph: 1, half: 1, nx: 1, ny: 1 };
  function quant(o, key) {
    if (typeof o === 'number') return key === 'mu' ? Math.round(o) : KEY4[key] ? Math.round(o * 1e4) / 1e4 : Math.round(o * 100) / 100;
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) o[i] = quant(o[i], key); return o; }
    if (o && typeof o === 'object') { for (const k in o) o[k] = quant(o[k], k); return o; }
    return o;
  }
  M.quantize = quant;

  /* ---------- پذیرش ---------- */
  M.iMinFor = rc => (rc.tut ? 15 : Math.round(13 - 5 * rc.d));
  M.accept = function (rc, res, m) {
    const d = rc.d;
    const cap = 1 + (5 - rc.w) * 0.3;   // دنیاهای ساده‌تر ظرفیتِ سختیِ کمتری دارند
    const fMin = 0.035 * Math.pow(1 - d, 2.4) + 0.0018, fMax = rc.tut ? 1 : (0.12 * Math.pow(1 - d, 1.6) + 0.012) * cap;
    if (res.frac < fMin) return 'fracLow';
    if (res.frac > fMax) return 'fracHigh';
    if (res.interior < M.iMinFor(rc)) return 'inter';
    if (rc.type !== 'orbit' && res.tf > U.lerp(6.5, 13, d)) return 'tf';
    return true;
  };

  /** مولد کامل (یک مأموریت). خروجی نهایی: {ok, m, att, res, tries} */
  function* generateGen(rc, opts) {
    opts = opts || {}; const maxAtt = opts.maxAtt || 90; let tries = 0;
    const fails = { layout: 0, nosol: 0, fracLow: 0, fracHigh: 0, inter: 0, tf: 0, deco: 0, turn: 0, verify: 0, int2: 0 };
    for (let att = opts.att0 || 0; att < maxAtt; att++) {
      tries++;
      const m = M.layout(rc, att);
      if (!M.layoutOK(m)) { fails.layout++; continue; }
      const res = yield* solveGen(m, Object.assign({ d: rc.d, iMin: M.iMinFor(rc), ncand: rc.tut ? 30 : 22 }, opts.solver));
      if (!res.ok) { fails.nosol++; continue; }
      const why = M.accept(rc, res, m);
      if (why !== true) { fails[why]++; continue; }
      const R = RNGm.make(rc.seed + '|d|' + att);
      const run = decorate(m, R, rc, res.sol);
      if (!run) { fails.deco++; continue; }
      // کمینه‌ی پیچ مسیر: گرانش باید دیده شود
      const minTurn = rc.tut ? .1 : rc.type === 'orbit' ? 1.2 : .38;
      if (m.meta.turn < minTurn) { fails.turn++; continue; }
      m.sol = { a: res.sol.a, p: res.sol.p };
      quant(m); P.invalidate(m);
      m.sol.a = Math.round(m.sol.a * 1e4) / 1e4; m.sol.p = Math.round(m.sol.p * 1e4) / 1e4;
      const v = M.verify(m);
      if (!v.ok) { fails.verify++; continue; }
      const interior = interiorAt(m, m.sol.a, m.sol.p);
      if (interior < (rc.tut ? 15 : 10)) { fails.int2++; continue; }
      m.meta.frac = +res.frac.toFixed(4); m.meta.int = interior; m.meta.att = att;
      return { ok: true, m, att, res, tries, interior, fails };
    }
    return { ok: false, tries, fails };
  }
  M.generateGen = generateGen;

  M.runSync = function (gen) { let r = gen.next(); while (!r.done) r = gen.next(); return r.value; };
  /** اجرای ناهمزمان با بودجه‌ی زمانی برای هر تکه (نمایش انیمیشن «تا کردن کاغذ») */
  M.runAsync = function (gen, cb, budgetMs) {
    budgetMs = budgetMs || 10;
    (function slice() {
      const t0 = Date.now(); let r;
      do { r = gen.next(); } while (!r.done && Date.now() - t0 < budgetMs);
      if (r.done) cb(r.value); else setTimeout(slice, 0);
    })();
  };
  M.generate = function (rc, opts) { return M.runSync(generateGen(rc, opts)); };

  /** راستی‌آزمایی: اجرای حل ذخیره‌شده؛ باید با همه‌ی ستاره‌ریزه‌ها و پرتاب اول، سه ستاره بدهد. */
  M.verify = function (m) {
    P.invalidate(m);
    const tab = P.table(m, m.probe.tmax), r = P.run(m, tab, m.sol.a, m.sol.p), st = r.st;
    const stars = P.starsFor(m, st.success, st.nd, 1);
    return { ok: st.success && stars === 3, success: st.success, stars, tf: st.t, nd: st.nd, gate: st.gate, reason: st.reason };
  };

  /** عنوانِ نوع مأموریت (برای رابط) */
  M.typeKey = m => m.type;

  ORB.missions = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
