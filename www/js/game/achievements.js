/* اوربیگامی — achievements.js : ۳۶ دستاورد، هرکدام ۳ پله (برنز/نقره/طلا) = ۱۰۸ پله. منطق خالص + اعلان. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('../core/util.js');
  const H = {};
  const S = () => ORB.store.state;
  const st = k => () => S().stats[k] || 0;

  /* get(): مقدارِ فعلی؛ tiers: سه هدف؛ disp: مقیاسِ نمایش (مثلاً ثانیه→دقیقه) */
  const A = (id, ic, fa, en, dfa, den, get, tiers, disp) => ({ id, ic, fa, en, dfa, den, get, tiers, disp: disp || 1 });
  H.LIST = [
    A('clears', '🛫', 'پروازنده', 'Flyer', '{n} مأموریت را تمام کن', 'Finish {n} missions', st('clears'), [10, 60, 200]),
    A('stars', '⭐', 'ستاره‌چین', 'Star Gatherer', '{n} ستاره‌ی مأموریت جمع کن', 'Collect {n} mission stars', () => ORB.rules.totalStars(), [20, 80, 180]),
    A('stars3', '🌟', 'بی‌نقص‌کار', 'Flawless', '{n} بار ★★★ بگیر', 'Earn ★★★ {n} times', st('stars3'), [5, 30, 90]),
    A('perfects', '🏹', 'تیرانداز', 'Archer', '{n} بار با پرتابِ اول به هدف برس', 'Hit the goal on the first launch {n} times', st('perfects'), [5, 25, 80]),
    A('launches', '🚀', 'پرتاب‌کننده', 'Launcher', '{n} بار پرتاب کن', 'Launch {n} times', st('launches'), [50, 300, 1000]),
    A('dust', '✨', 'غبارجو', 'Dust Seeker', '{n} ستاره‌ریزه جمع کن', 'Collect {n} stardust', st('dust'), [50, 300, 1200]),
    A('dist', '🧵', 'بخیه‌زنِ بلندپرواز', 'Long Stitcher', '{n} واحد بخیه بدوز', 'Stitch {n} units of thread', st('dist'), [20000, 150000, 600000]),
    A('gates', '🚪', 'دروازه‌بان', 'Gatekeeper', 'از {n} دروازه عبور کن', 'Pass {n} gates', st('gates'), [10, 60, 200]),
    A('catches', '☄️', 'شکارچی', 'Comet Hunter', '{n} دنباله‌دار را شکار کن', 'Catch {n} comets', st('catches'), [3, 15, 40]),
    A('orbits', '🪐', 'مدارگیر', 'Orbit Keeper', '{n} بار مدار بگیر', 'Hold orbit {n} times', st('orbits'), [3, 15, 40]),
    A('wormholes', '🌀', 'کرم‌چاله‌نورد', 'Wormhole Rider', 'از {n} کرم‌چاله عبور کن', 'Cross {n} wormholes', st('wormholes'), [3, 20, 60]),
    A('crashBH', '🕳️', 'بلعیده‌ی سیاه', 'Swallowed', '{n} بار به سیاه‌چاله بیفت', 'Fall into a black hole {n} times', st('crashBH'), [1, 10, 30]),
    A('fails', '🍂', 'از افتادن می‌آموزم', 'Learning to Fall', '{n} پرتابِ ناموفق', '{n} failed launches', st('fails'), [10, 50, 200]),
    A('hints', '💡', 'شاگردِ فروتن', 'Humble Pupil', '{n} بار سرنخ بگیر', 'Ask for a hint {n} times', st('hints'), [1, 10, 30]),
    A('nudges', '💨', 'دست‌به‌کار', 'Hands On', '{n} بار ضربه‌ی کمکی بزن', 'Use the nudge {n} times', st('nudges'), [5, 30, 100]),
    A('daily', '🏆', 'هر روز یک چالش', 'A Challenge a Day', '{n} چالش روزانه را انجام بده', 'Finish {n} daily challenges', st('daily'), [1, 7, 30]),
    A('streak', '🔥', 'پیوسته', 'Unbroken', 'استریکِ {n} روزه بساز', 'Reach a {n}-day streak', () => S().cal.best || 0, [3, 7, 30]),
    A('days', '📅', 'همیشگی', 'Regular', '{n} روز جایزه‌ی روزانه بگیر', 'Claim the daily reward on {n} days', st('days'), [3, 14, 60]),
    A('rank', '🎖️', 'پله‌پله', 'Step by Step', 'به رتبه‌ی {n} برس', 'Reach rank {n}', () => ORB.rules.rankNow().r, [5, 10, 20]),
    A('worlds', '🗺️', 'جهان‌گشت', 'Globetrotter', '{n} دنیا را کامل تمام کن', 'Fully clear {n} worlds', () => { let n = 0; for (let w = 1; w <= 5; w++) if (ORB.rules.worldCleared(w) >= 16) n++; return n; }, [1, 3, 5]),
    A('endless', '🌠', 'بی‌پایان‌رو', 'Endless Runner', 'در بی‌پایان به موجِ {n} برس', 'Reach wave {n} in Endless', () => S().endless.best || 0, [5, 20, 50]),
    A('cards', '🃏', 'کارت‌جمع‌کن', 'Card Collector', '{n} کارتِ متفاوت داشته باش', 'Own {n} different cards', () => ORB.album.unique(), [8, 24, 48]),
    A('packs', '📦', 'بسته‌گشا', 'Pack Opener', '{n} بسته‌ی کارت باز کن', 'Open {n} card packs', st('packs'), [1, 10, 40]),
    A('sets', '📚', 'مجموعه‌دار', 'Set Builder', '{n} مجموعه‌ی آلبوم را کامل کن', 'Complete {n} album sets', () => ORB.album.setsDone(), [1, 3, 6]),
    A('skills', '🛠️', 'کارگاه‌دار', 'Workshop Owner', '{n} سطح ارتقا بخر', 'Buy {n} upgrade levels', () => ORB.workshop.owned(), [3, 15, 40]),
    A('purchases', '🛍️', 'مشتریِ خوب', 'Good Customer', '{n} خرید از فروشگاه', '{n} shop purchases', st('purchases'), [1, 10, 40]),
    A('skins', '🎨', 'خوش‌پوش', 'Dapper', '{n} پوسته‌ی هواپیما داشته باش', 'Own {n} plane skins', () => S().owned.skin.length, [3, 6, 10]),
    A('bodies', '🪐', 'آفریدگار', 'Creator', '{n} جرم در ساندباکس بساز', 'Create {n} sandbox bodies', st('bodies'), [10, 60, 250]),
    A('merges', '💥', 'بلعنده', 'Devourer', '{n} ادغامِ کیهانی بساز', 'Cause {n} cosmic mergers', st('merges'), [3, 20, 80]),
    A('supernovas', '🎆', 'ابرنواخترساز', 'Supernova Maker', '{n} ابرنواختر راه بینداز', 'Trigger {n} supernovae', st('supernovas'), [1, 5, 20]),
    A('exps', '🧪', 'آزمایشگر', 'Experimenter', '{n} آزمایشِ ساندباکس را کامل کن', 'Complete {n} sandbox experiments', st('exps'), [1, 5, 10]),
    A('notes', '🎶', 'نوازنده', 'Musician', '{n} نت در جعبه‌ی موزیکال بنواز', 'Play {n} Music Box notes', st('notes'), [20, 200, 1000]),
    A('sandSec', '⏱️', 'ساندباکس‌نشین', 'Sandbox Dweller', '{n} دقیقه در ساندباکس بمان', 'Spend {n} minutes in the sandbox', st('sandSec'), [120, 900, 3600], 60),
    A('playSec', '⏳', 'همنشینِ کاغذ', 'Paper Companion', '{n} دقیقه بازی کن', 'Play for {n} minutes', st('playSec'), [600, 7200, 36000], 60),
    A('shares', '📤', 'پیام‌رسان', 'Messenger', '{n} بار اشتراک‌گذاری کن', 'Share {n} times', st('shares'), [1, 5, 15]),
    A('eggs', '🥚', 'کنجکاو', 'Curious', '{n} راز را پیدا کن', 'Find {n} secrets', () => Object.keys(S().flags.egg || {}).length, [1, 3, 6])
  ];
  H.REW = [{ s: 20, c: 0 }, { s: 50, c: 1 }, { s: 110, c: 2 }];
  H.TIER_IC = ['🥉', '🥈', '🥇'];
  const BY = {}; H.LIST.forEach(a => { BY[a.id] = a; });
  H.byId = id => BY[id];

  const rec = id => { const a = S().ach; return a[id] || (a[id] = { r: 0, c: 0 }); };
  H.value = a => a.get();
  /** پله‌ی رسیده (۰..۳) */
  H.reached = a => { const v = a.get(); let t = 0; for (let i = 0; i < 3; i++) if (v >= a.tiers[i]) t = i + 1; return t; };
  H.claimed = a => (S().ach[a.id] ? S().ach[a.id].c : 0);
  H.claimable = () => H.LIST.reduce((n, a) => n + Math.max(0, H.reached(a) - H.claimed(a)), 0);
  H.unlocked = () => H.LIST.reduce((n, a) => n + H.reached(a), 0);
  H.total = () => H.LIST.length * 3;
  H.text = (a, tier, lang) => { const v = Math.round(a.tiers[Math.min(tier, 2)] / a.disp); return (lang === 'en' ? a.den : a.dfa).replace('{n}', lang === 'en' ? String(v) : ORB.i18n.n(v)); };

  /** بررسی و اعلانِ پله‌های تازه. silent=true بدون توست */
  H.check = silent => {
    let any = false; const fresh = [];
    H.LIST.forEach(a => {
      const r = rec(a.id), t = H.reached(a);
      if (t > r.r) { for (let k = r.r + 1; k <= t; k++) fresh.push({ a, tier: k }); r.r = t; any = true; }
    });
    if (any) { ORB.store.touch(); if (!silent && ORB.bus) fresh.forEach(f => ORB.bus.emit('ach:ready', f.a, f.tier)); }
    return fresh;
  };

  /** دریافتِ همه‌ی پله‌های آماده‌ی یک دستاورد */
  H.claim = id => {
    const a = BY[id]; if (!a) return { ok: false };
    const r = rec(id), t = H.reached(a); if (t <= r.c) return { ok: false };
    let s = 0, c = 0; for (let k = r.c; k < t; k++) { s += H.REW[k].s; c += H.REW[k].c; }
    r.c = t; r.r = Math.max(r.r, t);
    ORB.store.addStardust(s, 'ach'); if (c) ORB.store.addCrystals(c, 'ach'); ORB.store.touch();
    if (ORB.bus) ORB.bus.emit('ach:claim', a, t);
    return { ok: true, s, c, tier: t };
  };
  H.claimAll = () => { let s = 0, c = 0, n = 0; H.LIST.forEach(a => { const r = H.claim(a.id); if (r.ok) { s += r.s; c += r.c; n++; } }); return { n, s, c }; };

  H.init = () => {
    const bus = ORB.bus; let t = 0;
    const later = () => { clearTimeout(t); t = setTimeout(() => H.check(false), 300); };
    ['stat', 'mission:done', 'card', 'skill', 'rankup', 'daily:claim', 'setclaim', 'purchase'].forEach(e => bus.on(e, later));
    H.check(true);
  };

  ORB.achievements = H;
  if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
