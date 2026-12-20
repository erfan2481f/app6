/* اوربیگامی — perfgov.js : حاکمِ کیفیتِ تصویر (منطقِ خالص، بدونِ DOM؛ قابلِ تست در node)
   فقط «دقتِ بوم» (DPR) را پله‌پله پایین می‌آورد؛ فیزیک، قوانین و ذخیره را هرگز دست نمی‌زند.
   حالتِ خودکار:
     • اگر بیش از ۵۵٪ِ فریم‌های یک پنجره‌ی ۹۰تایی (≈۲ تا ۶ ثانیه) کندتر از ۲۷ms باشد، یک پله پایین می‌آید (۱ ← ۰٫۷۵ ← ۰٫۶ ← ۰٫۵ برابرِ DPRِ ≤۲).
     • سپس یک پنجره‌ی تازه «راستی‌آزمایی» می‌کند: اگر میانه‌ی فریم دست‌کم ۱۲٪ بهتر نشد و میانگینِ فریم هم دست‌کم ۱۰٪ بهتر نشد
       (مثلاً نمایشگر روی ۳۰Hz قفل است یا گلوگاه جای دیگری‌ست) همان پله برمی‌گردد و حاکم «قفلِ زمان‌دار» می‌شود.
       (میانگین هم سنجیده می‌شود چون زمانِ فریم‌ها مضربِ ۱۶٫۷ms است و میانه فقط با پریدن از یک پله تکان می‌خورد.)
     • قفلِ زمان‌دار: ۶۰ ثانیه (فقط زمانِ بازی‌کردن) ← ۱۲۰ ← ۲۴۰ و بعد از سومین شکست دائمی؛ پس از پایانِ هر قفل یک تلاشِ تازه
       (هشدارِ کاذبِ اولِ کار یا داغ‌شدنِ گوشی بعد از چند دقیقه نباید حاکم را برای همیشه از کار بیندازد).
     • خودکار هرگز بالا نمی‌رود (ضدِ نوسان)؛ بازیکن می‌تواند در تنظیمات «بالا/متوسط/کم» را دستی انتخاب کند. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const P = ORB.perf = {};
  const LEVELS = [1, 0.75, 0.6, 0.5], MODE_LEVEL = { high: 0, mid: 1, low: 2 };
  const WIN = 90, EVERY = 30, SLOW_MS = 27, SLOW_FRAC = 0.55, GAIN = 0.88, MEAN_GAIN = 0.9, WARM = 40, SETTLE = 30, GAP = 250, CLAMP = 100;
  const COOL0 = 60000, TRIES = 3;
  let mode = 'auto', lvl = 0, locked = false, verifying = false, before = 0, beforeMean = 0, fails = 0, cool = 0;
  let prev = 0, skip = WARM, n = 0, head = 0, tick = 0;
  const buf = new Float32Array(WIN), tmp = new Float32Array(WIN), subs = [];

  function median() { if (!n) return 0; for (let i = 0; i < n; i++) tmp[i] = buf[i]; const a = tmp.subarray(0, n); a.sort(); return a[n >> 1]; }
  function mean() { if (!n) return 0; let s = 0; for (let i = 0; i < n; i++) s += buf[i] > CLAMP ? CLAMP : buf[i]; return s / n; }
  function slowFrac() { let k = 0; for (let i = 0; i < n; i++) if (buf[i] > SLOW_MS) k++; return n ? k / n : 0; }
  function clearWin(sk) { n = 0; head = 0; tick = 0; skip = sk; }
  function emit() {
    const sc = LEVELS[lvl], l = subs.slice();
    for (let i = 0; i < l.length; i++) { try { l[i](sc, lvl); } catch (e) { if (ORB.reportError) ORB.reportError(e, 'perf'); } }
  }

  P.LEVELS = LEVELS;
  P.mode = () => mode;
  P.level = () => lvl;
  P.scale = () => LEVELS[lvl];
  P.locked = () => locked;
  /* DPRِ مؤثرِ بوم: min(DPRِ دستگاه، ۲) × ضریبِ پله، گردشده به ۱/۸ و حداقل ۰٫۷۵ */
  P.dpr = function (raw) {
    const r = +raw; const d = Math.min(Math.max(isFinite(r) && r > 0 ? r : 1, 1), 2) * LEVELS[lvl];
    return Math.max(0.75, Math.round(d * 8) / 8);
  };
  P.onChange = function (fn) {
    subs.push(fn);
    return function () { const i = subs.indexOf(fn); if (i >= 0) subs.splice(i, 1); };
  };
  P.setMode = function (m) {
    if (m !== 'auto' && !Object.prototype.hasOwnProperty.call(MODE_LEVEL, m)) m = 'auto';
    const oldMode = mode, old = lvl; mode = m;
    if (m === 'auto') { if (oldMode !== 'auto') { lvl = 0; locked = false; verifying = false; fails = 0; cool = 0; clearWin(WARM); } }
    else { lvl = MODE_LEVEL[m]; locked = true; verifying = false; }
    if (lvl !== old) emit();
    return mode;
  };
  /* در ورودِ هر صفحه‌ی تمام‌بوم: پنجره پاک می‌شود و ۴۰ فریمِ گرم‌شدن (ساختنِ اسپرایت‌ها و …) نادیده گرفته می‌شود */
  P.reset = function () { prev = 0; clearWin(WARM); verifying = false; };
  /* ts = برچسبِ زمانیِ rAF (ms). در هر فریمِ نمایش‌داده‌شده یک‌بار (بالای حلقه‌ی صفحه‌ی تمام‌بوم) صدا زده شود. */
  P.frame = function (ts) {
    const dt = prev ? ts - prev : 0; prev = ts;
    if (mode !== 'auto') return;
    if (!(dt > 0) || dt > GAP) return;                 /* ناپیوستگی (پس‌زمینه/قفلِ صفحه/هنگ) شمرده نمی‌شود */
    if (locked) {                                      /* قفلِ زمان‌دار: فقط زمانِ واقعیِ بازی‌کردن می‌شمارد؛ cool=0 یعنی قفلِ دائمی */
      if (cool > 0) { cool -= dt; if (cool <= 0) { cool = 0; locked = false; clearWin(WARM); } }
      return;
    }
    if (skip > 0) { skip--; return; }
    buf[head] = dt; head = (head + 1) % WIN; if (n < WIN) n++;
    if (n < WIN || ++tick < EVERY) return; tick = 0;
    const med = median();
    if (verifying) {
      verifying = false;
      if (med > before * GAIN && mean() > beforeMean * MEAN_GAIN) {      /* کمکی نکرد ← برگردان و قفل کن */
        lvl--; locked = true; fails++; cool = fails < TRIES ? COOL0 * Math.pow(2, fails - 1) : 0; emit();
      }
      return;
    }
    if (lvl < LEVELS.length - 1 && slowFrac() >= SLOW_FRAC) { before = med; beforeMean = mean(); lvl++; verifying = true; clearWin(SETTLE); emit(); }
  };
  /* فقط برای تست/عیب‌یابی */
  P._state = () => ({ mode, lvl, locked, verifying, before, n, skip, fails, cool });
  P._reset = function () { mode = 'auto'; lvl = 0; locked = false; verifying = false; before = 0; beforeMean = 0; fails = 0; cool = 0; prev = 0; clearWin(WARM); subs.length = 0; };
})(typeof window !== 'undefined' ? window : globalThis);
