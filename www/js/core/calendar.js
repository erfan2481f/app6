/* اوربیگامی — calendar.js : زمانِ مورد اعتماد (ضد عقب‌بردن ساعت)، رویداد روز */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('./util.js');
  const DAY = 86400000;
  let rolledBack = false, fakeNow = null;

  const cal = {
    /** برای تست */
    setFake(ts) { fakeNow = ts; },
    /** زمان مؤثر: هیچ‌وقت از بیشترین زمان دیده‌شده عقب‌تر نمی‌رود (مگر اصلاح ساعتِ خیلی غلط). */
    now() {
      const real = fakeNow != null ? fakeNow : Date.now();
      const st = ORB.store && ORB.store.state; if (!st) return real;
      const mx = st.clock.max || 0;
      if (real >= mx) { if (real - mx > 5000) { st.clock.max = real; } rolledBack = false; return real; }
      if (mx - real > 2 * DAY) { st.clock.max = real; st.clock.resets = (st.clock.resets || 0) + 1; rolledBack = false; return real; }   // اصلاح ساعتِ خیلی غلط
      rolledBack = true; return mx;
    },
    get rolledBack() { return rolledBack; },
    day() { return U.dayIndex(cal.now()); },
    week() { return U.weekIndex(cal.day()); },
    weekday(di) { return U.weekday(di == null ? cal.day() : di); },
    /** ثانیه تا نیمه‌شبِ محلی */
    secToMidnight() { const t = cal.now(), d = new Date(t); const nx = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); return Math.max(0, Math.floor((nx - t) / 1000)); },
    /** ثانیه تا آغازِ هفته‌ی بعد (نیمه‌شبِ محلیِ شنبه)؛ با حسابِ تقویمیِ محلی تا در روزهای تغییرِ ساعتِ تابستانی (۲۳/۲۵ساعته) هم دقیق باشد */
    secToWeekEnd() {
      const t = cal.now(), d = new Date(t), left = 7 - ((cal.day() + 5) % 7) - 1;
      const nx = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1 + left).getTime();
      return Math.max(0, Math.floor((nx - t) / 1000));
    },

    /** رویداد روز: ضریب‌ها روی جایزه‌ها اعمال می‌شوند. */
    event(di) {
      di = di == null ? cal.day() : di;
      const g = U.dateFromDay(di), j = U.toJalali(g.y, g.m, g.d), wd = U.weekday(di);
      const md = g.m * 100 + g.d;
      if (j.jm === 1 && j.jd <= 3) return { id: 'nowruz', icon: '🌱', fa: 'نوروز؛ بهارِ کاغذی', en: 'Nowruz: Paper Spring', dfa: 'همه‌ی جایزه‌ها دوبرابر!', den: 'All rewards doubled!', mult: { stardust: 2, xp: 2, crystal: 1 } };
      if (j.jm === 9 && j.jd === 30) return { id: 'yalda', icon: '🍉', fa: 'شب یلدا؛ بلندترین شب', en: 'Yalda: Longest Night', dfa: 'تجربه ×۲ و ستاره‌ریزه ×۱٫۵', den: 'XP ×2 and stardust ×1.5', mult: { stardust: 1.5, xp: 2, crystal: 1 } };
      if (md === 812 || md === 813 || md === 814 || md === 1213 || md === 1214 || md === 103 || md === 104 || md === 1021 || md === 1117 || md === 1118) return { id: 'meteor', icon: '☄️', fa: 'بارش شهابی', en: 'Meteor Shower', dfa: 'ستاره‌ریزه ×۱٫۵ برای همه‌ی مأموریت‌ها', den: 'Stardust ×1.5 on every mission', mult: { stardust: 1.5, xp: 1, crystal: 1 } };
      switch (wd) {
        case 6: return { id: 'sat', icon: '✨', fa: 'شنبه‌ی غبارِ ستاره', en: 'Stardust Saturday', dfa: 'ستاره‌ریزه ×۱٫۲۵', den: 'Stardust ×1.25', mult: { stardust: 1.25, xp: 1, crystal: 1 } };
        case 0: return { id: 'sun', icon: '🧠', fa: 'یکشنبه‌ی نبوغ', en: 'Genius Sunday', dfa: 'تجربه ×۱٫۲۵', den: 'XP ×1.25', mult: { stardust: 1, xp: 1.25, crystal: 1 } };
        case 1: return { id: 'mon', icon: '☄️', fa: 'دوشنبه‌ی دنباله‌دارها', en: 'Comet Monday', dfa: 'مأموریت‌های شکار دنباله‌دار ×۲', den: 'Comet-catch missions ×2', mult: { stardust: 1, xp: 1, crystal: 1 }, type: 'catch' };
        case 2: return { id: 'tue', icon: '🚪', fa: 'سه‌شنبه‌ی دروازه‌ها', en: 'Gate Tuesday', dfa: 'مأموریت‌های دروازه ×۲', den: 'Gate missions ×2', mult: { stardust: 1, xp: 1, crystal: 1 }, type: 'gates' };
        case 3: return { id: 'wed', icon: '🌀', fa: 'چهارشنبه‌ی چرخش', en: 'Orbit Wednesday', dfa: 'مأموریت‌های مدار ×۲', den: 'Orbit missions ×2', mult: { stardust: 1, xp: 1, crystal: 1 }, type: 'orbit' };
        default: return { id: 'wknd', icon: '🎉', fa: 'آخر هفته‌ی دوبرابر', en: 'Double Weekend', dfa: 'ستاره‌ریزه ×۲', den: 'Stardust ×2', mult: { stardust: 2, xp: 1, crystal: 1 } };
      }
    }
  };
  ORB.cal = cal;
  if (typeof module !== 'undefined' && module.exports) module.exports = cal;
})(typeof window !== 'undefined' ? window : globalThis);
