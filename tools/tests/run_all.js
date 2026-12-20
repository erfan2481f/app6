/* اجرای همه‌ی تست‌های node: node tools/tests/run_all.js */
const cp = require('child_process'), fs = require('fs'), path = require('path');
const files = fs.readdirSync(__dirname).filter(f => /^test_.*\.js$/.test(f)).sort();
let fail = 0;
for (const f of files) {
  const t0 = Date.now(), r = cp.spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8' });
  const ok = r.status === 0; if (!ok) fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + f + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + 's)');
  if (r.stdout.trim()) console.log(r.stdout.trimEnd());
  if (!ok) console.log((r.stderr || '').trimEnd().split('\n').slice(0, 14).join('\n'));
}
console.log(fail ? ('\n' + fail + ' test file(s) FAILED') : '\nall tests passed');
process.exit(fail ? 1 : 0);
