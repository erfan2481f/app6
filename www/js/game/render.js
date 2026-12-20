/* اوربیگامی — render.js : رندر «کاغذ دست‌ساز» برای صفحه‌ی مأموریت (canvas 2D)
   اسپرایت‌های لایه‌لایه یک‌بار ساخته و کش می‌شوند؛ هر فریم فقط drawImage و چند خط/کمان. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, P = ORB.phys, RNG = ORB.rng;
  const R = {}, A = P.ARENA, TAU = Math.PI * 2;
  const PLAN = [['#d9694a', '#eb8a6b', '#b04a2c'], ['#3fa796', '#6cc9b8', '#2a7f72'], ['#e58f9e', '#f2b3bd', '#c26b7c'], ['#f2b33d', '#ffd77a', '#cf8f1a'], ['#7fb2e0', '#a9d0f2', '#4f86bb'], ['#c9a27a', '#e1c19c', '#a07c55'], ['#9b8ad9', '#bfb2f0', '#7565b8']];
  R.TOP_INSET = 58;

  /* ---------- نما ---------- */
  R.createView = function (cv) {
    const v = { cv, cx: cv.getContext('2d'), W: 0, H: 0, dpr: 1, s: 1, ox: 0, oy: 0, k: 1, cache: new Map(), panel: null, panelKey: '' };
    R.resize(v); return v;
  };
  R.resize = function (v) {
    const cv = v.cv, W = cv.clientWidth || G.innerWidth, H = cv.clientHeight || G.innerHeight, dpr = ORB.perf ? ORB.perf.dpr(G.devicePixelRatio) : Math.min(G.devicePixelRatio || 1, 2);
    v.W = W; v.H = H; v.dpr = dpr; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const top = R.TOP_INSET, availH = H - top;
    v.s = Math.min(W / A.w, availH / A.h); v.ox = (W - A.w * v.s) / 2; v.oy = top + (availH - A.h * v.s) / 2; v.k = v.s * dpr;
    v.cache.clear(); v.panel = null;
  };
  R.toArena = (v, x, y) => [(x - v.ox) / v.s, (y - v.oy) / v.s];
  R.toScreen = (v, x, y) => [v.ox + x * v.s, v.oy + y * v.s];

  function sprite(v, key, wU, hU, fn) {
    const kk = key + '|' + Math.round(v.k * 100); let sp = v.cache.get(kk);
    if (sp) return sp;
    const w = Math.max(2, Math.ceil(wU * v.k)), h = Math.max(2, Math.ceil(hU * v.k)), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.scale(v.k, v.k); x.translate(wU / 2, hU / 2); fn(x);
    sp = { c, w: wU, h: hU }; v.cache.set(kk, sp); return sp;
  }
  function blit(cx, sp, x, y, rot, sc) {
    if (rot || sc) { cx.save(); cx.translate(x, y); if (rot) cx.rotate(rot); if (sc) cx.scale(sc, sc); cx.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h); cx.restore(); }
    else cx.drawImage(sp.c, x - sp.w / 2, y - sp.h / 2, sp.w, sp.h);
  }

  /* ---------- پنل کاغذیِ میدان ---------- */
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function makePanel(v, th) {
    const c = document.createElement('canvas'), k = v.k; c.width = Math.ceil(A.w * k); c.height = Math.ceil(A.h * k);
    const x = c.getContext('2d'); x.scale(k, k);
    const g = x.createLinearGradient(0, 0, 0, A.h); g.addColorStop(0, th.arena.top); g.addColorStop(1, th.arena.bot);
    rrect(x, 0, 0, A.w, A.h, 46); x.fillStyle = g; x.fill(); x.save(); rrect(x, 0, 0, A.w, A.h, 46); x.clip();
    const rng = RNG.make('panel|' + th.id), light = /#f|#e|#d/i.test(th.arena.ink.slice(0, 2));
    x.lineWidth = 1.4;
    for (let i = 0; i < 260; i++) { const px = rng.range(0, A.w), py = rng.range(0, A.h), a = rng.range(0, TAU), l = rng.range(8, 26); x.strokeStyle = light ? 'rgba(255,255,255,' + rng.range(.02, .06).toFixed(3) + ')' : 'rgba(0,0,0,' + rng.range(.03, .07).toFixed(3) + ')'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    for (let i = 0; i < 80; i++) {
      const px = rng.range(40, A.w - 40), py = rng.range(40, A.h - 40), r = rng.range(1.6, 4.2);
      x.fillStyle = th.arena.hole; x.globalAlpha = rng.range(.35, .8); x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
      x.globalAlpha = .5; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1.2; x.beginPath(); x.arc(px, py, r, Math.PI * .9, Math.PI * 1.6); x.stroke();
    }
    x.globalAlpha = 1;
    const vg = x.createRadialGradient(A.w / 2, A.h / 2, A.h * .25, A.w / 2, A.h / 2, A.h * .72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.3)'); x.fillStyle = vg; x.fillRect(0, 0, A.w, A.h);
    x.restore();
    x.strokeStyle = th.arena.hole; x.globalAlpha = .28; x.lineWidth = 3; x.setLineDash([18, 14]); rrect(x, 20, 20, A.w - 40, A.h - 40, 34); x.stroke();
    return c;
  }

  /* ---------- اسپرایت‌ها ---------- */
  function planetSprite(v, key, r, seed, base, ring) {
    const W = ring ? r * 4.2 : r * 2.8, H = ring ? r * 3.2 : r * 2.8;
    return sprite(v, key, W, H, c => {
      const rng = RNG.make(seed), pal = PLAN[base % PLAN.length];
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(r * .1, r * .15, r, 0, TAU); c.fill();
      if (ring) { c.strokeStyle = pal[1]; c.lineWidth = r * .2; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * .55, -.35, Math.PI, TAU); c.stroke(); }
      c.fillStyle = pal[0]; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
      const nb = rng.int(2, 3);
      for (let i = 0; i < nb; i++) { c.globalAlpha = .5; c.fillStyle = rng.chance(.5) ? pal[1] : pal[2]; c.beginPath(); c.ellipse(rng.range(-.2, .2) * r, r * rng.range(-.6, .6), r * 1.2, r * rng.range(.1, .24), rng.range(-.2, .2), 0, TAU); c.fill(); }
      c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.moveTo(-r * .2 + r * .98, -r * .24); c.arc(-r * .2, -r * .24, r * .98, 0, TAU); c.fill('evenodd'); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = r * .08; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * .82, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = Math.max(1.4, r * .045); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      if (ring) { c.strokeStyle = pal[1]; c.lineWidth = r * .2; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * .55, -.35, 0, Math.PI); c.stroke(); }
    });
  }
  function starSprites(v, r, id) {
    const core = sprite(v, 'sc|' + r + '|' + id, r * 5, r * 5, c => {
      const hg = c.createRadialGradient(0, 0, r * .8, 0, 0, r * 2.4); hg.addColorStop(0, 'rgba(255,214,120,.5)'); hg.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = hg; c.beginPath(); c.arc(0, 0, r * 2.4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(r * .08, r * .12, r * 1.02, 0, TAU); c.fill();
      c.fillStyle = '#f2b33d'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.fillStyle = '#f8cf6e'; c.beginPath(); c.arc(0, 0, r * .76, 0, TAU); c.fill();
      c.fillStyle = '#f2b33d'; c.beginPath(); c.arc(0, 0, r * .46, 0, TAU); c.fill();
      c.fillStyle = 'rgba(244,233,212,.55)'; c.beginPath(); c.arc(-r * .28, -r * .3, r * .17, 0, TAU); c.fill();
    });
    const rays = sprite(v, 'sr|' + r + '|' + id, r * 4, r * 4, c => {
      const N = 12;
      for (let i = 0; i < N; i++) {
        const a = i * TAU / N, L = i % 2 ? r * 1.45 : r * 1.72, hw = r * .24;
        c.fillStyle = i % 2 ? '#f2b33d' : '#e08f2a'; c.save(); c.rotate(a); c.beginPath(); c.moveTo(r * .82, -hw); c.lineTo(L, 0); c.lineTo(r * .82, hw); c.closePath(); c.fill(); c.restore();
      }
    });
    return { core, rays };
  }
  function bhSprite(v, r) {
    return sprite(v, 'bh|' + r, r * 7, r * 7, c => {
      const hg = c.createRadialGradient(0, 0, r, 0, 0, r * 3.3); hg.addColorStop(0, 'rgba(155,138,217,.55)'); hg.addColorStop(.5, 'rgba(155,138,217,.18)'); hg.addColorStop(1, 'rgba(155,138,217,0)'); c.fillStyle = hg; c.beginPath(); c.arc(0, 0, r * 3.3, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(217,105,74,.55)'; c.lineWidth = r * .16; c.beginPath(); c.arc(0, 0, r * 1.5, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(242,179,61,.4)'; c.lineWidth = r * .08; c.beginPath(); c.arc(0, 0, r * 1.78, 0, TAU); c.stroke();
      c.fillStyle = '#05060f'; c.beginPath(); c.arc(0, 0, r * 1.18, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(155,138,217,.55)'; c.lineWidth = r * .07; c.beginPath(); c.arc(0, 0, r * 1.18, 0, TAU); c.stroke();
    });
  }
  function asteroidSprite(v, key, r, seed) {
    return sprite(v, key, r * 3, r * 3, c => {
      const rng = RNG.make(seed), n = 9, pts = [];
      for (let i = 0; i < n; i++) { const a = i * TAU / n, rr = r * rng.range(.72, 1.1); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      const poly = (o, f) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] * f + o, p[1] * f + o) : c.moveTo(p[0] * f + o, p[1] * f + o))); c.closePath(); };
      c.fillStyle = 'rgba(0,0,0,.3)'; poly(r * .14, 1); c.fill(); c.fillStyle = '#a07c55'; poly(0, 1); c.fill();
      c.fillStyle = '#c9a27a'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[2][0], pts[2][1]); c.lineTo(pts[4][0] * .4, pts[4][1] * .4); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(43,33,24,.45)'; c.lineWidth = Math.max(1, r * .08); poly(0, 1); c.stroke();
    });
  }
  function dustSprite(v, key, r, seed) {
    return sprite(v, key, r * 2.8, r * 2.8, c => {
      const rng = RNG.make(seed);
      for (let L = 0; L < 3; L++) for (let i = 0; i < 6; i++) { const a = rng.range(0, TAU), d = rng.range(0, r * .5); c.fillStyle = 'rgba(244,233,212,' + (.05 + L * .025) + ')'; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * rng.range(.5, .8) * (1 - L * .12), 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(244,233,212,.28)'; c.lineWidth = 2.4; c.setLineDash([10, 9]); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      for (let i = 0; i < 16; i++) { const a = rng.range(0, TAU), d = rng.range(.1, .95) * r; c.fillStyle = 'rgba(244,233,212,.45)'; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, rng.range(1.2, 3), 0, TAU); c.fill(); }
    });
  }
  function homeSprite(v, r) {
    return sprite(v, 'home|' + r, r * 3, r * 3.6, c => {
      const pal = PLAN[1];
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(r * .1, r * .15, r, 0, TAU); c.fill();
      c.fillStyle = pal[0]; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.fillStyle = pal[1]; c.globalAlpha = .5; c.beginPath(); c.ellipse(0, r * .1, r * 1.2, r * .2, .1, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.moveTo(-r * .2 + r * .98, -r * .24); c.arc(-r * .2, -r * .24, r * .98, 0, TAU); c.fill('evenodd'); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = r * .08; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * .82, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = Math.max(1.4, r * .045); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      c.fillStyle = '#f4e9d4'; c.fillRect(-r * .3, -r - 4, r * .6, 6); c.fillStyle = '#b9a483'; c.fillRect(-r * .3, -r + 1, r * .6, 3);
    });
  }
  function glowSprite(v, key, r, rgb) {
    return sprite(v, key, r * 2, r * 2, c => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(' + rgb + ',.9)'); g.addColorStop(.4, 'rgba(' + rgb + ',.35)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); });
  }

  /* ---------- نقش‌های پویا ---------- */
  function star4(c, x, y, r, rot) {
    c.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .34 : r, a = rot + i * Math.PI / 4; i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath();
  }
  /** اندازه‌ی هواپیمای کاغذی (واحد بازی) — روی گوشی‌های کوچک هم خوانا بماند */
  function planeSz(px) { return Math.max(30, 14 * px); }
  function drawPlane(c, x, y, ang, size, skin, alpha, t) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(size, size);
    const poly = (pts, col) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = col; c.fill(); };
    const L = [[1, 0], [-.62, -.72], [-.15, .04]], Rr = [[1, 0], [-.15, .04], [-.62, .72]], K = [[-.15, .04], [-.7, 0], [-.55, .34]];
    c.globalAlpha = alpha * .3; c.translate(.1, .14); poly(L, '#000'); poly(Rr, '#000'); c.translate(-.1, -.14); c.globalAlpha = alpha;
    let c1 = skin.c1, c2 = skin.c2, c3 = skin.c3;
    if (skin.fx === 'hue') { const h = (t * 60) % 360; c1 = 'hsl(' + h + ',80%,78%)'; c2 = 'hsl(' + (h + 60) % 360 + ',75%,68%)'; c3 = 'hsl(' + (h + 120) % 360 + ',70%,60%)'; }
    poly(L, c1); poly(Rr, c2); poly(K, c3);
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = .05; c.beginPath(); c.moveTo(1, 0); c.lineTo(-.7, 0); c.stroke();
    if (skin.fx === 'shine') { c.globalAlpha = alpha * (.25 + .25 * Math.sin(t * 5)); poly(L, '#fff'); }
    c.restore();
  }
  R.drawPlane = drawPlane;

  function drawPath(c, xs, ys, n, style, alpha, lw, t, px) {
    if (n < 2) return;
    c.save(); c.globalAlpha = alpha; c.lineCap = 'round'; c.lineJoin = 'round';
    const base = Math.max(lw, 2 * px);
    if (style === 'ink') { c.strokeStyle = 'rgba(244,233,212,.9)'; c.lineWidth = base * 1.3; c.beginPath(); c.moveTo(xs[0], ys[0]); for (let i = 1; i < n; i++) c.lineTo(xs[i], ys[i]); c.stroke(); }
    else if (style === 'dots') { c.fillStyle = '#f4e9d4'; for (let i = 0; i < n; i += 5) { c.beginPath(); c.arc(xs[i], ys[i], base * .8, 0, TAU); c.fill(); } }
    else if (style === 'stars') { c.fillStyle = '#ffe08a'; for (let i = 0; i < n; i += 9) { star4(c, xs[i], ys[i], base * 2.2, t); c.fill(); } }
    else if (style === 'rainbow') { c.lineWidth = base * 1.2; c.setLineDash([]); const seg = 6; for (let i = 0; i + seg < n + seg - 1; i += seg) { c.strokeStyle = 'hsl(' + ((i * 3 + t * 90) % 360) + ',85%,68%)'; c.beginPath(); c.moveTo(xs[i], ys[i]); for (let j = i + 1; j <= Math.min(i + seg, n - 1); j++) c.lineTo(xs[j], ys[j]); c.stroke(); } }
    else {
      c.strokeStyle = style === 'gold' ? '#f2c84a' : '#f4e9d4'; c.lineWidth = base; c.setLineDash([base * 3.2, base * 2.6]); c.beginPath(); c.moveTo(xs[0], ys[0]); for (let i = 1; i < n; i++) c.lineTo(xs[i], ys[i]); c.stroke();
      if (style === 'gold') { c.setLineDash([]); c.fillStyle = '#fff3c4'; for (let i = 0; i < n; i += 14) { star4(c, xs[i], ys[i], base * 1.6, t * 2 + i); c.fill(); } }
    }
    c.restore();
  }
  R.drawPath = drawPath;

  /* ---------- صحنه ---------- */
  const _t = [0, 0], BP = [];
  R.bodyPositions = function (m, t) { const n = m.bodies.length; for (let i = 0; i < n; i++) { P.posAt(m, i, t, _t); if (!BP[i]) BP[i] = [0, 0]; BP[i][0] = _t[0]; BP[i][1] = _t[1]; } return BP; };

  /** S: وضعیت صحنه (از play.js) */
  R.draw = function (v, m, S) {
    const c = v.cx, th = S.theme, px = 1 / v.s, t = S.t, key = m.id || (m.seed + '|' + m.att), n = m.bodies.length;
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); c.clearRect(0, 0, v.W, v.H);
    const pk = th.id + '|' + Math.round(v.k * 100);
    if (!v.panel || v.panelKey !== pk) { v.panel = makePanel(v, th); v.panelKey = pk; }
    const shx = S.shake ? S.shake.x : 0, shy = S.shake ? S.shake.y : 0;
    c.setTransform(v.k, 0, 0, v.k, (v.ox + shx) * v.dpr, (v.oy + shy) * v.dpr);
    c.drawImage(v.panel, 0, 0, A.w, A.h);
    const BPs = R.bodyPositions(m, t);
    const orbitCol = th.arena.orbit;
    /* ریل‌های مداری */
    c.save(); c.strokeStyle = orbitCol; c.lineWidth = Math.max(2.2, 1.4 * px); c.setLineDash([10, 12]); const seen = {};
    for (let i = 0; i < n; i++) {
      const r = m.bodies[i].rail; if (!r) continue; let cx = r.cx, cy = r.cy; if (r.pi >= 0) { cx = BPs[r.pi][0]; cy = BPs[r.pi][1]; }
      const kk = Math.round(cx / 8) + '|' + Math.round(cy / 8) + '|' + Math.round(r.R / 8); if (seen[kk]) continue; seen[kk] = 1;
      c.beginPath(); c.arc(cx, cy, r.R, 0, TAU); c.stroke();
    }
    c.restore();
    if (m.obj.orbit) {
      const ob = m.obj.orbit, bp = BPs[ob.b]; c.save(); c.setLineDash([16, 12]); c.lineWidth = Math.max(3, 2 * px); c.strokeStyle = S.orbitOk ? 'rgba(63,167,150,.9)' : 'rgba(242,179,61,.75)';
      c.beginPath(); c.arc(bp[0], bp[1], ob.rIn, 0, TAU); c.stroke(); c.beginPath(); c.arc(bp[0], bp[1], ob.rOut, 0, TAU); c.stroke();
      c.fillStyle = S.orbitOk ? 'rgba(63,167,150,.14)' : 'rgba(242,179,61,.09)'; c.setLineDash([]); c.beginPath(); c.arc(bp[0], bp[1], ob.rOut, 0, TAU); c.arc(bp[0], bp[1], ob.rIn, 0, TAU, true); c.fill();
      if (S.orbitT > 0) { c.strokeStyle = '#3fa796'; c.lineWidth = Math.max(5, 3.5 * px); c.lineCap = 'round'; c.beginPath(); c.arc(bp[0], bp[1], ob.rOut + 16, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, S.orbitT / ob.hold)); c.stroke(); }
      c.restore();
    }
    /* ابرهای غبار */
    for (let i = 0; i < n; i++) { const b = m.bodies[i]; if (b.kind !== 'dust') continue; blit(c, dustSprite(v, key + 'd' + i, b.r, key + i), BPs[i][0], BPs[i][1], t * .03 * (i % 2 ? 1 : -1)); }
    /* دروازه‌ها */
    const gates = m.obj.gates || [];
    for (let j = 0; j < gates.length; j++) {
      const g = gates[j], done = j < S.gate, act = j === S.gate, ex = -g.ny * g.hw, ey = g.nx * g.hw, col = done ? '#f2b33d' : act ? '#f4e9d4' : 'rgba(244,233,212,.45)';
      c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(3.2, 2 * px); c.setLineDash(done ? [] : [12, 10]); c.beginPath(); c.moveTo(g.x - ex, g.y - ey); c.lineTo(g.x + ex, g.y + ey); c.stroke(); c.setLineDash([]);
      [-1, 1].forEach(s => { c.beginPath(); c.arc(g.x + ex * s, g.y + ey * s, Math.max(8, 5 * px), 0, TAU); c.fill(); });
      if (act) { const ph = (t * 1.6) % 1; for (let q = 0; q < 3; q++) { const f = (ph + q / 3) % 1, off = (f - .5) * 70, ax = g.x + g.nx * off, ay = g.y + g.ny * off; c.globalAlpha = Math.sin(f * Math.PI); c.beginPath(); c.moveTo(ax + g.nx * 14 - g.ny * 22, ay + g.ny * 14 + g.nx * 22); c.lineTo(ax + g.nx * 26, ay + g.ny * 26); c.lineTo(ax + g.nx * 14 + g.ny * 22, ay + g.ny * 14 - g.nx * 22); c.lineWidth = Math.max(3, 2 * px); c.stroke(); } }
      c.restore();
    }
    /* پرتوهای تپ‌اختر (زیر اجرام) */
    for (let i = 0; i < n; i++) {
      const b = m.bodies[i]; if (!b.beam) continue; const th2 = b.beam.ph + b.beam.w * t, L = b.beam.len, hw = b.beam.half;
      c.save(); c.translate(BPs[i][0], BPs[i][1]);
      for (let s = 0; s < 2; s++) { c.rotate(s ? Math.PI : 0); c.save(); c.rotate(th2); const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(180,220,255,.7)'); g.addColorStop(1, 'rgba(180,220,255,.05)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, -Math.tan(hw) * L); c.lineTo(L, Math.tan(hw) * L); c.closePath(); c.fill(); c.restore(); }
      c.restore();
    }
    /* اجرام */
    const order = { asteroid: 1, moon: 2, planet: 3, home: 4, target: 5, repulsor: 6, wormhole: 6, pulsar: 7, star: 8, blackhole: 9 };
    const idxs = []; for (let i = 0; i < n; i++) if (m.bodies[i].kind !== 'dust') idxs.push(i);
    idxs.sort((a, b) => (order[m.bodies[a].kind] || 0) - (order[m.bodies[b].kind] || 0));
    for (let q = 0; q < idxs.length; q++) {
      const i = idxs[q], b = m.bodies[i], x = BPs[i][0], y = BPs[i][1], r = b.r, seedS = key + 'b' + i;
      switch (b.kind) {
        case 'planet': blit(c, planetSprite(v, seedS, r, seedS, (i * 3 + (m.w || 1)) % PLAN.length, r > 25 && (i % 3 === 0)), x, y); break;
        case 'moon': blit(c, planetSprite(v, seedS, r, seedS, 5, false), x, y); break;
        case 'asteroid': blit(c, asteroidSprite(v, seedS, r, seedS), x, y, t * .2 * (i % 2 ? 1 : -1) + i); break;
        case 'home': blit(c, homeSprite(v, r), x, y); break;
        case 'star': { const sp = starSprites(v, r, seedS), pulse = 1 + .025 * Math.sin(t * 2 + i); blit(c, sp.rays, x, y, t * .16 + i, pulse); blit(c, sp.core, x, y, 0, pulse); break; }
        case 'blackhole': { blit(c, bhSprite(v, r), x, y); c.save(); c.translate(x, y); c.strokeStyle = 'rgba(155,138,217,.8)'; c.lineWidth = r * .12; c.lineCap = 'round'; for (let s = 0; s < 3; s++) { c.rotate(TAU / 3); c.beginPath(); c.arc(0, 0, r * 1.4 + s * 3, t * 1.4, t * 1.4 + .9); c.stroke(); } c.restore(); break; }
        case 'wormhole': {
          const hue = 160 + (b.pair || 0) % 3 * 70 + (i < b.pair ? 0 : 30);
          c.save(); c.translate(x, y); c.rotate(t * (i < b.pair ? 1.2 : -1.2));
          for (let s = 0; s < 4; s++) { c.strokeStyle = 'hsla(' + hue + ',70%,' + (62 - s * 8) + '%,' + (.9 - s * .15) + ')'; c.lineWidth = r * .16; c.beginPath(); c.arc(0, 0, r * (1.0 - s * .21), s, s + 3.6); c.stroke(); }
          c.restore(); c.fillStyle = 'hsl(' + hue + ',60%,18%)'; c.beginPath(); c.arc(x, y, r * .32, 0, TAU); c.fill(); break;
        }
        case 'repulsor': {
          c.save(); c.translate(x, y); c.rotate(-t * 1.6); c.fillStyle = '#d9694a'; for (let s = 0; s < 8; s++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(r * .45, -r * .16); c.lineTo(r * 1.15, 0); c.lineTo(r * .45, r * .16); c.closePath(); c.fill(); }
          c.fillStyle = '#b04a2c'; c.beginPath(); c.arc(0, 0, r * .62, 0, TAU); c.fill(); c.fillStyle = '#f2a182'; c.beginPath(); c.arc(0, 0, r * .36, 0, TAU); c.fill(); c.restore();
          const ph = (t * .6 + i * .3) % 1; c.strokeStyle = 'rgba(217,105,74,' + (.5 * (1 - ph)) + ')'; c.lineWidth = Math.max(2.5, 2 * px); c.beginPath(); c.arc(x, y, r + ph * 90, 0, TAU); c.stroke(); break;
        }
        case 'pulsar': { blit(c, glowSprite(v, 'pg', r * 2.4, '200,230,255'), x, y); c.fillStyle = '#e8f4ff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; c.stroke(); break; }
        case 'target': {
          const comet = !!b.comet;
          if (comet) {
            const t2 = R.bodyPositions; void t2; const dt = .06, pp = [0, 0]; P.posAt(m, i, t - dt, pp);
            let dx = pp[0] - x, dy = pp[1] - y; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
            c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); const L = 150; const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(244,233,212,.85)'); g.addColorStop(1, 'rgba(127,178,224,0)');
            c.fillStyle = g; c.beginPath(); c.moveTo(0, -r * .9); c.quadraticCurveTo(L * .55, -r * 1.3, L, 0); c.quadraticCurveTo(L * .55, r * 1.3, 0, r * .9); c.closePath(); c.fill(); c.restore();
            blit(c, glowSprite(v, 'cg', r * 2.2, '244,233,212'), x, y); c.fillStyle = '#f4e9d4'; c.beginPath(); c.arc(x, y, r * .8, 0, TAU); c.fill(); c.fillStyle = '#c9a27a'; c.beginPath(); c.arc(x - r * .2, y + r * .1, r * .2, 0, TAU); c.fill();
          } else blit(c, planetSprite(v, seedS, r, seedS, 3, false), x, y);
          const tr = m.obj.tr, pls = 1 + .04 * Math.sin(t * 3), done = S.nearTarget;
          c.save(); c.translate(x, y); c.rotate(t * .4); c.strokeStyle = done ? '#3fa796' : (S.teaseT > 0 ? '#d9694a' : '#f2b33d'); c.lineWidth = Math.max(4, 2.6 * px); c.setLineDash([18, 12]); c.beginPath(); c.arc(0, 0, tr * pls, 0, TAU); c.stroke(); c.restore();
          c.strokeStyle = 'rgba(242,179,61,.35)'; c.lineWidth = Math.max(2, 1.4 * px); c.beginPath(); c.arc(x, y, tr * .66, 0, TAU); c.stroke();
          c.fillStyle = '#f4e9d4'; c.fillRect(x - 2, y - r - 28, 4, 26); c.fillStyle = '#d9694a'; c.beginPath(); c.moveTo(x + 2, y - r - 28); c.lineTo(x + 24, y - r - 20); c.lineTo(x + 2, y - r - 12); c.closePath(); c.fill();
          break;
        }
        default: break;
      }
    }
    /* ستاره‌ریزه‌ها */
    const dust = m.obj.dust || [];
    for (let j = 0; j < dust.length; j++) {
      if (S.dust && S.dust[j]) continue; const d = dust[j], tw = .75 + .25 * Math.sin(t * 4 + j * 1.7), rr = 15 * tw * (S.dustPulse || 1);
      blit(c, glowSprite(v, 'dg', 34, '255,224,138'), d.x, d.y); c.fillStyle = '#ffe08a'; star4(c, d.x, d.y, rr, t * .6 + j); c.fill(); c.strokeStyle = 'rgba(207,143,26,.9)'; c.lineWidth = Math.max(1.6, px); c.stroke();
    }
    /* پیش‌نمایش (بخیه) */
    const pv = S.preview;
    if (pv && pv.n > 1 && S.mode === 'aim') {
      drawPath(c, pv.xs, pv.ys, pv.n, S.trailStyle === 'ink' ? 'stitch' : S.trailStyle, .92, 4.6, t, px);
      const ex = pv.xs[pv.n - 1], ey = pv.ys[pv.n - 1];
      c.save(); c.lineWidth = Math.max(4, 3 * px); c.lineCap = 'round';
      if (pv.res === 'win') { c.strokeStyle = '#3fa796'; c.fillStyle = 'rgba(63,167,150,.25)'; c.beginPath(); c.arc(ex, ey, 24, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(ex - 9, ey); c.lineTo(ex - 2, ey + 8); c.lineTo(ex + 11, ey - 9); c.stroke(); }
      else if (pv.res === 'die') { c.strokeStyle = '#d9694a'; c.beginPath(); c.moveTo(ex - 11, ey - 11); c.lineTo(ex + 11, ey + 11); c.moveTo(ex + 11, ey - 11); c.lineTo(ex - 11, ey + 11); c.stroke(); }
      else { c.strokeStyle = 'rgba(244,233,212,.8)'; c.beginPath(); c.arc(ex, ey, 9, 0, TAU); c.stroke(); }
      c.restore();
      if (pv.ghost) { c.save(); c.strokeStyle = 'rgba(242,179,61,.6)'; c.setLineDash([8, 8]); c.lineWidth = Math.max(2.4, 1.8 * px); c.beginPath(); c.arc(pv.ghost[0], pv.ghost[1], m.obj.tr, 0, TAU); c.stroke(); c.restore(); }
    }
    /* ردِ پرواز */
    const tl = S.trail;
    if (tl && tl.n > 1) drawPath(c, tl.xs, tl.ys, tl.n, S.trailStyle, .95, 5, t, px);
    /* سکوی پرتاب + نشانه‌گیری */
    const pad = S.pad;
    if (S.mode === 'aim' && pad) {
      const a = S.aim.a, p = S.aim.p, L = 70 + 190 * p;
      if (S.aim.q) { c.save(); c.strokeStyle = 'rgba(244,233,212,.5)'; c.lineWidth = Math.max(5, 3.2 * px); c.setLineDash([2, 14]); c.lineCap = 'round'; c.beginPath(); c.moveTo(pad[0], pad[1]); c.lineTo(S.aim.q[0], S.aim.q[1]); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(244,233,212,.9)'; c.beginPath(); c.arc(S.aim.q[0], S.aim.q[1], Math.max(14, 8 * px), 0, TAU); c.fill(); c.restore(); }
      c.save(); c.translate(pad[0], pad[1]); c.rotate(a); c.fillStyle = 'rgba(242,179,61,' + (.45 + .4 * p) + ')'; c.strokeStyle = '#f2b33d'; c.lineWidth = Math.max(3, 2 * px);
      c.beginPath(); c.moveTo(48, -7); c.lineTo(L - 24, -7); c.lineTo(L - 24, -20); c.lineTo(L + 6, 0); c.lineTo(L - 24, 20); c.lineTo(L - 24, 7); c.lineTo(34, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
      drawPlane(c, pad[0], pad[1], a, planeSz(px), S.skin, 1, t);
    } else if (S.mode === 'idle' && pad) drawPlane(c, pad[0], pad[1], -Math.PI / 2, planeSz(px), S.skin, 1, t);
    /* پروب */
    const pr = S.probe;
    if (pr && pr.visible) drawPlane(c, pr.x, pr.y, pr.a, planeSz(px), S.skin, pr.alpha == null ? 1 : pr.alpha, t);
    /* ذرات */
    const ps = S.parts;
    if (ps) for (let i = 0; i < ps.length; i++) {
      const p = ps[i], k = p.life / p.max; c.save(); c.globalAlpha = Math.min(1, k * 1.6);
      if (p.type === 'conf') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c; c.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); }
      else if (p.type === 'spark') { c.fillStyle = p.c; star4(c, p.x, p.y, p.r * (.4 + k * .8), p.rot); c.fill(); }
      else if (p.type === 'puff') { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r * (1.6 - k * .8), 0, TAU); c.fill(); }
      else if (p.type === 'ring') { c.strokeStyle = p.c; c.lineWidth = Math.max(3, 2.4 * px) * k + 1; c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k) + 6, 0, TAU); c.stroke(); }
      else { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c; c.beginPath(); c.moveTo(p.r, 0); c.lineTo(-p.r * .6, -p.r * .8); c.lineTo(-p.r * .4, p.r * .7); c.closePath(); c.fill(); }
      c.restore();
    }
    /* خطر: حاشیه‌ی قرمز */
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    if (S.danger > .02) { const g = c.createRadialGradient(v.W / 2, v.H / 2, v.H * .3, v.W / 2, v.H / 2, v.H * .75); g.addColorStop(0, 'rgba(217,105,74,0)'); g.addColorStop(1, 'rgba(217,105,74,' + (.45 * S.danger) + ')'); c.fillStyle = g; c.fillRect(0, 0, v.W, v.H); }
    if (S.flash > .02) { c.fillStyle = 'rgba(255,255,255,' + (S.flash * .55) + ')'; c.fillRect(0, 0, v.W, v.H); }
  };

  ORB.render = R;
  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
