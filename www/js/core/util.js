/* اوربیگامی — util.js : ابزارهای کوچک، تاریخ (محلی + جلالی)، هش، فرمت عدد */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = {};

  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.invLerp = (a, b, v) => (b === a ? 0 : (v - a) / (b - a));
  U.smooth = t => { t = U.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  U.easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  U.easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  U.easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  U.easeOutElastic = t => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1);
  U.hypot = Math.hypot;
  U.TAU = Math.PI * 2;
  U.deg = r => r * 180 / Math.PI;
  U.rad = d => d * Math.PI / 180;
  U.wrapAngle = a => { while (a > Math.PI) a -= U.TAU; while (a < -Math.PI) a += U.TAU; return a; };
  U.sign = v => (v < 0 ? -1 : 1);
  U.copy = o => JSON.parse(JSON.stringify(o));
  U.noop = () => {};
  U.hasDOM = typeof document !== 'undefined';

  /* ---------- رنگ: کنتراستِ WCAG و انتخابِ رنگِ خوانا برای متن روی یک زمینه (حتی گرادیان) ---------- */
  U.INK = '#2b2118'; U.WHITE = '#ffffff';
  U.rgb = c => { if (Array.isArray(c)) return c; let s = String(c).replace('#', ''); if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; const n = parseInt(s, 16); return (s.length !== 6 || isNaN(n)) ? [0, 0, 0] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  U.lum = c => { c = U.rgb(c); const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  U.contrast = (a, b) => { let x = U.lum(a), y = U.lum(b); if (x < y) { const t = x; x = y; y = t; } return (x + 0.05) / (y + 0.05); };
  U.minContrast = (fg, stops) => {     // بدترین کنتراست روی ایستگاه‌های گرادیان و نقطه‌ی میانیِ هر دو ایستگاهِ کنار هم
    const pts = stops.map(U.rgb);
    for (let i = 0; i + 1 < stops.length; i++) { const a = U.rgb(stops[i]), b = U.rgb(stops[i + 1]); pts.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); }
    let m = 99; for (let i = 0; i < pts.length; i++) m = Math.min(m, U.contrast(fg, pts[i])); return m;
  };
  U.textOn = stops => { stops = Array.isArray(stops) ? stops : [stops]; return U.minContrast(U.WHITE, stops) >= U.minContrast(U.INK, stops) ? U.WHITE : U.INK; };

  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.debounce = (fn, ms) => { let t = 0; return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(() => fn.apply(c, a), ms); }; };
  U.uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

  /* ---------- ارقام ---------- */
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  U.toFa = s => String(s).replace(/[0-9]/g, d => FA[+d]);
  U.sep = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  U.pad2 = n => (n < 10 ? '0' : '') + n;
  U.mmss = sec => { sec = Math.max(0, Math.floor(sec)); return U.pad2(Math.floor(sec / 60)) + ':' + U.pad2(sec % 60); };

  /* ---------- هش ---------- */
  U.hash32 = str => {          // xmur3 تک‌خروجی
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  };
  let CRC = null;
  U.crc32 = str => {
    if (!CRC) { CRC = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    let c = 0xFFFFFFFF;
    for (let i = 0; i < str.length; i++) c = CRC[(c ^ str.charCodeAt(i)) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  };

  /* ---------- base64 یونیکد ---------- */
  U.b64enc = str => {
    const bytes = new TextEncoder().encode(str); let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  U.b64dec = b64 => {
    b64 = String(b64).replace(/-/g, '+').replace(/_/g, '/'); while (b64.length % 4) b64 += '=';
    const s = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    const bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  };

  /* ---------- تاریخ ---------- */
  U.dayIndex = ts => Math.floor((ts / 60000 - new Date(ts).getTimezoneOffset()) / 1440);  // روزِ محلی از 1970
  U.weekday = di => ((di + 4) % 7 + 7) % 7;               // 0=یکشنبه … 6=شنبه
  U.weekIndex = di => Math.floor((di + 5) / 7);           // هفته از شنبه شروع می‌شود
  U.dateFromDay = di => { const d = new Date(Date.UTC(1970, 0, 1) + di * 86400000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
  U.dayKey = di => { const o = U.dateFromDay(di); return o.y + '-' + U.pad2(o.m) + '-' + U.pad2(o.d); };

  const div = (a, b) => ~~(a / b), mod = (a, b) => a - ~~(a / b) * b;
  function jalCal(jy) {
    const br = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
    const gy = jy + 621; let leapJ = -14, jp = br[0], jump = 0, jm, n, leapG, march;
    for (let i = 1; i < br.length; i++) { jm = br[i]; jump = jm - jp; if (jy < jm) break; leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm; }
    n = jy - jp; leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150; march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    let leap = mod(mod(n + 1, 33) - 1, 4); if (leap === -1) leap = 4;
    return { leap, gy, march };
  }
  const g2d = (gy, gm, gd) => {
    let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  };
  const d2g = jdn => {
    let j = 4 * jdn + 139361631; j += div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1, gm = mod(div(i, 153), 12) + 1, gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { gy, gm, gd };
  };
  U.toJalali = (gy, gm, gd) => {
    const jdn = g2d(gy, gm, gd); let jy = d2g(jdn).gy - 621; const r = jalCal(jy);
    const jdn1f = g2d(jy + 621, 3, r.march); let k = jdn - jdn1f, jm, jd;
    if (k >= 0) { if (k <= 185) { return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 }; } k -= 186; }
    else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
    jm = 7 + div(k, 30); jd = mod(k, 30) + 1; return { jy, jm, jd };
  };
  U.JMONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  U.WEEKDAYS_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
  U.WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  U.MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ---------- لرزش لمسی ---------- */
  const PATTERNS = { tap: 8, tick: 5, ok: [12, 30, 12], win: [20, 40, 20, 40, 70], bump: 26, fail: [60, 30, 60], big: [30, 40, 90], coin: [6, 20, 6] };
  U.vib = name => {
    try { if (ORB.store && ORB.store.state && ORB.store.state.settings.vibrate === false) return; if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(PATTERNS[name] || name); } catch (e) { /* بی‌صدا */ }
  };

  ORB.util = U;
  if (typeof module !== 'undefined' && module.exports) module.exports = U;
})(typeof window !== 'undefined' ? window : globalThis);
