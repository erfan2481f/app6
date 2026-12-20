/* تست حاکمِ کیفیتِ تصویر (perfgov.js): کُندیِ قابلِ‌رفع، کُندیِ غیرقابلِ‌رفع (قفلِ ۳۰Hz)، حالت‌های دستی، گرم‌شدن، ناپیوستگی، DPR، اشتراک‌ها */
global.ORB = {};
const path = require('path'), assert = require('assert'), root = path.join(__dirname, '..', '..', 'www', 'js');
require(path.join(root, 'core/perfgov.js'));
const P = ORB.perf;
const fresh = () => { P._reset(); const ev = []; P.onChange((sc, l) => ev.push(l)); return ev; };
let T = 5000;
function run(dtOf, frames) { for (let i = 0; i < frames; i++) { T += dtOf(P.level(), i); P.frame(T); } }

/* ۱) دستگاهِ سریع: هیچ تغییری */
{ const ev = fresh(); run(() => 16.7, 2000); assert.strictEqual(P.level(), 0); assert.strictEqual(ev.length, 0); assert(!P.locked()); }

/* ۲) کُندیِ قابلِ‌رفع (رسمِ بوم گلوگاه است): ۴۰ms در پلهٔ ۰، ۲۲ms در پلهٔ ۱ ← یک پله پایین و می‌ماند */
{ const ev = fresh(); run(l => [40, 22, 18, 15][l], 1500);
  assert.strictEqual(P.level(), 1, 'level ' + P.level()); assert.deepStrictEqual(ev, [1]); assert(!P.locked()); }

/* ۳) کُندیِ غیرقابلِ‌رفع (نمایشگرِ قفل‌شده روی ۳۰Hz): یک پله پایین ← سودی ندارد ← برگردد و (زمان‌دار) قفل شود؛ در دورانِ قفل آرام بماند */
{ const ev = fresh(); run(() => 33.3, 1500);
  assert.strictEqual(P.level(), 0); assert(P.locked()); assert.deepStrictEqual(ev, [1, 0]); assert.strictEqual(P._state().fails, 1); assert(P._state().cool > 0); }

/* ۴) دستگاهِ خیلی کُند که هر پله ≈۱۵٪ کمک می‌کند: تا کفِ پله‌ها می‌رود و آنجا می‌ایستد */
{ const ev = fresh(); run(l => [70, 58, 48, 40][l], 4000);
  assert.strictEqual(P.level(), 3); assert.deepStrictEqual(ev, [1, 2, 3]); assert(!P.locked()); }

/* ۵) تپش‌های گاه‌به‌گاه (۱۰٪ فریم‌های کُند + هنگِ ۳۰۰ms) نباید باعثِ افت شود */
{ const ev = fresh(); run((l, i) => (i % 57 === 0 ? 300 : i % 10 === 3 ? 45 : 16.7), 4000); assert.strictEqual(P.level(), 0); assert.strictEqual(ev.length, 0); }

/* ۶) یک موجِ کوتاهِ کُندی (۴۰ فریم ≈ ۱٫۸ثانیه) در میانِ فریم‌های روان افت نمی‌دهد؛ موجِ بلند (۱۲۰ فریم) چرا */
{ const ev = fresh(); run(() => 16.7, 300); run(() => 45, 40); run(() => 16.7, 600); assert.strictEqual(P.level(), 0); assert.strictEqual(ev.length, 0);
  const e2 = fresh(); run(() => 16.7, 300); run(l => (l === 0 ? 45 : 20), 400); assert.strictEqual(P.level(), 1); assert.deepStrictEqual(e2, [1]); }

/* ۷) گرم‌شدن پس از reset: ۴۰ فریمِ اولِ کُند شمرده نمی‌شود */
{ const ev = fresh(); P.reset(); run(() => 60, 40 + 1); run(() => 16.7, 400); assert.strictEqual(P.level(), 0); assert.strictEqual(ev.length, 0);
  /* ولی کُندیِ پایدار پس از گرم‌شدن شمرده می‌شود */
  P.reset(); run(l => [40, 20, 16, 14][l], 700); assert.strictEqual(P.level(), 1); }

/* ۸) ناپیوستگی: فاصله‌ی > ۲۵۰ms (برگشت از پس‌زمینه) فقط همان فریم را حذف می‌کند و prev را درست نگه می‌دارد */
{ const ev = fresh(); run(() => 16.7, 200); T += 8000; P.frame(T); run(() => 16.7, 400); assert.strictEqual(P.level(), 0); assert.strictEqual(P._state().n > 0, true); }

/* ۹) حالت‌های دستی */
{ const ev = fresh();
  assert.strictEqual(P.setMode('low'), 'low'); assert.strictEqual(P.level(), 2); assert.deepStrictEqual(ev, [2]); assert(P.locked());
  run(() => 80, 800); assert.strictEqual(P.level(), 2, 'در حالتِ دستی خودکار کار نمی‌کند');
  P.setMode('mid'); assert.strictEqual(P.level(), 1); P.setMode('high'); assert.strictEqual(P.level(), 0); assert.deepStrictEqual(ev, [2, 1, 0]);
  P.setMode('auto'); assert.strictEqual(P.level(), 0); assert(!P.locked()); assert.strictEqual(P.mode(), 'auto'); assert.strictEqual(ev.length, 3, 'بالا→خودکار در همان پله خبر نمی‌دهد');
  P.setMode('بی‌معنی'); assert.strictEqual(P.mode(), 'auto'); P.setMode(null); assert.strictEqual(P.mode(), 'auto'); P.setMode({}); assert.strictEqual(P.mode(), 'auto'); P.setMode('constructor'); assert.strictEqual(P.mode(), 'auto');
  /* setModeِ تکراریِ auto وضعیتِ یادگرفته‌شده را پاک نمی‌کند (ui.applySettings بارها صدا زده می‌شود) */
  run(l => [40, 20, 16, 14][l], 800); const lv = P.level(); assert(lv >= 1); P.setMode('auto'); P.setMode('auto'); assert.strictEqual(P.level(), lv); }

/* ۱۰) DPR */
{ fresh(); P.setMode('high'); const d = x => P.dpr(x);
  assert.strictEqual(d(3), 2); assert.strictEqual(d(2), 2); assert.strictEqual(d(1.5), 1.5); assert.strictEqual(d(1), 1); assert.strictEqual(d(0.5), 1);
  [undefined, null, NaN, 0, -3, Infinity, -Infinity, 'x', {}, []].forEach(v => assert.strictEqual(d(v), 1, 'dpr(' + String(v) + ')'));
  P.setMode('mid'); assert.strictEqual(d(2), 1.5); assert.strictEqual(d(3), 1.5); assert.strictEqual(d(1), 0.75); assert.strictEqual(d(1.5), 1.125);
  P.setMode('low'); assert.strictEqual(d(2), 1.25); assert.strictEqual(d(1), 0.75);
  for (let l = 0; l < 4; l++) { const e = P.LEVELS[l]; assert(e <= 1 && e >= 0.5); }
  /* هرگز زیر ۰٫۷۵ و بالای ۲ نمی‌رود */
  for (const m of ['high', 'mid', 'low']) { P.setMode(m); for (const r of [0, 1, 1.25, 2, 2.75, 3, 4, 10]) { const v = d(r); assert(v >= 0.75 && v <= 2, m + ' ' + r + ' → ' + v); } } }

/* ۱۱) اشتراک‌ها: حذفِ اشتراک و تحملِ خطا */
{ P._reset(); const a = [], b = []; const off = P.onChange(sc => a.push(sc)); P.onChange(() => { throw new Error('boom'); }); P.onChange(sc => b.push(sc));
  P.setMode('mid'); assert.deepStrictEqual(a, [0.75]); assert.deepStrictEqual(b, [0.75]); off(); P.setMode('low'); assert.deepStrictEqual(a, [0.75]); assert.deepStrictEqual(b, [0.75, 0.6]); }

/* ۱۲) پایداریِ عددی: ورودیِ مخرب (NaN/منفی/صفر/رشته) هرگز وضعیت را خراب نمی‌کند */
{ const ev = fresh(); [NaN, -5, 0, Infinity, undefined, null, 'abc', {}, []].forEach(v => P.frame(v)); run(() => 16.7, 500); assert.strictEqual(P.level(), 0); assert.strictEqual(ev.length, 0);
  const s = P._state(); assert(Number.isFinite(s.n) && s.n >= 0 && s.n <= 90); }

/* ۱۳) پایانِ همه‌ی مسیرها: پس از قفل یا کف، هیچ فریمی تغییری نمی‌دهد (کران‌داریِ تعدادِ رویدادها) */
{ const ev = fresh(); run(l => [90, 80, 70, 65][l], 20000); assert(ev.length <= 9, 'events ' + ev.length); assert(P.level() >= 0 && P.level() <= 3);
  /* کران: حداکثر ۳ پله‌ی پذیرفته + ۳ تلاشِ ناموفق × ۲ رویداد؛ بعد از آن حتی با گذشتنِ ساعت‌ها هیچ رویدادِ تازه‌ای نیست */
  const k = ev.length; run(l => [90, 80, 70, 65][l], 40000); assert.strictEqual(ev.length, k, 'پس از قفلِ دائمی رویدادی نیست'); }

/* ۱۴) قفلِ زمان‌دار: پس از هر شکست دوباره تلاش می‌کند (۶۰ثانیه ← ۱۲۰ ← ۲۴۰) ولی بعد از سومین شکست دائمی قفل می‌شود */
{ const ev = fresh(); run(() => 33.3, 12000);
  assert.deepStrictEqual(ev, [1, 0, 1, 0, 1, 0]); assert(P.locked()); assert.strictEqual(P._state().fails, 3); assert.strictEqual(P._state().cool, 0, 'قفلِ دائمی');
  run(() => 33.3, 30000); assert.strictEqual(ev.length, 6, 'پس از سومین شکست دیگر تلاش نمی‌کند'); assert.strictEqual(P.level(), 0); }

/* ۱۵) هشدارِ کاذبِ اولِ کار (هنگی که کاهشِ DPR درمانش نیست) نباید حاکم را برای همیشه از کار بیندازد: بعد از قفل و بهبود، کُندیِ واقعی (گوشیِ داغ‌شده) را می‌گیرد */
{ const ev = fresh();
  run(() => 45, 400);
  assert.deepStrictEqual(ev, [1, 0]); assert(P.locked()); assert.strictEqual(P._state().fails, 1);
  run(() => 16.7, 4500);
  assert(!P.locked(), 'قفلِ ۶۰ثانیه‌ای تمام شد'); assert.strictEqual(ev.length, 2);
  run(l => [40, 22, 18, 15][l], 1200);
  assert.strictEqual(P.level(), 1); assert.deepStrictEqual(ev, [1, 0, 1]); assert(!P.locked()); }

/* ۱۶) زمانِ فریم‌ها مضربِ ۱۶٫۷ms است: میانه با یک پله تکان نمی‌خورد ولی میانگین و کسرِ فریم‌های کُند بهتر می‌شود ← پله پذیرفته و ادامه می‌یابد */
{ const ev = fresh(); run((l, i) => (i % 10 < [9, 6, 2, 1][l] ? 33.3 : 16.7), 1500);
  assert.strictEqual(P.level(), 2, 'level ' + P.level()); assert.deepStrictEqual(ev, [1, 2]); assert(!P.locked()); }

/* ۱۷) ولی لرزشِ تصادفیِ کوچک (۵٪ فریم‌ها ۵۰ms) روی نمایشگرِ ۳۰Hz بهبود حساب نمی‌شود */
{ const ev = fresh(); run((l, i) => (i % 20 === 0 ? 50 : 33.3), 1500); assert.deepStrictEqual(ev, [1, 0]); assert(P.locked()); }

/* ۱۸) بازنشانیِ دستی→خودکار شمارنده‌ی شکست‌ها و قفل را پاک می‌کند؛ ناپیوستگی (فاصله > ۲۵۰ms) از زمانِ قفل کم نمی‌کند */
{ const ev = fresh(); run(() => 33.3, 1500); assert(P.locked());
  const c0 = P._state().cool; T += 600000; P.frame(T); assert.strictEqual(P._state().cool, c0, 'ناپیوستگی قفل را کوتاه نمی‌کند'); assert(P.locked());
  P.setMode('low'); P.setMode('auto'); assert(!P.locked()); assert.strictEqual(P._state().fails, 0); assert.strictEqual(P._state().cool, 0); assert.strictEqual(P.level(), 0); }
console.log('perfgov tests OK');
