/* اوربیگامی — nbody.js : موتور N‑جسمِ ساندباکس. خالص، قطعی و قابل تست در node (بدون DOM).
   قانون: گرانشِ نیوتنی با نرم‌سازی Plummer، انتگرال‌گیری Kick‑Drift‑Kick (leapfrog) با گام‌های ریزترِ تطبیقی در برخوردهای نزدیک،
   ادغامِ برخوردی با پایستگیِ تکانه، ابرنو‌اختر (ستاره‌ی بسیار سنگین → سیاه‌چاله + بقایا + موج انفجار)، بافرِ بازگشتِ زمان. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const N = {};
  const TAU = Math.PI * 2, cb = Math.cbrt;
  N.G = 2200;            // ثابت گرانش در واحدهای ساندباکس (px, s)
  N.DT = 1 / 180;        // گام پایه
  N.EPS = 5;             // نرم‌سازی
  N.RMAX = 6000;         // دورتر از این = گم‌شده در فضای میان‌ستاره‌ای
  N.SN_MASS = 3500;      // جرمِ ابرنو‌اختر
  N.REC_EVERY = 0.25;    // فاصله‌ی ثبتِ تصویر برای بازگشت (ثانیه‌ی شبیه‌سازی)
  const EPS2 = N.EPS * N.EPS;

  /* ---------- انواع جرم. tools: سطحِ لازمِ «جعبه‌ابزارِ نو» برای انتخاب در نوار ---------- */
  N.KINDS = {
    star: { ic: '☀️', fa: 'ستاره', en: 'Star', m0: 1000, lo: 300, hi: 3000, step: 50, tools: 0, rad: m => 15 * cb(m / 1000) },
    planet: { ic: '🪐', fa: 'سیاره', en: 'Planet', m0: 12, lo: 4, hi: 120, step: 1, tools: 0, rad: m => 5.5 * cb(m / 30) + 1.5 },
    moon: { ic: '🌙', fa: 'ماه', en: 'Moon', m0: 1, lo: 0.5, hi: 3, step: 0.5, tools: 0, rad: m => 3.2 * cb(m / 2) },
    comet: { ic: '☄️', fa: 'دنباله‌دار', en: 'Comet', m0: 0.1, lo: 0.05, hi: 0.5, step: 0.05, tools: 0, rad: m => 2.2 + 1.2 * cb(m / 0.2) },
    dwarf: { ic: '⚪', fa: 'کوتوله‌ی سفید', en: 'White Dwarf', m0: 400, lo: 200, hi: 900, step: 50, tools: 1, rad: m => 6 * cb(m / 400) },
    neutron: { ic: '💫', fa: 'ستاره‌ی نوترونی', en: 'Neutron Star', m0: 1800, lo: 1200, hi: 2800, step: 100, tools: 1, rad: m => 4.5 + 1.5 * cb(m / 1800) },
    blue: { ic: '🔵', fa: 'ابرغولِ آبی', en: 'Blue Supergiant', m0: 2600, lo: 1800, hi: 3400, step: 100, tools: 2, rad: m => 20 * cb(m / 2600) },
    blackhole: { ic: '⚫', fa: 'سیاه‌چاله', en: 'Black Hole', m0: 2500, lo: 800, hi: 3400, step: 100, tools: 2, rad: m => 5 + 3.2 * cb(m / 1000) }
  };
  N.KIND_LIST = Object.keys(N.KINDS);
  N.isKind = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(N.KINDS, k);   // ضد «constructor» و «__proto__» از ذخیره‌ی خراب
  const KIDX = {}; N.KIND_LIST.forEach((k, i) => { KIDX[k] = i; });
  const STARLIKE = { star: 1, dwarf: 1, neutron: 1, blue: 1 };
  N.isStar = k => !!STARLIKE[k];
  N.radius = (kind, m) => N.KINDS[kind].rad(m);

  /** نوعِ حاصل از ادغام */
  N.kindFor = (a, b) => {
    if (a.kind === 'blackhole' || b.kind === 'blackhole') return 'blackhole';
    const M = a.m + b.m, sa = STARLIKE[a.kind], sb = STARLIKE[b.kind];
    if (sa && sb) return a.m >= b.m ? a.kind : b.kind;
    if (sa) return a.kind; if (sb) return b.kind;
    return M >= 300 ? 'star' : M >= 4 ? 'planet' : M >= 0.5 ? 'moon' : 'comet';
  };
  /** سرعتِ مداریِ دایره‌ای در فاصله‌ی r از جرمِ M (با نرم‌سازیِ همین موتور) */
  N.vcirc = (M, r) => Math.sqrt(N.G * M * r * r / Math.pow(r * r + EPS2, 1.5));

  function rnd(sim) { let t = (sim.rs += 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const newStats = () => ({ merges: 0, absorbs: 0, ignites: 0, supernovas: 0, bhBorn: 0, orbits: 0, starOrbits: 0, ejects: 0, lost: 0 });

  /* ======================================================================= */
  N.create = function (o) {
    o = o || {};
    const sim = { bodies: [], time: 0, cap: o.cap || 12, nextId: 1, events: [], stats: newStats(), meta: { preset: null, edited: false, calm: 0 },
      rec: [], recMax: 80, lastRec: 0, rs: (o.seed || 1) >>> 0, dirty: true, minTau: 1, carry: 0, noRec: !!o.noRec };

    function mk(kind, m, x, y, vx, vy) { return { id: sim.nextId++, kind, m, x, y, vx: vx || 0, vy: vy || 0, ax: 0, ay: 0, r: N.radius(kind, m), par: 0, th: 0, acc: 0, wb: false, ej: false, orb: 0 }; }
    const emit = e => { if (sim.events.length < 200) sim.events.push(e); };
    const touchEdit = () => { sim.meta.edited = true; sim.meta.calm = 0; sim.dirty = true; };

    function accel() {
      const B = sim.bodies, n = B.length; let t2 = 1e9;
      for (let i = 0; i < n; i++) { B[i].ax = 0; B[i].ay = 0; }
      for (let i = 0; i < n; i++) {
        const bi = B[i];
        for (let j = i + 1; j < n; j++) {
          const bj = B[j], dx = bj.x - bi.x, dy = bj.y - bi.y, d2 = dx * dx + dy * dy + EPS2, d3 = d2 * Math.sqrt(d2), inv = N.G / d3;
          const fi = bj.m * inv, fj = bi.m * inv;
          bi.ax += fi * dx; bi.ay += fi * dy; bj.ax -= fj * dx; bj.ay -= fj * dy;
          const t = d3 / (N.G * (bi.m + bj.m)); if (t < t2) t2 = t;
        }
      }
      sim.minTau = Math.sqrt(t2);
    }

    /* ---------- ابرنو‌اختر ---------- */
    function supernova(b) {
      const M = b.m, x = b.x, y = b.y, free = Math.max(0, sim.cap - sim.bodies.length), k = Math.min(6, free);
      sim.stats.supernovas++; sim.stats.bhBorn++;
      emit({ t: 'supernova', x, y, m: M, id: b.id, debris: k });
      b.kind = 'blackhole'; b.m = M * 0.3; b.r = N.radius('blackhole', b.m); b.par = 0; b.acc = 0;
      const fresh = [];
      for (let i = 0; i < k; i++) {
        const a = rnd(sim) * TAU, sp = 330 + rnd(sim) * 170, d = b.r + 40;
        const c = mk('comet', 0.1, x + Math.cos(a) * d, y + Math.sin(a) * d, b.vx + Math.cos(a) * sp, b.vy + Math.sin(a) * sp); c.ej = true; fresh.push(c); sim.bodies.push(c);
      }
      sim.bodies.forEach(c => {
        if (c === b || fresh.indexOf(c) >= 0) return;
        const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy); if (d > 430 || d < 1e-6) return;
        const heavy = c.m >= 300 ? 0.2 : 1, f = 190 * Math.pow(1 - d / 430, 1.2) * heavy;
        c.vx += dx / d * f; c.vy += dy / d * f;
      });
      sim.dirty = true;
    }

    /* ---------- ادغام ---------- */
    function reach(a, b) {
      if (a.kind === 'blackhole' || b.kind === 'blackhole') { const bh = a.kind === 'blackhole' ? a : b, ot = bh === a ? b : a; return bh.r + (ot.kind === 'blackhole' ? ot.r : ot.r * 0.4); }
      return (a.r + b.r) * 0.7;
    }
    function merge(i, j) {
      const B = sim.bodies, a = B[i], b = B[j], big = (a.m > b.m || (a.m === b.m && a.id < b.id)) ? a : b, small = big === a ? b : a;
      const M = a.m + b.m, x = (a.m * a.x + b.m * b.x) / M, y = (a.m * a.y + b.m * b.y) / M, vx = (a.m * a.vx + b.m * b.vx) / M, vy = (a.m * a.vy + b.m * b.vy) / M;
      const wasStar = STARLIKE[big.kind] || big.kind === 'blackhole', kind = N.kindFor(a, b), bhInvolved = a.kind === 'blackhole' || b.kind === 'blackhole';
      const ids = [a.id, b.id];
      big.m = M; big.x = x; big.y = y; big.vx = vx; big.vy = vy; big.kind = kind; big.r = N.radius(kind, M); big.par = 0; big.acc = 0; big.wb = big.wb || small.wb;
      B.splice(B.indexOf(small), 1);
      sim.stats.merges++; sim.meta.calm = 0; sim.dirty = true;
      if (bhInvolved) { sim.stats.absorbs++; emit({ t: 'absorb', x, y, m: M, ids }); } else emit({ t: 'merge', x, y, m: M, ids, kind });
      if (!wasStar && STARLIKE[kind]) { sim.stats.ignites++; emit({ t: 'ignite', x, y, id: big.id }); }
      if (STARLIKE[big.kind] && big.m >= N.SN_MASS) supernova(big);
    }
    function collide() {
      for (let guard = 0; guard < 12; guard++) {
        const B = sim.bodies, n = B.length; let hit = false;
        for (let i = 0; i < n && !hit; i++) for (let j = i + 1; j < n; j++) {
          const a = B[i], b = B[j], dx = a.x - b.x, dy = a.y - b.y, r = reach(a, b);
          if (dx * dx + dy * dy < r * r) { merge(i, j); hit = true; break; }
        }
        if (!hit) break;
      }
    }

    /* ---------- ردیابیِ مدار (برای زنگ‌ها و آزمایش‌ها) و گریز ---------- */
    function track() {
      const B = sim.bodies, n = B.length; let M = 0, cvx = 0, cvy = 0, cx = 0, cy = 0;
      for (let i = 0; i < n; i++) { const b = B[i]; M += b.m; cvx += b.m * b.vx; cvy += b.m * b.vy; cx += b.m * b.x; cy += b.m * b.y; }
      cvx /= M; cvy /= M; cx /= M; cy /= M;
      for (let i = 0; i < n; i++) {
        const b = B[i]; let best = -1, bs = 0;
        for (let j = 0; j < n; j++) {
          if (j === i) continue; const c = B[j]; if (c.m < b.m || (c.m === b.m && c.id > b.id)) continue;
          const dx = c.x - b.x, dy = c.y - b.y, s = c.m / (dx * dx + dy * dy + EPS2); if (s > bs) { bs = s; best = j; }
        }
        if (best < 0) { b.par = 0; b.acc = 0; continue; }
        const c = B[best], dx = b.x - c.x, dy = b.y - c.y, th = Math.atan2(dy, dx), rr = Math.sqrt(dx * dx + dy * dy + EPS2);
        const rvx = b.vx - c.vx, rvy = b.vy - c.vy, e = 0.5 * (rvx * rvx + rvy * rvy) - N.G * (c.m + b.m) / rr, bound = e < 0;
        let phi = 0; for (let j = 0; j < n; j++) { if (j === i) continue; const q = B[j], ex = q.x - b.x, ey = q.y - b.y; phi += N.G * q.m / Math.sqrt(ex * ex + ey * ey + EPS2); }
        const wvx = b.vx - cvx, wvy = b.vy - cvy, sysBound = 0.5 * (wvx * wvx + wvy * wvy) - phi < 0;
        if (sysBound && M - b.m >= 300) b.wb = true;
        if (b.par === c.id && bound) {
          let d = th - b.th; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
          b.acc += d;
          if (Math.abs(b.acc) >= TAU) {
            b.acc -= Math.sign(b.acc) * TAU; b.orb++; sim.stats.orbits++;
            if (STARLIKE[b.kind] && STARLIKE[c.kind]) sim.stats.starOrbits++;
            emit({ t: 'orbit', id: b.id, kind: b.kind, r: rr, pk: c.kind });
          }
        } else { b.par = c.id; b.acc = 0; }
        b.th = th;
        if (b.wb && !b.ej && !sysBound && Math.hypot(b.x - cx, b.y - cy) > 1800) { b.ej = true; sim.stats.ejects++; sim.meta.calm = 0; emit({ t: 'eject', id: b.id, x: b.x, y: b.y }); }
      }
    }
    function cull() {
      const B = sim.bodies; let any = false;
      for (let i = B.length - 1; i >= 0; i--) {
        const b = B[i];
        if (!(b.x === b.x && b.y === b.y && b.vx === b.vx && b.vy === b.vy) || b.x * b.x + b.y * b.y > N.RMAX * N.RMAX) {
          emit({ t: 'lost', id: b.id, kind: b.kind }); sim.stats.lost++; sim.meta.calm = 0; B.splice(i, 1); any = true;
        }
      }
      if (any) sim.dirty = true;
    }

    /* ---------- یک گامِ پایه ---------- */
    function step(dt) {
      const B = sim.bodies, n = B.length;
      if (sim.dirty) { accel(); sim.dirty = false; }
      const k = Math.min(8, Math.max(1, Math.ceil(dt / (0.12 * sim.minTau)))), h = dt / k, hh = h * 0.5;
      for (let s = 0; s < k; s++) {
        for (let i = 0; i < n; i++) { const b = B[i]; b.vx += b.ax * hh; b.vy += b.ay * hh; b.x += b.vx * h; b.y += b.vy * h; }
        accel();
        for (let i = 0; i < n; i++) { const b = B[i]; b.vx += b.ax * hh; b.vy += b.ay * hh; }
      }
      sim.time += dt; sim.meta.calm += dt;
      collide(); cull(); if (sim.bodies.length > 1) track();
      return k;
    }
    sim.step = step;

    /* ---------- بافرِ بازگشت ---------- */
    function pack() {
      const B = sim.bodies, a = new Float64Array(B.length * 8);
      for (let i = 0; i < B.length; i++) { const b = B[i], o8 = i * 8; a[o8] = b.id; a[o8 + 1] = KIDX[b.kind]; a[o8 + 2] = b.m; a[o8 + 3] = b.x; a[o8 + 4] = b.y; a[o8 + 5] = b.vx; a[o8 + 6] = b.vy; a[o8 + 7] = b.wb ? 1 : 0; }
      return { t: sim.time, n: B.length, a };
    }
    function record() {
      if (sim.noRec) return; sim.rec.push(pack()); sim.lastRec = sim.time;
      while (sim.rec.length > sim.recMax) sim.rec.shift();
    }
    sim.setRewindWindow = sec => { sim.recMax = Math.max(8, Math.round(sec / N.REC_EVERY)); while (sim.rec.length > sim.recMax) sim.rec.shift(); };
    function unpack(snap, other, f, seg) {
      const out = [];
      for (let i = 0; i < snap.n; i++) {
        const o8 = i * 8, id = snap.a[o8], kind = N.KIND_LIST[snap.a[o8 + 1]], m = snap.a[o8 + 2];
        let x = snap.a[o8 + 3], y = snap.a[o8 + 4], vx = snap.a[o8 + 5], vy = snap.a[o8 + 6];
        if (other && other.n === snap.n && other.a[o8] === id) {
          const x1 = other.a[o8 + 3], y1 = other.a[o8 + 4], vx1 = other.a[o8 + 5], vy1 = other.a[o8 + 6];
          const f2 = f * f, f3 = f2 * f, h00 = 2 * f3 - 3 * f2 + 1, h10 = f3 - 2 * f2 + f, h01 = -2 * f3 + 3 * f2, h11 = f3 - f2;   // درون‌یابی هرمیت
          const nx = h00 * x + h10 * seg * vx + h01 * x1 + h11 * seg * vx1, ny = h00 * y + h10 * seg * vy + h01 * y1 + h11 * seg * vy1;
          vx += (vx1 - vx) * f; vy += (vy1 - vy) * f; x = nx; y = ny;
        }
        out.push({ id, kind, m, x, y, vx, vy, ax: 0, ay: 0, r: N.radius(kind, m), par: 0, th: 0, acc: 0, wb: snap.a[o8 + 7] === 1, ej: false, orb: 0 });
      }
      return out;
    }
    /** بازگرداندنِ زمان به اندازه‌ی dt ثانیه؛ زمانِ واقعاً بازگشته را برمی‌گرداند */
    sim.rewind = function (dt) {
      const R = sim.rec; if (!R.length || !(dt > 0)) return 0;
      const target = Math.max(R[0].t, sim.time - dt); if (target >= sim.time - 1e-9) return 0;
      let k = R.length - 1; while (k > 0 && R[k].t > target) k--;
      const a = R[k], b = R[k + 1], f = b && b.t > a.t ? (target - a.t) / (b.t - a.t) : 0;
      const prev = sim.time;
      sim.bodies = unpack(a, f > 0 ? b : null, f, b ? b.t - a.t : 0); R.length = k + 1;
      sim.time = target; sim.dirty = true; sim.carry = 0;
      if (target - a.t > 1e-6) { R.push(pack()); }
      sim.lastRec = sim.time; sim.meta.calm = 0;
      return prev - target;
    };
    sim.rewindSpan = () => (sim.rec.length ? sim.time - sim.rec[0].t : 0);

    /** پیشروی به اندازه‌ی «زمانِ دیواری» × سرعت. budget = سقفِ ارزیابیِ نیرو در هر فریم. زمانِ شبیه‌سازیِ انجام‌شده را برمی‌گرداند. */
    sim.advance = function (wall, speed, budget) {
      speed = speed || 1; budget = budget || 700;
      sim.carry += Math.min(Math.max(wall, 0), 0.05) * speed;
      let done = 0, evals = 0; const DT = N.DT;
      while (sim.carry >= DT && evals < budget) { evals += step(DT); sim.carry -= DT; done += DT; if (sim.time - sim.lastRec >= N.REC_EVERY) record(); }
      if (sim.carry >= DT) sim.carry = 0;
      return done;
    };

    /* ---------- ویرایش ---------- */
    sim.canAdd = () => sim.bodies.length < sim.cap;
    sim.add = function (kind, m, x, y, vx, vy) {
      if (!N.isKind(kind) || sim.bodies.length >= sim.cap) return null;
      const b = mk(kind, m, x, y, vx, vy); sim.bodies.push(b); touchEdit(); return b;
    };
    sim.get = id => { for (let i = 0; i < sim.bodies.length; i++) if (sim.bodies[i].id === id) return sim.bodies[i]; return null; };
    sim.remove = id => { const i = sim.bodies.findIndex(b => b.id === id); if (i < 0) return false; sim.bodies.splice(i, 1); touchEdit(); return true; };
    sim.setMass = function (id, m) {
      const b = sim.get(id); if (!b) return false; const K = N.KINDS[b.kind];
      b.m = Math.max(0.01, m); b.r = N.radius(b.kind, b.m); b.par = 0; b.acc = 0; touchEdit();
      if (STARLIKE[b.kind] && b.m >= N.SN_MASS) { emit({ t: 'merge', x: b.x, y: b.y, m: b.m, ids: [b.id], kind: b.kind }); supernova(b); }
      else if (!STARLIKE[b.kind] && b.kind !== 'blackhole') { const k2 = b.m >= 300 ? 'star' : b.m >= 4 ? 'planet' : b.m >= 0.5 ? 'moon' : 'comet'; if (k2 !== b.kind) { if (k2 === 'star') { sim.stats.ignites++; emit({ t: 'ignite', x: b.x, y: b.y, id: b.id }); } b.kind = k2; b.r = N.radius(k2, b.m); } }
      void K; return true;
    };
    /** سرعت را مداریِ دایره‌ای می‌کند حولِ قوی‌ترین جاذبه‌ی سنگین‌تر. true اگر ممکن بود. */
    sim.circularize = function (id) {
      const b = sim.get(id); if (!b) return false; let best = null, bs = 0;
      sim.bodies.forEach(c => { if (c === b || c.m < b.m || (c.m === b.m && c.id > b.id)) return; const dx = c.x - b.x, dy = c.y - b.y, s = c.m / (dx * dx + dy * dy + EPS2); if (s > bs) { bs = s; best = c; } });
      if (!best) return false;
      const dx = b.x - best.x, dy = b.y - best.y, r = Math.hypot(dx, dy); if (r < 1e-6) return false;
      const rvx = b.vx - best.vx, rvy = b.vy - best.vy, dir = (dx * rvy - dy * rvx) >= 0 ? 1 : -1, v = N.vcirc(best.m + b.m, r) * dir;
      b.vx = best.vx - dy / r * v; b.vy = best.vy + dx / r * v; b.wb = true; touchEdit(); return true;
    };
    sim.clear = function () { sim.bodies = []; sim.time = 0; sim.carry = 0; sim.rec = []; sim.lastRec = 0; sim.events.length = 0; sim.stats = newStats(); sim.meta = { preset: null, edited: false, calm: 0 }; sim.dirty = true; };
    /** جایگزینی کلِ جهان: list = [{kind,m,x,y,vx,vy}] */
    sim.load = function (list, meta) {
      sim.clear(); (list || []).slice(0, sim.cap).forEach(s => { if (s && N.isKind(s.kind)) sim.bodies.push(mk(s.kind, s.m, s.x, s.y, s.vx, s.vy)); });
      sim.meta.preset = (meta && meta.preset) || null; sim.dirty = true; record(); return sim;
    };
    /** نمونه‌ی سبک و قابل ذخیره‌ی جهان */
    sim.snapshot = () => sim.bodies.map(b => ({ k: b.kind, m: +b.m.toFixed(3), x: +b.x.toFixed(2), y: +b.y.toFixed(2), vx: +b.vx.toFixed(3), vy: +b.vy.toFixed(3) }));
    sim.restoreSnapshot = function (arr) {
      const list = (Array.isArray(arr) ? arr : []).filter(s => s && N.isKind(s.k) && isFinite(s.m) && s.m > 0 && isFinite(s.x) && isFinite(s.y)).map(s => ({ kind: s.k, m: s.m, x: s.x, y: s.y, vx: s.vx || 0, vy: s.vy || 0 }));
      return sim.load(list);
    };
    sim.drain = () => { const e = sim.events; sim.events = []; return e; };

    /* ---------- کمیت‌ها ---------- */
    sim.energy = function () {
      const B = sim.bodies; let k = 0, u = 0;
      for (let i = 0; i < B.length; i++) { const a = B[i]; k += 0.5 * a.m * (a.vx * a.vx + a.vy * a.vy); for (let j = i + 1; j < B.length; j++) { const b = B[j], dx = a.x - b.x, dy = a.y - b.y; u -= N.G * a.m * b.m / Math.sqrt(dx * dx + dy * dy + EPS2); } }
      return { k, u, e: k + u };
    };
    sim.momentum = () => { let px = 0, py = 0; sim.bodies.forEach(b => { px += b.m * b.vx; py += b.m * b.vy; }); return { x: px, y: py }; };
    sim.com = () => { let M = 0, x = 0, y = 0; sim.bodies.forEach(b => { M += b.m; x += b.m * b.x; y += b.m * b.y; }); return M ? { x: x / M, y: y / M, m: M } : { x: 0, y: 0, m: 0 }; };

    /** پیش‌نمایشِ مسیرِ یک جرمِ تازه (بدونِ دست‌زدن به جهانِ واقعی). خروجی: {pts:[x0,y0,x1,y1…], end:'ok'|'merge'|'lost'} */
    sim.predict = function (kind, m, x, y, vx, vy, T) {
      const c = N.create({ cap: sim.cap + 1, seed: sim.rs, noRec: true });
      c.bodies = sim.bodies.map(b => ({ id: b.id, kind: b.kind, m: b.m, x: b.x, y: b.y, vx: b.vx, vy: b.vy, ax: 0, ay: 0, r: b.r, par: 0, th: 0, acc: 0, wb: b.wb, ej: true, orb: 0 }));
      c.nextId = sim.nextId + 1; const p = { id: sim.nextId, kind, m, x, y, vx, vy, ax: 0, ay: 0, r: N.radius(kind, m), par: 0, th: 0, acc: 0, wb: false, ej: true, orb: 0 }; c.bodies.push(p); c.dirty = true;
      const pts = [x, y], steps = Math.ceil(T / N.DT); let end = 'ok';
      for (let s = 0; s < steps; s++) {
        c.step(N.DT);
        const ev = c.events; let hit = false; for (let q = 0; q < ev.length; q++) if ((ev[q].t === 'merge' || ev[q].t === 'absorb') && ev[q].ids && ev[q].ids.indexOf(p.id) >= 0) hit = true;
        if (hit) { end = 'merge'; pts.push(c.com().x, c.com().y); break; }
        c.events.length = 0;
        if (c.bodies.indexOf(p) < 0) { end = 'lost'; break; }
        if (s % 4 === 3) pts.push(p.x, p.y);
      }
      return { pts, end };
    };
    return sim;
  };

  /* ======================================================================= */
  /* ---------- پیش‌تنظیم‌ها ---------- */
  const around = (list, pi, kind, m, r, ang, f) => {
    const p = list[pi], v = N.vcirc(p.m + m, r) * (f == null ? 1 : f);
    list.push({ kind, m, x: p.x + r * Math.cos(ang), y: p.y + r * Math.sin(ang), vx: p.vx - v * Math.sin(ang), vy: p.vy + v * Math.cos(ang) });
    return list.length - 1;
  };
  const centered = list => {
    let M = 0, px = 0, py = 0, cx = 0, cy = 0; list.forEach(b => { M += b.m; px += b.m * b.vx; py += b.m * b.vy; cx += b.m * b.x; cy += b.m * b.y; });
    list.forEach(b => { b.vx -= px / M; b.vy -= py / M; b.x -= cx / M; b.y -= cy / M; }); return list;
  };
  const star0 = (m) => ({ kind: 'star', m: m || 1000, x: 0, y: 0, vx: 0, vy: 0 });
  N.helpers = { around, centered, star0 };

  /** ثابت‌های رقصِ هشت‌شکل (Chenciner–Montgomery)، بی‌بُعد با G=m=1 */
  const F8 = { p: [0.97000436, -0.24308753], v3: [-0.93240737, -0.86473146], T: 6.32591398 };
  N.FIG8 = { lambda: 120, mass: 314 };
  N.fig8Period = () => F8.T * Math.sqrt(Math.pow(N.FIG8.lambda, 3) / (N.G * N.FIG8.mass));

  const mulberry = seed => { const r = { s: seed }; return () => { let t = (r.s += 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* هر پیش‌تنظیم با جست‌وجوی عددی تنظیم شده تا دست‌کم چند دقیقه پایدار بماند (به‌جز آن‌هایی که قرار است برخورد کنند). */
  N.PRESETS = [
    { id: 'solar', ic: '☀️', fa: 'منظومه‌ی کوچکِ خورشیدی', en: 'Little Solar System', dfa: 'یک ستاره، چهار سیاره، یک ماه و یک دنباله‌دار؛ مثل خانه.', den: 'One star, four planets, a moon and a comet — like home.',
      build() {
        const L = [star0()]; around(L, 0, 'planet', 4, 85, 0.4); around(L, 0, 'planet', 5, 145, 2.5); const p3 = around(L, 0, 'planet', 6, 246, 4.4);
        around(L, p3, 'moon', 0.5, 10, 1); around(L, 0, 'planet', 8, 418, 5.7); around(L, 0, 'comet', 0.1, 480, 1.3, 0.8); return centered(L);
      } },
    { id: 'binary', ic: '💞', fa: 'دوستاره', en: 'Binary Stars', dfa: 'دو ستاره‌ی هم‌وزن دور هم می‌چرخند؛ یک سیاره دور هر دو و یکی دورِ یکی از آن‌ها.', den: 'Two equal stars circle each other; one planet circles both, another hugs one star.',
      build() {
        const m = 800, d = 140, a = N.G * m * d / Math.pow(d * d + EPS2, 1.5), v = Math.sqrt(a * d / 2);
        const L = [{ kind: 'star', m, x: -d / 2, y: 0, vx: 0, vy: -v }, { kind: 'star', m, x: d / 2, y: 0, vx: 0, vy: v }];
        around(L, 0, 'planet', 6, 18, 1.2); const cm = [{ kind: 'star', m: 2 * m, x: 0, y: 0, vx: 0, vy: 0 }]; around(cm, 0, 'planet', 12, 380, 4.0); L.push(cm[1]); return centered(L);
      } },
    { id: 'figure8', ic: '♾️', fa: 'رقصِ هشت‌شکل', en: 'Figure‑Eight Dance', dfa: 'سه ستاره‌ی هم‌وزن روی یک مسیرِ هشت‌شکل یکدیگر را دنبال می‌کنند. (کشفِ سال ۲۰۰۰)', den: 'Three equal stars chase each other along one figure‑eight. (Found in 2000.)',
      build() {
        const lam = N.FIG8.lambda, m = N.FIG8.mass, u = Math.sqrt(N.G * m / lam), px = F8.p[0] * lam, py = F8.p[1] * lam, vx = -F8.v3[0] * u / 2, vy = -F8.v3[1] * u / 2;
        return [{ kind: 'star', m, x: px, y: py, vx, vy }, { kind: 'star', m, x: -px, y: -py, vx, vy }, { kind: 'star', m, x: 0, y: 0, vx: F8.v3[0] * u, vy: F8.v3[1] * u }];
      } },
    { id: 'lagrange', ic: '🔺', fa: 'تروجان‌ها', en: 'Trojans', dfa: 'دو سنگِ کوچک در نقطه‌های لاگرانژِ یک سیاره همراهش می‌دوند.', den: 'Two tiny rocks ride in a planet’s Lagrange points.',
      build() {
        const M = 1000, m = 30, L = 250, a = N.G * (M + m) * L / Math.pow(L * L + EPS2, 1.5), w = Math.sqrt(a / L);
        const cx = L * m / (M + m), pos = [[-cx, 0, M, 'star'], [L - cx, 0, m, 'planet'], [L * 0.5 - cx, L * Math.sin(Math.PI / 3), 0.2, 'comet'], [L * 0.5 - cx, -L * Math.sin(Math.PI / 3), 0.2, 'comet']];
        return pos.map(p => ({ kind: p[3], m: p[2], x: p[0], y: p[1], vx: -w * p[1], vy: w * p[0] }));
      } },
    { id: 'resonance', ic: '🎼', fa: 'زنجیره‌ی تشدید', en: 'Resonance Chain', dfa: 'سه سیاره با دوره‌های ۱ : ۲ : ۴؛ هر چند ثانیه همه دوباره هم‌راستا می‌شوند.', den: 'Three planets with periods 1 : 2 : 4 — they realign again and again.',
      build() { const L = [star0()]; around(L, 0, 'planet', 14, 100, 0); around(L, 0, 'planet', 18, 158.7, 2.094); around(L, 0, 'planet', 22, 252, 4.189); return centered(L); } },
    { id: 'slingshot', ic: '🏹', fa: 'تیرکمانِ گرانش', en: 'Gravity Slingshot', dfa: 'دنباله‌داری از دور می‌رسد، از کنارِ سیاره‌ی سنگین شتاب می‌گیرد و برای همیشه می‌رود.', den: 'A comet falls in, steals speed from a heavy planet and leaves for good.',
      build() { const L = [star0()]; around(L, 0, 'planet', 80, 230, 0); L.push({ kind: 'comet', m: 0.1, x: 464, y: -124, vx: -82.1, vy: -22 }); return centered(L); } },
    { id: 'supernova', ic: '💥', fa: 'دو غول، یک انفجار', en: 'Two Giants, One Blast', dfa: 'دو ستاره‌ی غول به هم می‌افتند. جرمِ مجموع از مرز می‌گذرد… ▶ را بزن و تماشا کن.', den: 'Two giant stars fall together. Their combined mass crosses the limit… press ▶ and watch.',
      build() { const L = [{ kind: 'star', m: 1800, x: -310, y: 0, vx: 0, vy: 0 }, { kind: 'star', m: 1800, x: 310, y: 0, vx: 0, vy: 0 }]; around(L, 0, 'planet', 8, 44, 1); around(L, 1, 'planet', 8, 44, 4); L.push({ kind: 'planet', m: 30, x: 0, y: 520, vx: -N.vcirc(3600, 520), vy: 0 }); return centered(L); } },
    { id: 'blackhole', ic: '⚫', fa: 'مهمانیِ سیاه‌چاله', en: 'Black Hole Party', dfa: 'یک سیاه‌چاله و پنج مهمان با مدارهای گوناگون؛ یکی از آن‌ها هرگز برنمی‌گردد.', den: 'A black hole and five guests on different orbits — one never comes back.',
      build() {
        const L = [{ kind: 'blackhole', m: 2000, x: 0, y: 0, vx: 0, vy: 0 }]; around(L, 0, 'moon', 1, 60, 0.3); around(L, 0, 'planet', 6, 120, 2.0); around(L, 0, 'planet', 8, 250, 3.6, 0.9);
        around(L, 0, 'comet', 0.1, 330, 5.0, 0.55); around(L, 0, 'comet', 0.1, 380, 1.1, 0.15); return centered(L);
      } },
    { id: 'swarm', ic: '💍', fa: 'زایشِ سیاره‌ها', en: 'Planet Birth', dfa: 'ده ریزسنگ دورِ یک ستاره؛ آرام‌آرام به هم می‌چسبند و سیاره می‌سازند.', den: 'Ten pebbles around a star slowly stick together and build planets.',
      build() {
        const L = [star0()], rn = mulberry(77);
        for (let i = 0; i < 10; i++) around(L, 0, 'moon', 0.5 * (0.7 + rn() * 0.6), 130 + i * 15 + rn() * 3, i * 0.628 + rn() * 0.3);
        around(L, 0, 'planet', 6, 350, 2.5); return centered(L);
      } }
  ];
  N.preset = id => N.PRESETS.find(p => p.id === id) || null;

  /* ---------- آزمایش‌ها ---------- */
  N.EXPERIMENTS = [
    { id: 'orbit', ic: '🪐', fa: 'نخستین مدار', en: 'First Orbit', dfa: 'کاری کن که یک جرم یک دورِ کاملِ مداری دور یک جرمِ سنگین‌تر بزند.', den: 'Make a body complete one full orbit around a heavier one.', rew: { s: 30, c: 0 }, test: s => s.stats.orbits >= 1 },
    { id: 'merge', ic: '🤝', fa: 'نخستین ادغام', en: 'First Merger', dfa: 'دو جرم را به هم برسان تا یکی شوند.', den: 'Make two bodies collide into one.', rew: { s: 30, c: 0 }, test: s => s.stats.merges >= 1 },
    { id: 'ignite', ic: '🔥', fa: 'ستاره‌سازی', en: 'Star Maker', dfa: 'سیاره‌ها را آن‌قدر ادغام کن که جرمشان به حدِ ستاره برسد و روشن شود (≥ ۳۰۰).', den: 'Merge planets until the lump is heavy enough to ignite (≥ 300).', rew: { s: 70, c: 0 }, test: s => s.stats.ignites >= 1 },
    { id: 'binary', ic: '💞', fa: 'قصه‌ی دو ستاره', en: 'A Tale of Two Stars', dfa: 'دو ستاره را وادار کن دو بار دور هم بچرخند.', den: 'Get two stars to orbit each other twice.', rew: { s: 70, c: 0 }, test: s => s.stats.starOrbits >= 2 },
    { id: 'figure8', ic: '♾️', fa: 'هشتِ کامل', en: 'The Full Eight', dfa: 'پیش‌تنظیمِ «رقصِ هشت‌شکل» را دست‌نخورده ۳۰ ثانیه اجرا کن.', den: 'Run the “Figure‑Eight Dance” preset untouched for 30 seconds.', rew: { s: 100, c: 1 }, test: s => s.meta.preset === 'figure8' && !s.meta.edited && s.time >= 30 && s.bodies.length === 3 },
    { id: 'calm', ic: '🧘', fa: 'منظومه‌ی آرام', en: 'Peaceful System', dfa: 'با دست‌کم ۴ جرم، ۹۰ ثانیه (زمانِ شبیه‌سازی) بدونِ ادغام و گریز بگذران.', den: 'Keep 4+ bodies for 90 sim‑seconds with no merge, loss or edit.', rew: { s: 80, c: 1 }, test: s => s.bodies.length >= 4 && s.meta.calm >= 90 },
    { id: 'supernova', ic: '💥', fa: 'ابرنو‌اختر', en: 'Supernova', dfa: 'ستاره‌ای را از ۳۵۰۰ جرم بگذران تا منفجر شود.', den: 'Push a star past 3500 mass until it explodes.', rew: { s: 80, c: 1 }, test: s => s.stats.supernovas >= 1 },
    { id: 'blackhole', ic: '⚫', fa: 'تولدِ سیاه‌چاله', en: 'Black Hole Born', dfa: 'سیاه‌چاله‌ای را از خاکسترِ یک ابرنو‌اختر بساز.', den: 'Make a black hole from a supernova’s ashes.', rew: { s: 90, c: 0 }, test: s => s.stats.bhBorn >= 1 },
    { id: 'eat3', ic: '🍽️', fa: 'اشتهای سیاه', en: 'Hungry Dark', dfa: 'یک سیاه‌چاله را وادار کن سه جرم ببلعد.', den: 'Let a black hole swallow three bodies.', rew: { s: 90, c: 1 }, test: s => s.stats.absorbs >= 3 },
    { id: 'eject', ic: '🏹', fa: 'گریزِ میان‌ستاره‌ای', en: 'Interstellar Escape', dfa: 'جرمی را که به ستاره‌ای بسته بود، چنان بتاب که برای همیشه برود.', den: 'Fling a star‑bound body away so hard it escapes forever.', rew: { s: 80, c: 0 }, test: s => s.stats.ejects >= 1 }
  ];
  N.experiment = id => N.EXPERIMENTS.find(e => e.id === id) || null;

  ORB.nbody = N;
  if (typeof module !== 'undefined' && module.exports) module.exports = N;
})(typeof window !== 'undefined' ? window : globalThis);
