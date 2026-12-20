/* تست فیزیک: قطعیت، صحت انتگرال‌گیر (مدار دایره‌ای)، کرم‌چاله، دروازه، غبار، مدار */
global.ORB = {};
const path = require('path'), root = path.join(__dirname, '..', '..', 'www', 'js'), assert = require('assert');
require(path.join(root, 'core/util.js')); require(path.join(root, 'core/rng.js'));
const P = require(path.join(root, 'game/phys.js'));
const base = () => ({ bodies: [], obj: { tb: -1, tr: 40, dust: [], gates: [], dustReq: false }, probe: { vmax: 380, tmax: 14, shots: 6, prev: 9 }, pad: { a: -Math.PI / 2 } });

/* ۱) مدار دایره‌ای حول ستاره: شعاع باید پایدار بماند */
{
  const m = base(), D = 250, mu = 1e7, eps = 25;
  m.bodies.push({ kind: 'home', x: 500 + D, y: 800 + 44, r: 34, mu: 0 });
  m.bodies.push({ kind: 'star', x: 500, y: 800, r: 50, mu, eps });
  const a = mu * D / Math.pow(D * D + eps * eps, 1.5), vc = Math.sqrt(a * D), pow = vc / m.probe.vmax;
  let rmin = 1e9, rmax = 0;
  const tab = P.table(m, 6), r = P.run(m, tab, -Math.PI / 2, pow, { T: 6, onStep: st => { const d = Math.hypot(st.x - 500, st.y - 800); rmin = Math.min(rmin, d); rmax = Math.max(rmax, d); } });
  assert(r.st.alive, 'probe should survive'); assert(rmax / rmin < 1.02, 'circular orbit drift ' + (rmax / rmin));
  console.log('  orbit drift', (rmax / rmin).toFixed(5));
}
/* ۲) قطعیت: دو اجرای یکسان */
{
  const m = base(); m.bodies.push({ kind: 'home', x: 500, y: 1500, r: 34, mu: 0 }); m.bodies.push({ kind: 'star', x: 520, y: 900, r: 50, mu: 9e6, eps: 27 });
  m.bodies.push({ kind: 'planet', x: 0, y: 0, r: 26, mu: 2e6, rail: { cx: 520, cy: 900, R: 300, w: 0.4, ph: 1, pi: -1 } });
  const tab = P.table(m, 14), r1 = P.run(m, tab, -1.7, .6), r2 = P.run(m, P.table(m, 14), -1.7, .6);
  assert.strictEqual(r1.st.x, r2.st.x); assert.strictEqual(r1.st.k, r2.st.k);
  /* جدول با k0 باید با posAt یکی باشد */
  const t2 = P.table(m, 3, 120), tmp = [0, 0]; P.posAt(m, 2, (120 + 50) / 60, tmp);
  assert(Math.abs(t2.pos[(50 * 3 + 2) * 2] - tmp[0]) < 1e-9 && Math.abs(t2.pos[(50 * 3 + 2) * 2 + 1] - tmp[1]) < 1e-9);
}
/* ۳) کرم‌چاله: ورودی → خروجی با همان جهت سرعت */
{
  const m = base(); m.bodies.push({ kind: 'home', x: 500, y: 1500, r: 34, mu: 0 });
  m.bodies.push({ kind: 'wormhole', x: 500, y: 1100, r: 28, mu: 0, pair: 2 }); m.bodies.push({ kind: 'wormhole', x: 800, y: 500, r: 28, mu: 0, pair: 1 });
  let ev = null; const tab = P.table(m, 6), r = P.run(m, tab, -Math.PI / 2, .5, { T: 6, onStep: st => { if (st.ev && st.ev.t === 'portal') ev = st.ev; } });
  assert(ev && Math.abs(ev.x - 800) < 60 && ev.y < 520 + 0, 'portal exit'); assert(r.st.portals === 1);
}
/* ۴) دروازه‌ی ترتیبی و غبار */
{
  const m = base(); m.bodies.push({ kind: 'home', x: 500, y: 1500, r: 34, mu: 0 }); m.bodies.push({ kind: 'target', x: 500, y: 300, r: 30, mu: 0 });
  m.obj.tb = 1; m.obj.tr = 40; m.obj.gates = [{ x: 500, y: 1000, nx: 0, ny: -1, hw: 50 }, { x: 500, y: 700, nx: 0, ny: -1, hw: 50 }]; m.obj.dust = [{ x: 500, y: 900 }, { x: 560, y: 600 }];
  const tab = P.table(m, 14), r = P.run(m, tab, -Math.PI / 2, .6);
  assert(r.st.success && r.st.gate === 2 && r.st.nd === 1, 'gate/dust: ' + JSON.stringify([r.st.success, r.st.gate, r.st.nd]));
  assert.strictEqual(P.starsFor(m, true, 1, 1), 2); assert.strictEqual(P.starsFor(m, true, 2, 1), 3); assert.strictEqual(P.starsFor(m, true, 2, 3), 2); assert.strictEqual(P.starsFor(m, false, 2, 1), 0);
  /* هدف بدون تکمیل = بی‌خطر (tease) */
  m.obj.dust = [{ x: 100, y: 900 }]; m.obj.dustReq = true; P.invalidate(m); const r2 = P.run(m, P.table(m, 14), -Math.PI / 2, .6);
  assert(!r2.st.success && r2.st.alive !== false || r2.st.reason === 'timeout' || r2.st.reason === 'lost', 'tease should not kill: ' + r2.st.reason);
}
/* ۵) ستاره می‌سوزاند، سیاه‌چاله می‌بلعد، خانه مصونیت اولیه دارد */
{
  const m = base(); m.bodies.push({ kind: 'home', x: 500, y: 1500, r: 34, mu: 0 }); m.bodies.push({ kind: 'star', x: 500, y: 1100, r: 50, mu: 0, eps: 10 });
  assert.strictEqual(P.run(m, P.table(m, 5), -Math.PI / 2, .5).st.reason, 'burn');
  m.bodies[1].kind = 'blackhole'; P.invalidate(m); assert.strictEqual(P.run(m, P.table(m, 5), -Math.PI / 2, .5).st.reason, 'absorb');
  const h = base(); h.bodies.push({ kind: 'home', x: 500, y: 1500, r: 34, mu: 0 }); const r = P.run(h, P.table(h, 2), -0.21, .3, { T: 0.3 }); assert(r.st.alive, 'grace');
}
/* ۶) نوار مداری */
{
  const m = base(), D = 250, mu = 1e7, eps = 25; m.bodies.push({ kind: 'home', x: 500 + D, y: 844, r: 34, mu: 0 }); m.bodies.push({ kind: 'star', x: 500, y: 800, r: 50, mu, eps });
  m.obj.orbit = { b: 1, rIn: D * .74, rOut: D * 1.32, hold: 3 }; const a = mu * D / Math.pow(D * D + eps * eps, 1.5), pow = Math.sqrt(a * D) / 380;
  const r = P.run(m, P.table(m, 14), -Math.PI / 2, pow); assert(r.st.success && r.st.t < 4, 'orbit success t=' + r.st.t);
  const r2 = P.run(m, P.table(m, 14), -Math.PI / 2, pow * 1.9); assert(!r2.st.success, 'escape should fail');
}
console.log('phys tests OK');
