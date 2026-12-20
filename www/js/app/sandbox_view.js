/* اوربیگامی — sandbox_view.js : نمایشگرِ ساندباکس (دوربین، رسمِ اجرام، ردها، افکت‌ها). فقط نقاشی؛ منطق در game/nbody.js */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, C = ORB.content, N = ORB.nbody;
  const TAU = Math.PI * 2;
  const PAL = ['#d9694a', '#7fb2e0', '#c9a27a', '#3fa796', '#e58f9e', '#b59bff', '#f2b33d'];
  const MINR = { star: 6, planet: 3.4, moon: 2.5, comet: 2.3, dwarf: 4, neutron: 4, blue: 8, blackhole: 4.5 };
  const TRAIL_MAX = 220;

  function starCols(b) {
    if (b.kind === 'dwarf') return ['#f4f9ff', '#bcd6ff'];
    if (b.kind === 'neutron') return ['#e6fdff', '#6fe3ff'];
    if (b.kind === 'blue') return ['#d8ecff', '#5aa8ff'];
    if (b.m < 600) return ['#ffb875', '#ff8a3d'];
    if (b.m < 1400) return ['#ffe9a0', '#ffc24a'];
    if (b.m < 2400) return ['#fff8e2', '#ffe9a8'];
    return ['#dcefff', '#8fc4ff'];
  }
  const bodyColor = b => (N.isStar(b.kind) ? starCols(b)[1] : b.kind === 'blackhole' ? '#ffb070' : b.kind === 'comet' ? '#bfe9ff' : b.kind === 'moon' ? '#cfc8bd' : PAL[b.id % PAL.length]);

  function create(canvas) {
    const cx = canvas.getContext('2d');
    const V = { canvas, cam: { x: 0, y: 0, s: 0.5, tx: 0, ty: 0, ts: 0.5 }, W: 300, H: 300, dpr: 1, trails: {}, fx: [], shake: 0, flash: 0, time: 0, stars: [], follow: null };
    const rnd = ORB.rng.make('sbstars'); for (let i = 0; i < 110; i++) V.stars.push([rnd.next(), rnd.next(), 0.4 + rnd.next() * 1.4, 0.2 + rnd.next() * 0.7]);

    V.resize = function () {
      const r = canvas.getBoundingClientRect(), dpr = ORB.perf ? ORB.perf.dpr(G.devicePixelRatio) : Math.min(2, G.devicePixelRatio || 1);
      V.W = Math.max(60, r.width); V.H = Math.max(60, r.height); V.dpr = dpr;
      const w = Math.round(V.W * dpr), hh = Math.round(V.H * dpr); if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
    };
    V.toWorld = (px, py) => [(px - V.W / 2) / V.cam.s + V.cam.x, (py - V.H / 2) / V.cam.s + V.cam.y];
    V.toScreen = (wx, wy) => [(wx - V.cam.x) * V.cam.s + V.W / 2, (wy - V.cam.y) * V.cam.s + V.H / 2];
    const clampS = s => U.clamp(s, 0.06, 2.2);

    /** هدفِ دوربین را طوری می‌گذارد که همه‌ی اجرام جا شوند */
    V.fit = function (bodies, margin) {
      if (!bodies.length) { V.cam.tx = 0; V.cam.ty = 0; V.cam.ts = 0.5; return; }
      const core = bodies.filter(b => b.kind !== 'comet'); if (core.length >= 2) bodies = core;   // دنباله‌دارهای دور قاب را بزرگ نکنند
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; bodies.forEach(b => { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y); });
      const w = Math.max(160, x1 - x0), hh = Math.max(160, y1 - y0), m = margin || 1.2;
      V.cam.tx = (x0 + x1) / 2; V.cam.ty = (y0 + y1) / 2; V.cam.ts = clampS(Math.min(V.W / (w * m), V.H / (hh * m)));
      V.follow = null;
    };
    V.snapCam = () => { V.cam.x = V.cam.tx; V.cam.y = V.cam.ty; V.cam.s = V.cam.ts; };
    V.zoomAt = function (factor, px, py) {
      const before = V.toWorld(px, py), s = clampS(V.cam.ts * factor); V.cam.ts = s; V.cam.s = s;
      V.cam.x = before[0] - (px - V.W / 2) / s; V.cam.y = before[1] - (py - V.H / 2) / s; V.cam.tx = V.cam.x; V.cam.ty = V.cam.y;
    };
    V.panBy = function (dx, dy) { V.cam.x -= dx / V.cam.s; V.cam.y -= dy / V.cam.s; V.cam.tx = V.cam.x; V.cam.ty = V.cam.y; V.follow = null; };
    V.zoomBy = f => { V.cam.ts = clampS(V.cam.ts * f); };

    /** به‌روزرسانیِ دوربین (نرم‌شدن و دنبال‌کردن) */
    V.updateCam = function (dt, sim) {
      if (V.follow != null) {
        let t = null;
        if (V.follow === 'com') { const c = sim.com(); if (sim.bodies.length) t = c; } else t = sim.get(V.follow);
        if (t) { V.cam.tx = t.x; V.cam.ty = t.y; } else V.follow = null;
      }
      const k = Math.min(1, dt * (V.follow != null ? 9 : 6));
      V.cam.x += (V.cam.tx - V.cam.x) * k; V.cam.y += (V.cam.ty - V.cam.y) * k; V.cam.s += (V.cam.ts - V.cam.s) * k;
    };

    /* ---------- ردها ---------- */
    V.trailStep = function (sim) {
      const live = {};
      sim.bodies.forEach(b => {
        live[b.id] = 1; let t = V.trails[b.id]; if (!t) t = V.trails[b.id] = { x: [], y: [], t: [] };
        const n = t.x.length, minD = 2.2 / V.cam.s;
        if (!n || Math.hypot(b.x - t.x[n - 1], b.y - t.y[n - 1]) > minD) { t.x.push(b.x); t.y.push(b.y); t.t.push(sim.time); if (t.x.length > TRAIL_MAX) { t.x.shift(); t.y.shift(); t.t.shift(); } }
      });
      for (const id in V.trails) if (!live[id]) delete V.trails[id];
    };
    V.trailsCut = function (time) { for (const id in V.trails) { const t = V.trails[id]; while (t.t.length && t.t[t.t.length - 1] > time + 1e-6) { t.x.pop(); t.y.pop(); t.t.pop(); } } };
    V.trailsClear = () => { V.trails = {}; };

    /* ---------- افکت‌ها ---------- */
    V.fxRing = (x, y, R, col, life) => V.fx.push({ k: 'ring', x, y, R, c: col, life: life || 0.7, max: life || 0.7 });
    V.fxBurst = function (x, y, n, col, sp, life) {
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (sp || 90) * (0.35 + Math.random()); V.fx.push({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.5 + Math.random() * 2.2, c: col, life: (life || 0.8) * (0.6 + Math.random() * 0.6), max: life || 0.8 }); }
    };
    V.boom = function (x, y) { V.flash = 1; V.shake = 14; V.fxRing(x, y, 460, '#fff3c4', 1.5); V.fxRing(x, y, 300, '#ffb070', 1.1); V.fxRing(x, y, 180, '#ffffff', 0.7); V.fxBurst(x, y, 46, '#ffd9a0', 320, 1.6); };
    V.updateFx = function (dt, rm) {
      V.time += dt; V.flash = Math.max(0, V.flash - dt * 1.8); V.shake = rm ? 0 : V.shake * Math.pow(0.002, dt);
      for (let i = V.fx.length - 1; i >= 0; i--) { const p = V.fx[i]; p.life -= dt; if (p.life <= 0) { V.fx.splice(i, 1); continue; } if (p.k === 'dot') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= (1 - 1.1 * dt); p.vy *= (1 - 1.1 * dt); } }
      if (V.fx.length > 240) V.fx.splice(0, V.fx.length - 240);
    };

    /* ---------- رسم ---------- */
    function background(th) {
      const g = cx.createLinearGradient(0, 0, 0, V.H); g.addColorStop(0, th.arena.top); g.addColorStop(1, th.arena.bot); cx.fillStyle = g; cx.fillRect(0, 0, V.W, V.H);
      cx.fillStyle = th.bg.star; V.stars.forEach(s => {
        const x = ((s[0] * V.W - V.cam.x * 0.04 * s[3]) % V.W + V.W) % V.W, y = ((s[1] * V.H - V.cam.y * 0.04 * s[3]) % V.H + V.H) % V.H;
        cx.globalAlpha = 0.25 + 0.5 * s[3] * (0.7 + 0.3 * Math.sin(V.time * (0.6 + s[3]) + s[0] * 40)); cx.beginPath(); cx.arc(x, y, s[2] * 0.9, 0, TAU); cx.fill();
      });
      cx.globalAlpha = 1;
      let step = 100; while (step * V.cam.s < 34) step *= 2; while (step * V.cam.s > 140) step /= 2;
      const x0 = Math.floor(V.toWorld(0, 0)[0] / step) * step, y0 = Math.floor(V.toWorld(0, 0)[1] / step) * step, w = V.toWorld(V.W, V.H);
      cx.strokeStyle = th.arena.orbit; cx.globalAlpha = 0.5; cx.lineWidth = 1; cx.beginPath();
      for (let x = x0; x <= w[0]; x += step) { const sx = Math.round(V.toScreen(x, 0)[0]) + 0.5; cx.moveTo(sx, 0); cx.lineTo(sx, V.H); }
      for (let y = y0; y <= w[1]; y += step) { const sy = Math.round(V.toScreen(0, y)[1]) + 0.5; cx.moveTo(0, sy); cx.lineTo(V.W, sy); }
      cx.stroke(); cx.globalAlpha = 1;
    }
    function drawTrails(sim) {
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      sim.bodies.forEach(b => {
        const t = V.trails[b.id]; if (!t || t.x.length < 2) return; const n = t.x.length, col = bodyColor(b), segs = 4;
        for (let s = 0; s < segs; s++) {
          const a = Math.floor(s * (n - 1) / segs), e = Math.floor((s + 1) * (n - 1) / segs) + 1; cx.globalAlpha = 0.12 + 0.5 * (s + 1) / segs; cx.strokeStyle = col; cx.lineWidth = b.kind === 'star' || b.kind === 'blackhole' ? 2.4 : 1.6; cx.beginPath();
          for (let i = a; i <= Math.min(e, n - 1); i++) { const p = V.toScreen(t.x[i], t.y[i]); if (i === a) cx.moveTo(p[0], p[1]); else cx.lineTo(p[0], p[1]); }
          const q = V.toScreen(b.x, b.y); if (e >= n - 1) cx.lineTo(q[0], q[1]); cx.stroke();
        }
      });
      cx.globalAlpha = 1;
    }
    function glow(x, y, R, c0, c1) { const g = cx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, c0); g.addColorStop(1, c1); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, R, 0, TAU); cx.fill(); }
    function drawBody(b, sim, rm) {
      const p = V.toScreen(b.x, b.y), x = p[0], y = p[1]; if (x < -120 || y < -120 || x > V.W + 120 || y > V.H + 120) return;
      const rs = Math.max(b.r * V.cam.s, MINR[b.kind] || 3), k = b.kind;
      if (k === 'star' || k === 'blue' || k === 'dwarf') {
        const c = starCols(b), pulse = rm ? 1 : 1 + 0.04 * Math.sin(V.time * 3 + b.id);
        glow(x, y, rs * (k === 'dwarf' ? 3 : 3.6) * pulse, c[1] + 'aa', c[1] + '00');
        if (!rm && k !== 'dwarf' && rs > 7) { cx.save(); cx.translate(x, y); cx.rotate(V.time * 0.25 + b.id); cx.fillStyle = c[0]; cx.globalAlpha = 0.5; for (let i = 0; i < 8; i++) { cx.rotate(TAU / 8); cx.beginPath(); cx.moveTo(rs * 0.9, -rs * 0.12); cx.lineTo(rs * 1.9 * pulse, 0); cx.lineTo(rs * 0.9, rs * 0.12); cx.fill(); } cx.restore(); }
        const g = cx.createRadialGradient(x - rs * 0.3, y - rs * 0.3, 0, x, y, rs); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, c[0]); g.addColorStop(1, c[1]); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rs, 0, TAU); cx.fill();
      } else if (k === 'neutron') {
        glow(x, y, rs * 4, 'rgba(120,230,255,.55)', 'rgba(120,230,255,0)');
        cx.save(); cx.translate(x, y); cx.rotate(rm ? 0.6 : V.time * 7 + b.id); cx.strokeStyle = 'rgba(190,245,255,.8)'; cx.lineWidth = Math.max(1.2, rs * 0.35); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(-rs * 5, 0); cx.lineTo(rs * 5, 0); cx.stroke(); cx.restore();
        cx.fillStyle = '#e8fdff'; cx.beginPath(); cx.arc(x, y, rs, 0, TAU); cx.fill();
      } else if (k === 'blackhole') {
        cx.save(); cx.translate(x, y); cx.rotate(-0.35);
        const g = cx.createRadialGradient(0, 0, rs * 0.9, 0, 0, rs * 3.4); g.addColorStop(0, 'rgba(255,170,80,.55)'); g.addColorStop(0.45, 'rgba(255,110,40,.2)'); g.addColorStop(1, 'rgba(255,110,40,0)'); cx.fillStyle = g; cx.beginPath(); cx.ellipse(0, 0, rs * 3.4, rs * 1.5, 0, 0, TAU); cx.fill();
        cx.strokeStyle = 'rgba(255,200,130,.9)'; cx.lineWidth = Math.max(1.6, rs * 0.32); cx.beginPath(); cx.ellipse(0, 0, rs * 2.2, rs * 0.75, 0, 0, TAU); cx.stroke();
        if (!rm) { const a = V.time * 1.6 + b.id; cx.fillStyle = '#fff4d6'; cx.beginPath(); cx.arc(Math.cos(a) * rs * 2.2, Math.sin(a) * rs * 0.75, Math.max(1.4, rs * 0.2), 0, TAU); cx.fill(); }
        cx.restore();
        cx.fillStyle = '#000'; cx.beginPath(); cx.arc(x, y, rs, 0, TAU); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(x, y, rs * 1.14, 0, TAU); cx.stroke();
      } else if (k === 'comet') {
        let tx = -b.vx, ty = -b.vy, near = 0;
        sim.bodies.forEach(o => { if (!N.isStar(o.kind)) return; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1; const w = 1 - U.clamp(d / 520, 0, 1); if (w > near) { near = w; tx = dx; ty = dy; } });
        const tl = (14 + 90 * near) * Math.pow(V.cam.s / 0.5, 0.45), tm = Math.hypot(tx, ty) || 1, ex = x + tx / tm * tl, ey = y + ty / tm * tl;
        const g = cx.createLinearGradient(x, y, ex, ey); g.addColorStop(0, 'rgba(190,235,255,.85)'); g.addColorStop(1, 'rgba(190,235,255,0)'); cx.strokeStyle = g; cx.lineWidth = Math.max(2, rs * 1.2); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(ex, ey); cx.stroke();
        glow(x, y, rs * 2.4, 'rgba(210,240,255,.6)', 'rgba(210,240,255,0)'); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x, y, rs, 0, TAU); cx.fill();
      } else {
        const col = bodyColor(b), g = cx.createRadialGradient(x - rs * 0.35, y - rs * 0.35, rs * 0.1, x, y, rs * 1.05); g.addColorStop(0, '#ffffffcc'); g.addColorStop(0.25, col); g.addColorStop(1, '#00000055');
        if (k === 'planet' && b.m >= 30) { cx.save(); cx.translate(x, y); cx.rotate(-0.4); cx.strokeStyle = 'rgba(244,233,212,.75)'; cx.lineWidth = Math.max(1.3, rs * 0.16); cx.beginPath(); cx.ellipse(0, 0, rs * 1.9, rs * 0.55, 0, Math.PI, TAU); cx.stroke(); cx.restore(); }
        cx.fillStyle = col; cx.beginPath(); cx.arc(x, y, rs, 0, TAU); cx.fill(); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rs, 0, TAU); cx.fill();
        if (k === 'planet' && b.m >= 30) { cx.save(); cx.translate(x, y); cx.rotate(-0.4); cx.strokeStyle = 'rgba(244,233,212,.85)'; cx.lineWidth = Math.max(1.3, rs * 0.16); cx.beginPath(); cx.ellipse(0, 0, rs * 1.9, rs * 0.55, 0, 0, Math.PI); cx.stroke(); cx.restore(); }
      }
    }
    function drawFx() {
      V.fx.forEach(p => {
        const q = V.toScreen(p.x, p.y), a = U.clamp(p.life / p.max, 0, 1);
        if (p.k === 'ring') { const R = p.R * (1 - a * a) * V.cam.s; cx.globalAlpha = a * 0.9; cx.strokeStyle = p.c; cx.lineWidth = 1 + 5 * a; cx.beginPath(); cx.arc(q[0], q[1], Math.max(1, R), 0, TAU); cx.stroke(); }
        else { cx.globalAlpha = a; cx.fillStyle = p.c; cx.beginPath(); cx.arc(q[0], q[1], p.r * (0.5 + 0.5 * a), 0, TAU); cx.fill(); }
      });
      cx.globalAlpha = 1;
    }
    function drawSelection(b) {
      const p = V.toScreen(b.x, b.y), rs = Math.max(b.r * V.cam.s, MINR[b.kind] || 3) + 7;
      cx.save(); cx.strokeStyle = '#7ee0ce'; cx.lineWidth = 2; cx.setLineDash([6, 5]); cx.lineDashOffset = -V.time * 18; cx.beginPath(); cx.arc(p[0], p[1], rs, 0, TAU); cx.stroke(); cx.setLineDash([]);
      const sp = Math.hypot(b.vx, b.vy); if (sp > 1) { const L = Math.min(90, 16 + sp * V.cam.s * 0.45), ux = b.vx / sp, uy = b.vy / sp, x2 = p[0] + ux * (rs + L), y2 = p[1] + uy * (rs + L); cx.strokeStyle = '#ffe08a'; cx.fillStyle = '#ffe08a'; cx.lineWidth = 2.4; cx.beginPath(); cx.moveTo(p[0] + ux * rs, p[1] + uy * rs); cx.lineTo(x2, y2); cx.stroke(); cx.beginPath(); cx.moveTo(x2, y2); cx.lineTo(x2 - ux * 8 - uy * 5, y2 - uy * 8 + ux * 5); cx.lineTo(x2 - ux * 8 + uy * 5, y2 - uy * 8 - ux * 5); cx.fill(); }
      cx.restore();
    }
    function drawPreview(pv) {
      const p = V.toScreen(pv.x, pv.y), K = N.KINDS[pv.kind], rs = Math.max(N.radius(pv.kind, pv.m) * V.cam.s, MINR[pv.kind] || 3);
      if (pv.path && pv.path.length > 3) {
        cx.save(); cx.strokeStyle = pv.end === 'merge' ? '#ff8a6a' : '#7ee0ce'; cx.fillStyle = cx.strokeStyle; cx.lineWidth = 2.2; cx.setLineDash([2, 7]); cx.lineCap = 'round'; cx.beginPath();
        for (let i = 0; i < pv.path.length; i += 2) { const q = V.toScreen(pv.path[i], pv.path[i + 1]); if (i === 0) cx.moveTo(q[0], q[1]); else cx.lineTo(q[0], q[1]); }
        cx.stroke(); cx.setLineDash([]); const e = V.toScreen(pv.path[pv.path.length - 2], pv.path[pv.path.length - 1]);
        if (pv.end === 'merge') { cx.lineWidth = 3; cx.beginPath(); cx.moveTo(e[0] - 6, e[1] - 6); cx.lineTo(e[0] + 6, e[1] + 6); cx.moveTo(e[0] + 6, e[1] - 6); cx.lineTo(e[0] - 6, e[1] + 6); cx.stroke(); } else { cx.beginPath(); cx.arc(e[0], e[1], 4, 0, TAU); cx.fill(); }
        cx.restore();
      }
      if (pv.pull) { cx.save(); cx.strokeStyle = 'rgba(244,233,212,.7)'; cx.lineWidth = 2; cx.setLineDash([5, 5]); cx.beginPath(); cx.moveTo(p[0], p[1]); cx.lineTo(pv.pull[0], pv.pull[1]); cx.stroke(); cx.restore(); cx.fillStyle = 'rgba(244,233,212,.9)'; cx.beginPath(); cx.arc(pv.pull[0], pv.pull[1], 6, 0, TAU); cx.fill(); }
      cx.globalAlpha = 0.85; cx.font = Math.round(Math.max(18, rs * 2.4)) + 'px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(K.ic, p[0], p[1]); cx.globalAlpha = 1;
    }
    function drawLabels(sim, lang) {
      cx.font = '700 11px Vazirmatn, Tahoma, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.lineWidth = 3; cx.strokeStyle = 'rgba(8,12,28,.85)'; cx.fillStyle = '#f4e9d4';
      sim.bodies.forEach(b => { const p = V.toScreen(b.x, b.y), rs = Math.max(b.r * V.cam.s, MINR[b.kind] || 3), s = (lang === 'en' ? N.KINDS[b.kind].en : N.KINDS[b.kind].fa) + ' ' + (b.m >= 100 ? Math.round(b.m) : +b.m.toFixed(1)); cx.strokeText(s, p[0], p[1] + rs + 5); cx.fillText(s, p[0], p[1] + rs + 5); });
    }

    /** s: {sim, th, sel, preview, trails, labels, lang, rm} */
    V.draw = function (s) {
      const sim = s.sim; cx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
      cx.save(); if (V.shake > 0.2) cx.translate((Math.random() - 0.5) * V.shake, (Math.random() - 0.5) * V.shake);
      background(s.th); if (s.trails) drawTrails(sim);
      const order = sim.bodies.slice().sort((a, b) => a.m - b.m); order.forEach(b => drawBody(b, sim, s.rm));
      if (s.sel) { const b = sim.get(s.sel); if (b) drawSelection(b); }
      drawFx(); if (s.labels) drawLabels(sim, s.lang); if (s.preview) drawPreview(s.preview);
      cx.restore();
      if (V.flash > 0.01) { cx.fillStyle = 'rgba(255,248,230,' + (V.flash * 0.75).toFixed(3) + ')'; cx.fillRect(0, 0, V.W, V.H); }
    };

    /** نزدیک‌ترین جرم به نقطه‌ی صفحه (برای انتخاب) */
    V.pick = function (sim, px, py) {
      let best = null, bd = 1e9;
      sim.bodies.forEach(b => { const p = V.toScreen(b.x, b.y), rs = Math.max(b.r * V.cam.s, MINR[b.kind] || 3), d = Math.hypot(p[0] - px, p[1] - py), lim = Math.max(24, rs + 14); if (d < lim && d - rs < bd) { bd = d - rs; best = b; } });
      return best;
    };
    return V;
  }

  ORB.sbView = { create, bodyColor, starCols };
})(typeof window !== 'undefined' ? window : globalThis);
