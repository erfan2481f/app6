/* تست‌های منطقِ جعبه‌ی موزیکال: node tools/tests/test_mbox.js */
global.ORB = {};
const assert = require('assert');
const M = require(require('path').join(__dirname, '..', '..', 'www', 'js', 'game', 'mbox.js'));
let n = 0; const ok = (name, fn) => { fn(); n++; };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' expected ' + a + ' ≈ ' + b);

ok('frequencies', () => {
  near(196, M.freq('penta', 0), 1e-9); near(392, M.freq('penta', 5), 1e-6); near(392, M.freq('mahur', 7), 1e-6);
  near(196 * Math.pow(2, 1.5 / 12), M.freq('shur', 1), 1e-6, 'koron'); near(196 * Math.pow(2, 4 / 12), M.freq('penta', 2), 1e-6);
  for (const s of M.SCALES) { let last = 0; for (let k = 0; k < M.RINGS; k++) { const f = M.freq(s.id, k); assert.ok(f > last, s.id + ' monotonic'); last = f; } assert.ok(s.fa && s.en && s.dfa && s.den); }
  assert.strictEqual(M.SCALES.length, 5); assert.strictEqual(M.noteLabel('mahur', 4, 'fa'), 'سل'); assert.strictEqual(M.noteLabel('mahur', 7, 'en'), 'Do′'); assert.strictEqual(M.noteLabel('penta', 3, 'en'), 'Sol');
});
ok('rings and speeds', () => {
  assert.ok(M.ringR(0) > M.ringR(7)); near(0.96, M.ringR(0), 1e-9); near(0.30, M.ringR(7), 1e-9);
  for (let k = 1; k < M.RINGS; k++) assert.ok(M.kepler(k) > M.kepler(k - 1), 'inner rings are faster'); assert.ok(['glass', 'box', 'pluck'].includes(M.timbre(0)) && M.timbre(7) === 'pluck');
});
ok('crossings: count, order and exact times', () => {
  const b = M.create({ cap: 4, bpm: 120 }); const bar = b.barDur(); near(2, bar, 1e-12);
  const a = b.add(0, 0, 3), c = b.add(2, 0.5, 1); const ev = b.advance(4 * bar);
  assert.strictEqual(ev.filter(e => e.id === a.id).length, 12, '3 per bar × 4 bars'); assert.strictEqual(ev.filter(e => e.id === c.id).length, 4);
  for (let i = 1; i < ev.length; i++) assert.ok(ev[i].t >= ev[i - 1].t); near(bar / 3, ev.find(e => e.id === a.id).t, 1e-9); near(0.5 * bar, ev.find(e => e.id === c.id).t, 1e-9);
  assert.strictEqual(b.advance(2 * bar).length, 0, 'time never goes backwards');
  // پیشرویِ تکه‌تکه = پیشرویِ یک‌جا
  const x = M.create({ cap: 4, bpm: 97 }), y = M.create({ cap: 4, bpm: 97 }); [x, y].forEach(q => { q.add(1, 0.13, 2); q.add(6, 0.7, 4); });
  const all = y.advance(10), parts = []; for (let t = 0.016; t < 10; t += 0.016) x.advance(t).forEach(e => parts.push(e)); x.advance(10).forEach(e => parts.push(e));
  assert.strictEqual(parts.length, all.length); parts.sort((p, q) => p.t - q.t); parts.forEach((e, i) => near(all[i].t, e.t, 1e-9));
});
ok('place / angle / mode / cap / save', () => {
  const b = M.create({ cap: 2, bpm: 90 }); const a = b.add(3, 0, 2); assert.ok(b.add(4, 0.2, 1)); assert.strictEqual(b.add(5, 0, 1), null); assert.strictEqual(b.add(-1, 0, 1), null);
  b.advance(1.234); b.place(a.id, 5, 0.25, 1.1); near(0.25 * 2 * Math.PI, b.angle(a, 1.1), 1e-9); assert.strictEqual(a.ring, 5);
  const w1 = b.omega(a); b.mode = 'cosmos'; assert.ok(Math.abs(b.omega(a) - w1) > 1e-6, 'mode changes speed'); near(M.kepler(5), b.mult(a), 1e-12); b.mode = 'loop';
  assert.ok(b.setMult(a.id, 4)); assert.strictEqual(b.setMult(a.id, 7), false); const s = b.save(); const c = M.create({ cap: 4 }).load(s); assert.strictEqual(c.bodies.length, 2); assert.strictEqual(c.bodies[0].ring, 5); assert.strictEqual(c.bodies[0].mult, 4);
  assert.ok(b.remove(a.id)); assert.strictEqual(b.remove(999), false); b.setBpm(10); assert.strictEqual(b.bpm, M.BPM_MIN); b.setBpm(500); assert.strictEqual(b.bpm, M.BPM_MAX);
});
ok('presets are valid and loops are periodic', () => {
  assert.ok(M.PRESETS.length >= 5); const seen = new Set();
  M.PRESETS.forEach(p => {
    assert.ok(!seen.has(p.id)); seen.add(p.id); assert.ok(M.scale(p.scale).id === p.scale, p.id); assert.ok(p.bodies.length >= 4 && p.bodies.length <= 8, p.id + ' size'); assert.ok(p.fa && p.en && p.ic);
    p.bodies.forEach(s => { assert.ok(s.r >= 0 && s.r < M.RINGS && s.p >= 0 && s.p < 1 && M.MULTS.includes(s.m), p.id + ' body'); });
    const b = M.create({ cap: 8, bpm: p.bpm, scale: p.scale, mode: p.mode }).load(p.bodies); assert.strictEqual(b.bodies.length, p.bodies.length);
    const bar = b.barDur(), ev = b.advance(8 * bar); assert.ok(ev.length >= 8, p.id + ' makes music');
    if (p.mode === 'loop') { const eps = 1e-5 * bar, per = ev.filter(e => e.t >= eps && e.t < 2 * bar + eps), nxt = ev.filter(e => e.t >= 2 * bar + eps && e.t < 4 * bar + eps); assert.strictEqual(per.length, nxt.length, p.id + ' periodic'); per.forEach((e, i) => near(e.t + 2 * bar, nxt[i].t, 1e-6)); }
    const small = M.create({ cap: 4 }).load(p.bodies); assert.strictEqual(small.bodies.length, 4, 'cap 4 keeps the first four');
  });
  const o = M.preset('orrery'), c = M.create({ cap: 8, bpm: o.bpm, mode: 'cosmos' }).load(o.bodies), bar = c.barDur(), ev = c.advance(6 * bar); const first = ev.filter(e => e.t < bar).map(e => e.id + ':' + Math.round((e.t % bar) * 1000)).join(), second = ev.filter(e => e.t >= bar && e.t < 2 * bar).map(e => e.id + ':' + Math.round((e.t % bar) * 1000)).join(); assert.notStrictEqual(first, second, 'cosmos drifts');
  assert.strictEqual(M.TWINKLE.length, 14);
});
console.log('test_mbox: ' + n + ' groups passed');
