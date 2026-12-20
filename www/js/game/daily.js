/* اوربیگامی — daily.js : تقویم جایزه‌ی ۷ روزه، استریک با سپر، رصدخانه‌ی آفلاین. منطق خالص (به store و ORB.cal وابسته). */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const D = {};
  const S = () => ORB.store.state;
  const today = () => ORB.cal.day();

  /* جایزه‌ی هر روزِ چرخه. s=✨ c=💎 hint/extra/shield=اقلام pack=بسته‌ی کارت */
  D.REWARDS = [
    { s: 50 }, { s: 70, hint: 1 }, { s: 60, c: 1 }, { s: 110, extra: 1 }, { s: 70, c: 1 }, { s: 150, shield: 1 }, { s: 250, c: 3, pack: 'rich' }
  ];
  D.SHIELD_MAX = 3;
  /** ضریبِ وفاداری: هر هفته‌ی کامل ۱۰٪ بیشتر ✨ (تا ۵۰٪) */
  D.loyalty = streak => 1 + Math.min(5, Math.floor(streak / 7)) * .1;
  D.cycleIndex = () => S().cal.streak % 7;
  D.rewardFor = (idx, streak) => {
    const r = Object.assign({}, D.REWARDS[idx % 7]);
    if (r.s) r.s = Math.round(r.s * D.loyalty(streak == null ? S().cal.streak : streak));
    return r;
  };
  /* روزهای تقویمیِ دریافت‌شده (۶۰ روزِ آخر): حتی اگر ساعت بیش از ۲ روز عقب برود و «اصلاح» شناخته شود، هر روزِ تقویمی فقط یک‌بار جایزه دارد */
  D.HIST_MAX = 60;
  const claimedOn = day => { const c = S().cal; return c.last === day || (c.hist || []).indexOf(day) >= 0; };
  D.canClaim = () => !claimedOn(today());
  D.claimedToday = () => claimedOn(today());

  /** در شروع برنامه/بازگشت از پس‌زمینه: روزهای از دست‌رفته را با سپر جبران می‌کند یا استریک را صفر می‌کند */
  D.last = { state: 'none' };
  D.process = () => {
    const c = S().cal, inv = S().inv, t = today();
    let res = { state: 'none' };
    if (c.last >= 0 && c.streak > 0) {
      const gap = t - c.last, missed = gap - 1;
      if (gap <= 1) res = { state: 'ok' };
      else if (inv.shield >= missed) { inv.shield -= missed; c.last = t - 1; ORB.store.touch(); if (ORB.bus) ORB.bus.emit('streak:saved', missed); res = { state: 'saved', n: missed }; }
      else { const was = c.streak; c.streak = 0; ORB.store.touch(); if (ORB.bus) ORB.bus.emit('streak:lost', was); res = { state: 'lost', was }; }
    }
    if (res.state === 'saved' || res.state === 'lost') D.last = res;
    return res;
  };
  /** اعلانِ یک‌بارمصرفِ نتیجه‌ی process() برای نمایش در خانه */
  D.takeNotice = () => { const r = D.last; D.last = { state: 'none' }; return r.state === 'none' ? null : r; };

  /** دریافتِ جایزه‌ی امروز */
  D.claim = () => {
    if (!D.canClaim()) return { ok: false };
    const c = S().cal, inv = S().inv, st = ORB.store, idx = D.cycleIndex(), rew = D.rewardFor(idx);
    if (rew.s) st.addStardust(rew.s, 'daily'); if (rew.c) st.addCrystals(rew.c, 'daily');
    if (rew.hint) inv.hint += rew.hint; if (rew.extra) inv.extra += rew.extra; if (rew.shield) inv.shield = Math.min(D.SHIELD_MAX, inv.shield + rew.shield);
    let cards = null; if (rew.pack && ORB.album) { const r = ORB.album.openPack(rew.pack, { free: true }); if (r.ok) cards = r.cards; }
    c.streak++; c.best = Math.max(c.best || 0, c.streak); c.last = today(); c.claimedDay = c.last;
    const hist = c.hist || (c.hist = []); if (hist.indexOf(c.last) < 0) hist.push(c.last); while (hist.length > D.HIST_MAX) hist.shift();
    st.stat('days'); st.touch();
    if (ORB.bus) ORB.bus.emit('daily:claim', idx, c.streak);
    return { ok: true, idx, rew, cards, streak: c.streak };
  };

  /* ---------- رصدخانه‌ی آفلاین: ستاره‌ریزه‌ی جمع‌شده در غیاب ---------- */
  D.OBS_CAP_H = 8;
  D.obsRate = () => 2 + .5 * (ORB.rules ? ORB.rules.rankNow().r : 1) + (ORB.workshop ? ORB.workshop.perk('loot') : 0) * .2;   // ✨ در ساعت
  D.obsStart = () => { const f = S().flags; if (!f.obs) { f.obs = ORB.cal.now(); ORB.store.touch(); } return f.obs; };
  D.obsHours = () => { const f = S().flags, now = ORB.cal.now(); if (!f.obs) return 0; return Math.max(0, Math.min(D.OBS_CAP_H, (now - f.obs) / 3600000)); };
  D.obsPending = () => Math.floor(D.obsHours() * D.obsRate());
  D.obsFull = () => D.obsHours() >= D.OBS_CAP_H - 1e-6;
  D.obsCollect = () => {
    const n = D.obsPending(); if (n < 1) return 0;
    S().flags.obs = ORB.cal.now(); ORB.store.addStardust(n, 'obs'); ORB.store.touch(); return n;
  };

  ORB.daily = D;
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
