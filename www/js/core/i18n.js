/* اوربیگامی — i18n.js : دو زبان (fa پیش‌فرض / en). کلیدها به‌صورت جفت [فارسی، انگلیسی] ثبت می‌شوند. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('./util.js');
  const dict = {};
  let lang = 'fa';
  const I = {
    get lang() { return lang; },
    set lang(v) { lang = v === 'en' ? 'en' : 'fa'; if (U.hasDOM) { document.documentElement.lang = lang; document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr'; document.documentElement.setAttribute('data-lang', lang); } },
    get rtl() { return lang === 'fa'; },
    /** ثبت دسته‌ای: I.add({ 'key': ['فارسی', 'English'] }) */
    add(obj) { for (const k in obj) dict[k] = obj[k]; },
    has(k) { return !!dict[k]; },
    /** ترجمه با جایگزینی {param}. */
    t(key, params) {
      const e = dict[key];
      let s = e ? (lang === 'en' ? (e[1] != null ? e[1] : e[0]) : e[0]) : key;
      if (params) s = s.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? params[k] : m));
      return s;
    },
    /** انتخاب از جفت یا شیء {fa,en} یا رشته */
    L(x) { if (x == null) return ''; if (typeof x === 'string') return x; if (Array.isArray(x)) return lang === 'en' ? (x[1] != null ? x[1] : x[0]) : x[0]; return lang === 'en' ? (x.en != null ? x.en : x.fa) : x.fa; },
    /** عدد با ارقام زبان فعلی */
    n(v, dec) { let s = typeof v === 'number' ? (dec != null ? v.toFixed(dec) : (Math.abs(v) >= 1000 ? U.sep(v) : String(Math.round(v * 100) / 100))) : String(v); if (lang === 'fa') s = U.toFa(s.replace(/,/g, '٬').replace(/\./g, '٫')); return s; },
    /** تبدیل ارقام در هر رشته */
    d(s) { return lang === 'fa' ? U.toFa(String(s)) : String(s); },
    /** شمارش‌معکوس با روز: «۴ روز و ۱۲:۵۴:۳۰» / «4d 12:54:30» */
    dayHms(sec) {
      sec = Math.max(0, Math.floor(sec || 0));
      const d = Math.floor(sec / 86400), r = sec % 86400, p = x => (x < 10 ? '0' : '') + x;
      const t = p(Math.floor(r / 3600)) + ':' + p(Math.floor(r % 3600 / 60)) + ':' + p(r % 60);
      return this.d(d > 0 ? d + (lang === 'fa' ? ' روز و ' : 'd ') + t : t);
    },
    /** تاریخ جلالی/میلادی برای نمایش */
    dateStr(di) {
      const g = U.dateFromDay(di);
      if (lang === 'fa') { const j = U.toJalali(g.y, g.m, g.d); return U.toFa(j.jd) + ' ' + U.JMONTHS[j.jm - 1] + ' ' + U.toFa(j.jy); }
      return g.d + ' ' + U.MONTHS_EN[g.m - 1] + ' ' + g.y;
    },
    weekdayName(di) { const w = U.weekday(di); return lang === 'fa' ? U.WEEKDAYS_FA[w] : U.WEEKDAYS_EN[w]; },
    /** جمع ساده: plural(n, 'یک', 'چند') */
    list() { return Object.keys(dict); }
  };
  ORB.i18n = I;
  ORB.t = (k, p) => I.t(k, p);
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
