/* اوربیگامی — dots.js : نقطه‌های اعلانِ نوارِ پایین (جایزه‌ی آماده، کارت تازه، خبر…) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const ui = ORB.ui, bus = ORB.bus, S = () => ORB.store.state;
  let timer = 0, last = '';

  const num = (m, f) => { try { return m && m[f] ? m[f]() : 0; } catch (e) { return 0; } };

  /** شمارش‌ها؛ برای تست و صفحه‌ی «بیشتر» هم قابل‌استفاده */
  function counts() {
    const st = S();
    return {
      cal: ORB.daily && num(ORB.daily, 'canClaim') ? 1 : 0,
      quests: num(ORB.quests, 'claimable'), ach: num(ORB.achievements, 'claimable'), league: num(ORB.league, 'claimable'),
      album: num(ORB.album, 'claimable') + num(ORB.album, 'freshCount'),
      news: ORB.news && ORB.news.unseen() ? 1 : 0,
      sandbox: st.tips && !st.tips.sbSeen && st.flags && st.flags.tutorial ? 1 : 0
    };
  }
  function update() {
    if (!ui || !S()) return; const c = counts();
    const key = JSON.stringify(c); if (key === last) return; last = key;
    ui.navDot('home', c.cal + c.quests > 0);
    ui.navDot('journey', false);
    ui.navDot('sandbox', c.sandbox > 0);
    ui.navDot('album', c.album > 0);
    ui.navDot('more', c.ach + c.league + c.news > 0);
  }
  function soon() { clearTimeout(timer); timer = setTimeout(() => { last = ''; update(); }, 120); }

  ORB.dots = { update: () => { last = ''; update(); }, counts };
  if (bus) {
    bus.on('store:change', soon); bus.on('store:reset', soon); bus.on('screen', id => {
      if (id === 'sandbox' && S() && S().tips && !S().tips.sbSeen) { S().tips.sbSeen = 1; ORB.store.touch(); }
      soon();
    });
    bus.on('visible', soon);
  }
})(typeof window !== 'undefined' ? window : globalThis);
