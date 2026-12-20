/* اوربیگامی — quests.js : ماموریت‌های روزانه (۳ تا) و هفتگی (۳ تا) با پاداش ویژه؛ پیشرفت = تغییرِ آمارها از لحظه‌ی ساخت. منطق خالص. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('../core/util.js');
  const Q = {};
  const S = () => ORB.store.state;
  const RL = () => ORB.rules;
  const cleared = () => RL().totalCleared();

  /* t: {id, stat, ic, fa, en, d:[هدفِ روزانه برای ۳ سطح], w:[هدفِ هفتگی], k: ضریبِ سختی، disp: تقسیم برای نمایش، req()} */
  const T = (id, stat, ic, fa, en, d, w, k, req, disp) => ({ id, stat, ic, fa, en, d, w, k: k || 1, req: req || (() => true), disp: disp || 1 });
  Q.TEMPLATES = [
    T('clears', 'clears', '🎯', '{n} مأموریت را تمام کن', 'Finish {n} missions', [2, 3, 4], [10, 16, 24], 1),
    T('launches', 'launches', '🚀', '{n} بار پرتاب کن', 'Launch {n} times', [8, 12, 18], [40, 70, 100], .8),
    T('stars3', 'stars3', '⭐', '{n} بار ★★★ بگیر', 'Earn ★★★ {n} times', [1, 2, 3], [4, 7, 10], 1.3, () => cleared() >= 3),
    T('dust', 'dust', '✨', '{n} ستاره‌ریزه جمع کن', 'Collect {n} stardust', [8, 15, 25], [60, 110, 170], 1, () => cleared() >= 2),
    T('perfects', 'perfects', '🏹', '{n} بار با پرتابِ اول به هدف برس', 'Hit the goal on the first launch {n} times', [1, 2, 3], [4, 7, 10], 1.2, () => cleared() >= 5),
    T('gates', 'gates', '🚪', 'از {n} دروازه عبور کن', 'Pass through {n} gates', [3, 6, 10], [12, 20, 30], 1, () => cleared() >= 8),
    T('catches', 'catches', '☄️', '{n} دنباله‌دار را شکار کن', 'Catch {n} comets', [1, 2, 3], [4, 6, 9], 1.1, () => cleared() >= 10),
    T('orbits', 'orbits', '🪐', '{n} بار مدار بگیر', 'Hold orbit {n} times', [1, 2, 3], [4, 6, 9], 1.1, () => cleared() >= 12),
    T('wormholes', 'wormholes', '🌀', 'از {n} کرم‌چاله عبور کن', 'Cross {n} wormholes', [1, 2, 3], [3, 6, 9], 1.2, () => RL().worldUnlocked(5)),
    T('daily', 'daily', '🏆', 'چالش روزانه را انجام بده', 'Finish the daily challenge', [1, 1, 1], [3, 4, 5], 1.2, () => cleared() >= 4),
    T('sand', 'sandSec', '🔭', '{n} دقیقه در ساندباکس بمان', 'Spend {n} min in the sandbox', [60, 120, 240], [300, 600, 1200], .9, () => cleared() >= 3, 60),
    T('notes', 'notes', '🎶', '{n} نت در جعبه‌ی موزیکال بنواز', 'Play {n} notes in the Music Box', [10, 25, 50], [60, 120, 200], .8, () => cleared() >= 3),
    T('nudges', 'nudges', '💨', '{n} بار ضربه‌ی کمکی بزن', 'Use the nudge {n} times', [2, 4, 6], [8, 14, 20], .9, () => ORB.workshop && ORB.workshop.level('nudge') > 0),
    T('merges', 'merges', '💥', '{n} ادغام در ساندباکس بساز', 'Cause {n} mergers in the sandbox', [2, 4, 6], [8, 15, 25], .9, () => cleared() >= 3),
    T('exps', 'exps', '🧪', '{n} آزمایش ساندباکس را کامل کن', 'Complete {n} sandbox experiments', [1, 1, 1], [1, 2, 3], 1.5, () => cleared() >= 6),
    T('packs', 'packs', '📦', '{n} بسته‌ی کارت باز کن', 'Open {n} card packs', [1, 1, 1], [2, 3, 4], 1, () => cleared() >= 4),
    T('cards', 'cards', '🃏', '{n} کارت به آلبوم اضافه کن', 'Add {n} cards to the album', [1, 2, 3], [4, 6, 9], 1, () => cleared() >= 4),
    T('buys', 'purchases', '🛍️', '{n} خرید از فروشگاه انجام بده', 'Make {n} shop purchases', [1, 1, 1], [1, 2, 3], 1, () => cleared() >= 6)
  ];
  const BY = {}; Q.TEMPLATES.forEach(t => { BY[t.id] = t; });
  Q.tpl = id => BY[id];

  const CORE = ['clears', 'launches', 'dust', 'stars3', 'perfects'];
  const DAILY_BASE = [20, 28, 36], WEEKLY_BASE = [80, 105, 130];
  Q.BONUS = { d: { s: 30, xp: 40 }, w: { s: 140, c: 2, xp: 120, pack: 'rich' } };
  Q.REROLL = 40;

  Q.tier = () => { const s = RL().totalStars(); return s < 24 ? 0 : s < 90 ? 1 : 2; };
  const eligible = () => Q.TEMPLATES.filter(t => t.req());
  const stat = k => S().stats[k] || 0;

  function make(tpl, kind, tier) {
    const tgt = (kind === 'd' ? tpl.d : tpl.w)[tier], base = (kind === 'd' ? DAILY_BASE : WEEKLY_BASE)[tier];
    return { id: tpl.id, key: tpl.stat, target: tgt, base: stat(tpl.stat), rew: { s: Math.round(base * tpl.k / 5) * 5, xp: kind === 'd' ? Math.round(14 * tpl.k) : Math.round(46 * tpl.k) }, claimed: false };
  }
  function pick(kind, seed, taken) {
    const r = ORB.rng.make(seed), tier = Q.tier(), pool = eligible().filter(t => taken.indexOf(t.id) < 0);
    if (!pool.length) return null;
    return make(r.pick(pool), kind, tier);
  }
  function generate(kind, seed) {
    const r = ORB.rng.make(seed), tier = Q.tier(); let pool = eligible(); const list = [];
    const core = pool.filter(t => CORE.indexOf(t.id) >= 0); const first = r.pick(core.length ? core : pool);
    list.push(make(first, kind, tier)); pool = pool.filter(t => t.id !== first.id);
    const rest = r.shuffle(pool);
    for (let i = 0; i < rest.length && list.length < 3; i++) list.push(make(rest[i], kind, tier));
    return list;
  }

  /** ساختِ فهرستِ امروز/این‌هفته در صورت نیاز */
  Q.refresh = () => {
    const q = S().quests, day = ORB.cal.day(), week = ORB.cal.week(); let changed = false;
    if (q.d.day !== day || !q.d.list.length) { q.d = { day, list: generate('d', 'dq' + day), bonus: false }; changed = true; }
    if (q.w.week !== week || !q.w.list.length) { q.w = { week, list: generate('w', 'wq' + week), bonus: false }; changed = true; }
    if (changed) ORB.store.touch();
    return changed;
  };
  Q.list = kind => { Q.refresh(); return S().quests[kind].list; };
  Q.progress = q => U.clamp(stat(q.key) - q.base, 0, q.target);
  Q.done = q => Q.progress(q) >= q.target;
  Q.ready = q => Q.done(q) && !q.claimed;
  Q.allClaimed = kind => Q.list(kind).every(q => q.claimed);
  Q.bonusReady = kind => Q.allClaimed(kind) && !S().quests[kind].bonus;
  Q.text = (q, lang) => {
    const t = BY[q.id], s = lang === 'en' ? t.en : t.fa, v = Math.round(q.target / t.disp);
    return s.replace('{n}', lang === 'en' ? String(v) : ORB.i18n.n(v));
  };
  Q.claim = (kind, idx) => {
    const q = Q.list(kind)[idx]; if (!q || !Q.ready(q)) return { ok: false };
    q.claimed = true; ORB.store.addStardust(q.rew.s, 'quest'); const ups = ORB.rules.addXp(q.rew.xp, 'quest'); ORB.store.touch();
    if (ORB.bus) ORB.bus.emit('quest:claim', kind, idx);
    return { ok: true, rew: q.rew, rankups: ups };
  };
  Q.claimBonus = kind => {
    if (!Q.bonusReady(kind)) return { ok: false };
    const b = Q.BONUS[kind], st = ORB.store; S().quests[kind].bonus = true;
    st.addStardust(b.s, 'quest'); st.addCrystals(b.c, 'quest'); const ups = ORB.rules.addXp(b.xp, 'quest');
    let cards = null; if (b.pack && ORB.album) { const r = ORB.album.openPack(b.pack, { free: true }); if (r.ok) cards = r.cards; }
    st.touch(); return { ok: true, rew: b, rankups: ups, cards };
  };
  /** تعویض یک ماموریتِ روزانه (انجام‌نشده) با هزینه‌ی ✨ */
  Q.reroll = idx => {
    const L = Q.list('d'), q = L[idx]; if (!q || q.claimed || Q.done(q)) return { ok: false, err: 'state' };
    if (!ORB.store.spendStardust(Q.REROLL)) return { ok: false, err: 'funds' };
    const taken = L.map(x => x.id), nq = pick('d', 'rr' + ORB.cal.day() + ':' + idx + ':' + (S().quests.d.rr = (S().quests.d.rr | 0) + 1), taken);
    if (!nq) { ORB.store.addStardust(Q.REROLL, 'refund'); return { ok: false, err: 'none' }; }
    L[idx] = nq; ORB.store.touch(); return { ok: true, q: nq };
  };
  Q.claimable = () => {
    let n = 0; ['d', 'w'].forEach(k => { Q.list(k).forEach(q => { if (Q.ready(q)) n++; }); if (Q.bonusReady(k)) n++; });
    return n;
  };
  Q.summary = () => { const L = Q.list('d'); return { done: L.filter(q => Q.done(q)).length, total: L.length, claim: Q.claimable() }; };

  ORB.quests = Q;
  if (typeof module !== 'undefined' && module.exports) module.exports = Q;
})(typeof window !== 'undefined' ? window : globalThis);
