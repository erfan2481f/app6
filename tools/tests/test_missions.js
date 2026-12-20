/* تست بانک مأموریت‌ها: حل‌پذیری، پایداری، مرزها، یکتایی، آمار */
global.ORB = {};
const path = require('path'), root = path.join(__dirname, '..', '..', 'www', 'js'), assert = require('assert');
require(path.join(root, 'core/util.js')); require(path.join(root, 'core/rng.js'));
const P = require(path.join(root, 'game/phys.js')), M = require(path.join(__dirname, '..', 'gen', 'missions.js')), C = require(path.join(root, 'game/mission_cache.js'));
const A = P.ARENA;
assert.strictEqual(C.camp.length, 5); C.camp.forEach(w => assert.strictEqual(w.length, 16));
assert.strictEqual(C.daily.length, 90); assert.strictEqual(C.endless.length, 120);
const all = [].concat(...C.camp, C.daily, C.endless), seen = new Set(), sum = {}; let bad = 0;
all.forEach(m => {
  const tag = m.id || (m.w + '-' + m.i);
  assert(!seen.has(m.seed + '|' + m.att + '|' + JSON.stringify(m.bodies[1])), 'dup ' + tag); seen.add(m.seed + '|' + m.att + '|' + JSON.stringify(m.bodies[1]));
  const v = M.verify(m); if (!v.ok) { console.log('  UNSOLVABLE', tag, JSON.stringify(v)); bad++; }
  /* پایداری: اغتشاش‌های کوچک */
  const tab = P.table(m, m.probe.tmax); let ok = 0, n = 0;
  for (const da of [-.0044, 0, .0044]) for (const dp of [-.006, 0, .006]) { n++; if (P.run(m, tab, m.sol.a + da, m.sol.p + dp).st.success) ok++; }
  if (ok < 6) { console.log('  FRAGILE', tag, ok + '/9'); bad++; }
  /* مرزها در t=0 */
  m.bodies.forEach((b, i) => { if (b.kind === 'dust') return; assert(b.x > 0 && b.x < A.w && b.y > 0 && b.y < A.h, tag + ' body ' + i + ' out of arena'); });
  m.obj.gates.forEach(g => assert(g.x > 0 && g.x < A.w && g.y > 0 && g.y < A.h, tag + ' gate bounds'));
  assert(m.bodies.filter(b => b.kind === 'home').length === 1, tag + ' home');
  assert(m.obj.tb >= 0 || m.obj.orbit, tag + ' objective');
  m.obj.dust.forEach(d => assert(d.x > 0 && d.x < A.w && d.y > 0 && d.y < A.h, tag + ' dust bounds'));
  assert(m.probe.shots >= 4 && m.sol && m.meta && m.meta.int >= 6, tag + ' fields');
  const k = m.id ? m.id[0] : 'c'; sum[k] = sum[k] || { n: 0, frac: 0, tf: 0, bodies: 0, dust: 0, gates: 0, d: 0 };
  const s = sum[k]; s.n++; s.frac += m.meta.frac; s.tf += m.meta.tf; s.bodies += m.bodies.length; s.dust += m.obj.dust.length; s.gates += m.obj.gates.length; s.d += m.meta.d || 0;
});
assert.strictEqual(bad, 0, bad + ' mission problems');
/* ترتیب نوع‌ها در کمپین و پیشرفت سختی */
C.camp.forEach((w, wi) => w.forEach((m, i) => { assert.strictEqual(m.type, M.TYPES[i]); assert.strictEqual(m.w, wi + 1); assert.strictEqual(m.i, i + 1); }));
for (const k in sum) { const s = sum[k]; console.log(`  ${k}: n=${s.n} frac=${(s.frac / s.n * 100).toFixed(2)}% tf=${(s.tf / s.n).toFixed(1)}s bodies=${(s.bodies / s.n).toFixed(1)} dust=${(s.dust / s.n).toFixed(1)} gates=${(s.gates / s.n).toFixed(1)}`); }
const wf = C.camp.map(w => (w.reduce((a, m) => a + m.meta.frac, 0) / 16 * 100).toFixed(2) + '%'); console.log('  campaign frac per world:', wf.join(' '));
console.log('missions tests OK (' + all.length + ' missions)');
