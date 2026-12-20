/* ساخت بانک مأموریت‌ها: node tools/tests/build_cache.js
   خروجی: www/js/game/mission_cache.js  (کمپین ۸۰ + چالش روزانه ۹۰ + بی‌پایان ۱۲۰). همه با مولد و حل‌کننده ساخته و تأیید می‌شوند. */
const cp = require('child_process'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), WWW = path.join(ROOT, 'www', 'js');

const DAILY_N = 90, ENDLESS_N = 120;
const BANK_I = [3, 4, 5, 6, 7, 8, 10, 11, 12, 14, 15, 9, 13];

function recipeFor(M, key) {
  const [kind, a, b] = key.split(':');
  if (kind === 'c') return M.recipe(+a, +b);
  if (kind === 'd') { const k = +a, w = 1 + ((k * 3) % 5), i = BANK_I[k % BANK_I.length], d = 0.38 + 0.42 * (((k * 7) % 10) / 9); return M.recipe(w, i, 'daily|' + k, d); }
  const e = +a, w = 1 + (Math.floor(e / 6) % 5), i = BANK_I[(e * 5) % BANK_I.length], d = Math.min(1, 0.12 + (e / (ENDLESS_N - 1)) * 0.86);
  return M.recipe(w, i, 'endless|' + e, d);
}

if (process.argv[2] === '--part') {
  global.ORB = {};
  require(path.join(WWW, 'core/util.js')); require(path.join(WWW, 'core/rng.js'));
  require(path.join(WWW, 'game/phys.js'));
  const M = require(path.join(__dirname, '..', 'gen', 'missions.js'));
  for (const key of process.argv[3].split(',')) {
    const rc0 = recipeFor(M, key); let rc = rc0, r = null;
    // اگر چینشی در پنجره‌ی سختی جا نشد: بذر دیگر، سپس سختیِ کمتر (فقط برای بانک‌ها؛ کمپین باید بی‌تغییر بسازد)
    for (let v = 0; v < 6 && !(r && r.ok); v++) {
      if (v) rc = Object.assign({}, rc0, { seed: rc0.seed + '#' + v, d: key[0] === 'c' ? rc0.d : Math.max(0.1, rc0.d - 0.08 * Math.max(0, v - 1)) });
      r = M.generate(rc, { maxAtt: 90 });
    }
    if (!r.ok) { process.stdout.write(JSON.stringify({ key, fail: r.fails }) + '\n'); continue; }
    r.m.id = key; r.m.meta.d = +rc.d.toFixed(3); r.m.meta.v = 2;
    process.stdout.write(JSON.stringify({ key, m: r.m }) + '\n');
  }
} else {
  const allKeys = [];
  for (let w = 1; w <= 5; w++) for (let i = 1; i <= 16; i++) allKeys.push('c:' + w + ':' + i);
  for (let k = 0; k < DAILY_N; k++) allKeys.push('d:' + k);
  for (let e = 0; e < ENDLESS_N; e++) allKeys.push('e:' + e);
  // ساخت افزایشی: نتیجه‌ی کلیدهای قبلی در پوشه‌ی موقت می‌ماند (با --force از نو)
  const PARTS = process.env.ORB_PARTS || path.join(require('os').tmpdir(), 'orbigami_parts.json');
  const out = {};
  if (!process.argv.includes('--force') && fs.existsSync(PARTS)) { try { Object.assign(out, JSON.parse(fs.readFileSync(PARTS, 'utf8'))); } catch (e) { /* از نو */ } }
  const keys = allKeys.filter(k => !out[k]);
  console.log('to build:', keys.length, 'of', allKeys.length);
  const NW = Math.max(1, Math.min(+process.env.WORKERS || 2, 8)), parts = Array.from({ length: NW }, () => []);
  keys.forEach((k, i) => parts[i % NW].push(k));
  const t0 = Date.now(); let done = 0, failed = [];
  let alive = NW;
  parts.forEach(part => {
    const ch = cp.spawn(process.execPath, [__filename, '--part', part.join(',')], { stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = '';
    ch.stdout.on('data', d => {
      buf += d; let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl); buf = buf.slice(nl + 1); if (!line) continue;
        const o = JSON.parse(line); done++;
        if (o.fail) failed.push(o); else out[o.key] = o.m;
        if (done % 20 === 0) console.log(`${done}/${keys.length}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
    });
    ch.on('close', () => { if (--alive === 0) finish(); });
  });
  function finish() {
    fs.writeFileSync(PARTS, JSON.stringify(out));
    if (failed.length) { console.error('FAILED:', JSON.stringify(failed)); process.exit(1); }
    const camp = []; for (let w = 1; w <= 5; w++) { const row = []; for (let i = 1; i <= 16; i++) row.push(out['c:' + w + ':' + i]); camp.push(row); }
    const daily = []; for (let k = 0; k < DAILY_N; k++) daily.push(out['d:' + k]);
    const endless = []; for (let e = 0; e < ENDLESS_N; e++) endless.push(out['e:' + e]);
    const txt = '/* خودکار تولید شده با tools/tests/build_cache.js — دستی ویرایش نکن */\n(function(G){G.ORB=G.ORB||{};G.ORB.missionCache=' + JSON.stringify({ v: 1, camp, daily, endless }) + ';if(typeof module!=="undefined"&&module.exports)module.exports=G.ORB.missionCache;})(typeof window!=="undefined"?window:globalThis);\n';
    fs.writeFileSync(path.join(WWW, 'game', 'mission_cache.js'), txt);
    console.log('written', (txt.length / 1024).toFixed(0) + ' KB', 'in', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
}
