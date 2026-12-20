/* تست‌های موتور N‑جسمِ ساندباکس: node tools/tests/test_nbody.js */
global.ORB = {};
const assert = require('assert');
const N = require(require('path').join(__dirname, '..', '..', 'www', 'js', 'game', 'nbody.js'));
const { around, centered, star0 } = N.helpers;
let n = 0; const ok = (name, fn) => { fn(); n++; };
const run = (s, T, speed) => { while (s.time < T) s.advance(1 / 60, speed || 1, 6000); return s; };
const mk = (cap, seed) => N.create({ cap: cap || 12, seed: seed || 1 });
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' expected ' + a + ' ≈ ' + b + ' (tol ' + tol + ')');

/* --- ۱) مدار دایره‌ایِ دوجسمی: انرژی، شعاع و شمارش دور --- */
ok('two-body circular orbit', () => {
  const L = [star0()]; around(L, 0, 'planet', 4, 150, 0.7); const s = mk(); s.load(centered(L));
  const e0 = s.energy().e, id = s.bodies[1].id; let rmin = 1e9, rmax = 0;
  while (s.time < 150) { s.advance(1 / 60, 1, 6000); const a = s.bodies[0], b = s.get(id), r = Math.hypot(a.x - b.x, a.y - b.y); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
  near(150, rmin, 2.5, 'rmin'); near(150, rmax, 2.5, 'rmax');
  assert.ok(Math.abs((s.energy().e - e0) / e0) < 1e-4, 'energy drift');
  const T = 2 * Math.PI * 150 / N.vcirc(1004, 150); near(Math.floor(150 / T), s.stats.orbits, 1, 'orbit count');
});

/* --- ۲) پایستگیِ تکانه و انرژی در منظومه‌ی بدونِ ادغام --- */
ok('momentum conserved without merges', () => {
  const s = mk(); s.load(N.preset('lagrange').build()); const p0 = s.momentum(), e0 = s.energy().e; run(s, 120);
  const p1 = s.momentum(); assert.ok(Math.hypot(p1.x - p0.x, p1.y - p0.y) < 1e-6, 'momentum drift ' + Math.hypot(p1.x - p0.x, p1.y - p0.y));
  assert.ok(Math.abs((s.energy().e - e0) / e0) < 1e-3, 'energy drift');
  assert.strictEqual(s.bodies.length, 4);
});

/* --- ۳) رقصِ هشت‌شکل پایدار می‌ماند و دوره‌اش ≈ ۱۰ ثانیه است --- */
ok('figure-eight is stable', () => {
  const T = N.fig8Period(); near(10, T, 0.05, 'period');
  const s = mk(); s.load(N.preset('figure8').build(), { preset: 'figure8' }); let maxR = 0, minD = 1e9; const e0 = s.energy().e;
  while (s.time < T * 8) { s.advance(1 / 60, 1, 6000); s.bodies.forEach(b => { maxR = Math.max(maxR, Math.hypot(b.x, b.y)); }); for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) minD = Math.min(minD, Math.hypot(s.bodies[i].x - s.bodies[j].x, s.bodies[i].y - s.bodies[j].y)); }
  assert.strictEqual(s.bodies.length, 3); assert.ok(maxR < 160, 'maxR ' + maxR); assert.ok(minD > 60, 'minD ' + minD); assert.ok(Math.abs((s.energy().e - e0) / e0) < 1e-3);
  assert.strictEqual(s.stats.merges, 0);
});

/* --- ۴) ادغام: پایستگیِ جرم و تکانه، نوعِ حاصل --- */
ok('merge conserves mass & momentum', () => {
  const s = mk(); const a = s.add('planet', 30, -40, 0, 20, 5), b = s.add('planet', 10, 40, 0, -60, -5);
  const M0 = a.m + b.m, px = a.m * a.vx + b.m * b.vx, py = a.m * a.vy + b.m * b.vy; run(s, 8);
  assert.strictEqual(s.bodies.length, 1); const c = s.bodies[0]; near(M0, c.m, 1e-9); near(px, c.m * c.vx, 1e-6); near(py, c.m * c.vy, 1e-6); assert.strictEqual(c.kind, 'planet'); assert.strictEqual(s.stats.merges, 1);
  const ev = s.drain().filter(e => e.t === 'merge'); assert.strictEqual(ev.length, 1);
});
ok('kindFor rules', () => {
  const k = N.kindFor;
  assert.strictEqual(k({ kind: 'planet', m: 100 }, { kind: 'planet', m: 100 }), 'planet'); assert.strictEqual(k({ kind: 'planet', m: 200 }, { kind: 'planet', m: 150 }), 'star');
  assert.strictEqual(k({ kind: 'moon', m: 1 }, { kind: 'comet', m: 0.1 }), 'moon'); assert.strictEqual(k({ kind: 'moon', m: 3 }, { kind: 'moon', m: 3 }), 'planet'); assert.strictEqual(k({ kind: 'comet', m: 0.1 }, { kind: 'comet', m: 0.1 }), 'comet');
  assert.strictEqual(k({ kind: 'star', m: 1000 }, { kind: 'planet', m: 100 }), 'star'); assert.strictEqual(k({ kind: 'blackhole', m: 1000 }, { kind: 'star', m: 1000 }), 'blackhole'); assert.strictEqual(k({ kind: 'dwarf', m: 400 }, { kind: 'neutron', m: 1500 }), 'neutron');
});
ok('planets ignite into a star', () => {
  const s = mk(); s.add('planet', 120, -20, 0, 0, 0); s.add('planet', 120, 20, 0, 0, 0); s.add('planet', 100, 0, 30, 0, 0); run(s, 15);
  assert.strictEqual(s.bodies.length, 1); assert.strictEqual(s.bodies[0].kind, 'star'); assert.strictEqual(s.stats.ignites, 1); assert.ok(s.drain().some(e => e.t === 'ignite'));
});

/* --- ۵) ابرنو‌اختر --- */
ok('supernova: remnant, debris, cap', () => {
  const s = mk(12); const a = s.add('star', 1800, -60, 0, 0, 0), b = s.add('star', 1800, 60, 0, 0, 0); void a; void b; run(s, 6);
  assert.strictEqual(s.stats.supernovas, 1); assert.strictEqual(s.stats.bhBorn, 1); const bh = s.bodies.find(x => x.kind === 'blackhole'); assert.ok(bh); near(3600 * 0.3, bh.m, 1e-6);
  const sn = s.drain().filter(e => e.t === 'supernova'); assert.strictEqual(sn.length, 1); assert.strictEqual(sn[0].debris, 6, 'six debris comets'); assert.ok(s.bodies.filter(x => x.kind === 'comet').length + s.stats.lost >= 5, 'most debris escaped');
  const t = mk(3); t.add('star', 1800, -60, 0, 0, 0); t.add('star', 1800, 60, 0, 0, 0); run(t, 6); assert.ok(t.bodies.length <= 3, 'cap respected: ' + t.bodies.length);
});
ok('setMass past the limit explodes immediately', () => {
  const s = mk(); const b = s.add('star', 1000, 0, 0, 0, 0); s.setMass(b.id, 3600); assert.strictEqual(s.stats.supernovas, 1); assert.strictEqual(b.kind, 'blackhole');
  const p = s.add('planet', 10, 100, 0, 0, 0); void p; const c = s.add('planet', 20, 0, 0, 0, 0); s.setMass(c.id, 400); assert.strictEqual(c.kind, 'star'); assert.strictEqual(s.stats.ignites >= 1, true);
});

/* --- ۶) بازگشتِ زمان --- */
ok('rewind restores the past', () => {
  const mkSim = () => { const s = N.create({ cap: 12, seed: 9 }); s.load(N.preset('solar').build()); return s; };
  const ref = mkSim(); run(ref, 6); const want = ref.bodies.map(b => [b.x, b.y]);
  const s = mkSim(); run(s, 14); const got0 = s.rewind(8); near(8, got0, 0.3, 'rewound span'); near(6, s.time, 0.3, 'time');
  const dt6 = s.time - 6; assert.ok(Math.abs(dt6) < 0.3); s.rewind(0); // no-op
  // مقایسه‌ی مکان‌ها با اجرای مرجع در همان زمان (تفاوتِ زمانی کوچک را با سرعت جبران می‌کنیم)
  s.bodies.forEach((b, i) => { const sp = Math.hypot(b.vx, b.vy); const d = Math.hypot(b.x - want[i][0], b.y - want[i][1]); assert.ok(d <= sp * Math.abs(dt6) + 1.0, 'body ' + i + ' off by ' + d.toFixed(2)); });
  const t1 = s.time; run(s, t1 + 2); assert.ok(s.time > t1 + 1.9); assert.ok(s.bodies.every(b => isFinite(b.x) && isFinite(b.y)));
  s.setRewindWindow(10); run(s, 80); assert.ok(s.rewindSpan() <= 10.3, 'window ' + s.rewindSpan());
});
ok('rewind undoes a merge', () => {
  const s = mk(); s.add('planet', 30, -40, 0, 20, 0); s.add('planet', 30, 40, 0, -20, 0); run(s, 1); const t0 = s.time; run(s, 8); assert.strictEqual(s.bodies.length, 1);
  s.rewind(s.time - t0 + 0.3); assert.strictEqual(s.bodies.length, 2, 'two bodies again after rewinding');
});

/* --- ۷) قطعیت، پیش‌نمایش، ظرفیت، دایره‌ای‌سازی --- */
ok('deterministic', () => {
  const a = N.create({ cap: 12, seed: 3 }), b = N.create({ cap: 12, seed: 3 }); [a, b].forEach(s => { s.load(N.preset('supernova').build()); run(s, 40); });
  assert.strictEqual(JSON.stringify(a.snapshot()), JSON.stringify(b.snapshot()));
});
ok('predict matches the real future', () => {
  const s = mk(); s.load(N.preset('solar').build()); run(s, 3); const x = 300, y = -50, vx = -20, vy = 90, T = 3;
  const pr = s.predict('comet', 0.1, x, y, vx, vy, T); assert.ok(pr.pts.length > 20); assert.strictEqual(pr.end, 'ok');
  const c = s.add('comet', 0.1, x, y, vx, vy); run(s, s.time + T); const last = pr.pts.length - 2;
  assert.ok(Math.hypot(pr.pts[last] - c.x, pr.pts[last + 1] - c.y) < 8, 'prediction end differs by ' + Math.hypot(pr.pts[last] - c.x, pr.pts[last + 1] - c.y).toFixed(2));
  const hit = s.predict('planet', 20, 30, 0, 0, 0, 3); assert.ok(hit.end === 'merge' || hit.end === 'ok');
});
ok('cap and add/remove', () => {
  const s = mk(2); assert.ok(s.add('star', 1000, 0, 0, 0, 0)); assert.ok(s.add('planet', 10, 100, 0, 0, 0)); assert.strictEqual(s.add('moon', 1, 200, 0, 0, 0), null); assert.strictEqual(s.canAdd(), false);
  assert.ok(s.remove(s.bodies[1].id)); assert.strictEqual(s.canAdd(), true); assert.strictEqual(s.remove(9999), false); assert.strictEqual(s.add('nonsense', 1, 0, 0, 0, 0), null);
});
ok('circularize', () => {
  const s = mk(); const st = s.add('star', 1000, 0, 0, 0, 0); const p = s.add('planet', 10, 200, 0, 0, 40); assert.ok(s.circularize(p.id)); let rmin = 1e9, rmax = 0;
  while (s.time < 60) { s.advance(1 / 60, 1, 6000); const r = Math.hypot(p.x - st.x, p.y - st.y); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
  assert.ok(rmax - rmin < 6, 'circular spread ' + (rmax - rmin)); assert.strictEqual(s.circularize(st.id), false);
});
ok('snapshot / restore roundtrip', () => {
  const s = mk(); s.load(N.preset('binary').build()); run(s, 7); const snap = JSON.parse(JSON.stringify(s.snapshot())); const t = mk(); t.restoreSnapshot(snap);
  assert.strictEqual(t.bodies.length, s.bodies.length); t.bodies.forEach((b, i) => { near(s.bodies[i].x, b.x, 0.01); near(s.bodies[i].m, b.m, 0.001); });
  const bad = mk(); bad.restoreSnapshot([{ k: 'nope', m: 1, x: 0, y: 0 }, null, { k: 'star', m: NaN, x: 0, y: 0 }, { k: 'moon', m: 1, x: 1, y: 2 }]); assert.strictEqual(bad.bodies.length, 1);
});
ok('lost bodies are removed', () => {
  const s = mk(); s.add('star', 1000, 0, 0, 0, 0); s.add('comet', 0.1, 4000, 0, 3000, 0); run(s, 2); assert.strictEqual(s.bodies.length, 1); assert.strictEqual(s.stats.lost, 1); assert.ok(s.drain().some(e => e.t === 'lost'));
});

/* --- ۸) پیش‌تنظیم‌ها --- */
ok('presets are valid and stay finite', () => {
  assert.strictEqual(N.PRESETS.length, 9); const ids = new Set();
  N.PRESETS.forEach(p => {
    assert.ok(!ids.has(p.id)); ids.add(p.id); assert.ok(p.fa && p.en && p.dfa && p.den && p.ic);
    const list = p.build(); assert.ok(list.length >= 2 && list.length <= 12, p.id + ' size ' + list.length); list.forEach(b => { assert.ok(N.KINDS[b.kind], p.id + ' kind'); assert.ok(isFinite(b.m) && b.m > 0 && isFinite(b.x) && isFinite(b.y) && isFinite(b.vx) && isFinite(b.vy)); });
    const s = mk(); s.load(list, { preset: p.id }); run(s, 40); s.bodies.forEach(b => assert.ok(isFinite(b.x) && isFinite(b.y), p.id + ' NaN'));
  });
});
ok('long-lived presets stay intact for 120 s', () => {
  ['solar', 'binary', 'figure8', 'lagrange', 'resonance'].forEach(id => { const s = mk(); const L = N.preset(id).build(); s.load(L, { preset: id }); run(s, 120, 1); assert.strictEqual(s.bodies.length, L.length, id + ' lost bodies'); assert.strictEqual(s.stats.merges, 0, id + ' merged'); });
});

/* --- ۹) آزمایش‌ها --- */
ok('experiments: none complete on a fresh sim; each can be completed', () => {
  const fresh = mk(); fresh.load(N.preset('solar').build(), { preset: 'solar' }); N.EXPERIMENTS.forEach(e => assert.strictEqual(e.test(fresh), false, e.id + ' fresh'));
  assert.strictEqual(N.EXPERIMENTS.length, 10); const seen = new Set(); N.EXPERIMENTS.forEach(e => { assert.ok(!seen.has(e.id)); seen.add(e.id); assert.ok(e.fa && e.en && e.dfa && e.den && e.rew && e.rew.s > 0); });
  const done = {}; const check = s => N.EXPERIMENTS.forEach(e => { if (!done[e.id] && e.test(s)) done[e.id] = true; });
  const go = (id, T, tweak) => { const s = mk(); s.load(N.preset(id).build(), { preset: id }); if (tweak) tweak(s); while (s.time < T) { s.advance(1 / 60, 1, 6000); check(s); } return s; };
  go('solar', 100);                           // orbit, calm
  go('binary', 60);                           // binary
  go('figure8', 35);                          // figure8
  go('supernova', 40);                        // merge, supernova, blackhole, eject
  go('slingshot', 60);                        // eject
  go('swarm', 60);                            // merge
  go('blackhole', 40, s => { s.add('comet', 0.1, 50, 0, 0, 0); s.add('comet', 0.1, -50, 0, 0, 0); });   // absorbs
  { const s = mk(); s.add('planet', 120, -20, 0, 0, 0); s.add('planet', 120, 20, 0, 0, 0); s.add('planet', 100, 0, 30, 0, 0); run(s, 15); check(s); }   // ignite
  const missing = N.EXPERIMENTS.filter(e => !done[e.id]).map(e => e.id); assert.deepStrictEqual(missing, [], 'incomplete: ' + missing.join(','));
  const edited = mk(); edited.load(N.preset('figure8').build(), { preset: 'figure8' }); edited.add('comet', 0.1, 500, 500, 0, 0); run(edited, 35); assert.strictEqual(N.experiment('figure8').test(edited), false, 'edited figure8 does not count');
});

/* --- ۱۰) کارایی --- */
ok('performance: 24 bodies × 60 sim-seconds', () => {
  const s = mk(24); s.load(N.preset('solar').build()); for (let i = 0; i < 15; i++) s.add('comet', 0.1, 200 + i * 20, 100, 0, 60); const t0 = Date.now(); run(s, 60, 1); const ms = Date.now() - t0;
  assert.ok(ms < 4000, 'took ' + ms + 'ms'); console.log('  perf: 24 bodies, 60 sim-s in ' + ms + ' ms');
});

console.log('test_nbody: ' + n + ' groups passed');
