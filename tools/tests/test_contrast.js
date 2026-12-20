/* اوربیگامی — تست‌های رنگ و کنتراست: ریاضیِ WCAG در U، انتخابِ خودکارِ رنگِ متن روی بنرهای گرادیانی
   (دنیاها، مجموعه‌های آلبوم) و قفلِ پالتِ «سطحِ دارای متنِ سفید» در CSS تا تغییرِ بعدی دوباره متنِ نامرئی نسازد. */
global.ORB = {};
const path = require('path'), fs = require('fs'), assert = require('assert');
const R_ = path.join(__dirname, '..', '..', 'www', 'js'), CSS_ = path.join(__dirname, '..', '..', 'www', 'css');
['core/util', 'core/rng', 'core/bus', 'core/i18n', 'game/content', 'game/album'].forEach(f => require(path.join(R_, f + '.js')));
const U = ORB.util, CT = ORB.content, AL = ORB.album;
const T = (name, fn) => { try { fn(); console.log('  ✓ ' + name); } catch (e) { console.log('  ✗ ' + name); throw e; } };

T('U.contrast: black/white = 21, same color = 1, symmetric', () => {
  assert.ok(Math.abs(U.contrast('#000000', '#ffffff') - 21) < 1e-9);
  assert.strictEqual(U.contrast('#f4e9d4', '#f4e9d4'), 1);
  assert.strictEqual(U.contrast('#2b2118', '#f2b33d'), U.contrast('#f2b33d', '#2b2118'));
  assert.ok(Math.abs(U.contrast('#fff', '#000') - 21) < 1e-9, 'کوتاه‌نویسیِ #fff درست پردازش می‌شود');
});

T('U.rgb: bad input never throws, returns a valid triple', () => {
  [null, undefined, '', 'zzzzzz', '#12', 42, {}, 'rgba(1,2,3,.4)'].forEach(v => { const c = U.rgb(v); assert.ok(Array.isArray(c) && c.length === 3 && c.every(n => n >= 0 && n <= 255), String(v)); });
  assert.deepStrictEqual(U.rgb('#ff8000'), [255, 128, 0]);
  assert.deepStrictEqual(U.rgb([1, 2, 3]), [1, 2, 3]);
});

T('U.textOn: ink on light banners, white on dark ones, one color or many stops', () => {
  assert.strictEqual(U.textOn(['#f2b33d', '#d9694a']), U.INK, 'خردلی→تراکوتا: جوهر');
  assert.strictEqual(U.textOn('#ffffff'), U.INK);
  assert.strictEqual(U.textOn('#141b36'), U.WHITE);
  assert.strictEqual(U.textOn(['#2b3a6b', '#141b36']), U.WHITE);
  assert.strictEqual(U.textOn([]), U.WHITE, 'ورودیِ تهی نمی‌ترکد');
});

T('worlds: every world banner has readable text (≥ 3.5:1 in the worst gradient spot)', () => {
  assert.strictEqual(CT.worlds.length, 5);
  CT.worlds.forEach(w => {
    const col = U.textOn(w.c), m = U.minContrast(col, w.c);
    assert.ok(m >= 3.5, 'دنیا ' + w.id + ': ' + m.toFixed(2));
  });
});

T('album sets: every set banner has readable text (≥ 3.5:1)', () => {
  assert.strictEqual(AL.SETS.length, 6);
  AL.SETS.forEach(s => {
    const col = U.textOn(s.c), m = U.minContrast(col, s.c);
    assert.ok(m >= 3.5, s.id + ': ' + m.toFixed(2));
  });
});

/* ---- پالتِ CSS: رنگ‌های «سطح با متنِ سفید» باید ≥ ۴٫۵ بدهند و دکمه‌ها/چیپ‌های سفیدمتن از آنها استفاده کنند ---- */
const css = ['base', 'game', 'meta', 'screens'].map(f => fs.readFileSync(path.join(CSS_, f + '.css'), 'utf8')).join('\n');
const v = name => { const m = new RegExp('--' + name + ':\\s*(#[0-9a-fA-F]{3,6})').exec(css); assert.ok(m, '--' + name + ' تعریف نشده'); return m[1]; };

T('css: terraW / tealW give white text ≥ 4.5:1', () => {
  assert.ok(U.contrast('#ffffff', v('terraW')) >= 4.5, 'terraW ' + U.contrast('#ffffff', v('terraW')).toFixed(2));
  assert.ok(U.contrast('#ffffff', v('tealW')) >= 4.5, 'tealW ' + U.contrast('#ffffff', v('tealW')).toFixed(2));
});

T('css: every white-text rule on terra/teal uses the W variants (not the decorative colors)', () => {
  const bad = [];
  css.split('}').forEach(rule => {
    if (!/color:\s*#fff\b/.test(rule)) return;
    if (/background:\s*var\(--(terra|teal)\)/.test(rule) || /--b:\s*var\(--(terra|teal)\)/.test(rule)) bad.push(rule.trim().slice(0, 90));
  });
  assert.deepStrictEqual(bad, [], 'قواعدِ سفیدمتن روی رنگِ تزئینی: ' + bad.join(' | '));
});

T('css: modal text (.sheet .sub) is never the cream "muted" color on the paper sheet', () => {
  assert.ok(/\.sheet \.sub/.test(css), 'قاعده‌ی .sheet .sub هست');
  const sub = /\.card \.sub,\s*\.sheet \.sub\s*\{\s*color:\s*var\(--ink2\)/.test(css);
  assert.ok(sub, 'متنِ توضیحِ پنجره‌ها جوهری است');
});

T('css: chips inside list rows keep their own colors (no generic span override)', () => {
  assert.ok(!/\.item \.meta span\s*\{/.test(css), 'قاعده‌ی عمومیِ .item .meta span باید :not(.chip) داشته باشد');
  assert.ok(!/\.next-card \.meta span\s*\{[^}]*color/.test(css), 'همین برای .next-card');
});

console.log('contrast tests passed');
