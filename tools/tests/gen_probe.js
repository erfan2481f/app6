/* آزمایش سریع مولد: node tools/tests/gen_probe.js w:i [w:i ...]  (مثلاً 1:1 1:9 3:5) */
global.ORB = {};
const path = require('path'), root = path.join(__dirname, '..', '..', 'www', 'js');
require(path.join(root, 'core/util.js')); require(path.join(root, 'core/rng.js'));
const P = require(path.join(root, 'game/phys.js'));
const M = require(path.join(__dirname, '..', 'gen', 'missions.js'));
const args = process.argv.slice(2).length ? process.argv.slice(2) : ['1:1', '1:3', '1:9', '2:5', '3:5', '4:5', '5:5'];
for (const a of args) {
  const [w, i] = a.split(':').map(Number);
  const rc = M.recipe(w, i), t0 = Date.now();
  const r = M.generate(rc, { maxAtt: 60 });
  const dt = ((Date.now() - t0) / 1000).toFixed(1);
  if (!r.ok) { console.log(`${w}-${i} ${rc.type.padEnd(7)} FAIL tries=${r.tries} ${dt}s fails=${JSON.stringify(r.fails)}`); continue; }
  const m = r.m, v = M.verify(m);
  console.log(`${w}-${String(i).padStart(2)} ${rc.type.padEnd(7)} tries=${String(r.tries).padStart(2)} ${dt.padStart(5)}s frac=${(m.meta.frac * 100).toFixed(2)}% int=${m.meta.int} turn=${m.meta.turn} tf=${m.meta.tf}s bodies=${m.bodies.length} dust=${m.obj.dust.length} gates=${m.obj.gates.length} stars=${v.stars} json=${JSON.stringify(m).length}B`);
}
