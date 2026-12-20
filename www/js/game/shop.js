/* اوربیگامی — shop.js : فروشگاهِ درون‌بازی (✨/💎 فقط از بازی). پیشنهادهای روزانه، اقلام مصرفی، ظاهر. بدون پرداخت و تبلیغ. منطق خالص. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('../core/util.js');
  const Sh = {};
  const S = () => ORB.store.state;
  const C = () => ORB.content;

  /* اقلامِ مصرفی. cap: سقفِ موجودی */
  Sh.CONS = [
    { id: 'hint1', inv: 'hint', n: 1, cost: { s: 60 }, ic: '💡', fa: 'سرنخ', en: 'Hint', dfa: 'یک سرنخِ کامل برای هر مأموریت', den: 'A full hint for any mission' },
    { id: 'hint3', inv: 'hint', n: 3, cost: { s: 150 }, ic: '💡', fa: 'سه سرنخ', en: '3 Hints', dfa: 'بسته‌ی سه‌تایی؛ ۱۷٪ ارزان‌تر', den: 'Triple pack, 17% cheaper' },
    { id: 'extra1', inv: 'extra', n: 1, cost: { s: 80 }, ic: '➕', fa: 'پرتاب اضافه', en: 'Extra launch', dfa: 'وقتی پرتاب‌ها تمام شد ادامه بده', den: 'Keep going when launches run out' },
    { id: 'extra3', inv: 'extra', n: 3, cost: { s: 210 }, ic: '➕', fa: 'سه پرتاب اضافه', en: '3 Extra launches', dfa: 'بسته‌ی سه‌تایی؛ ۱۲٪ ارزان‌تر', den: 'Triple pack, 12% cheaper' },
    { id: 'shield1', inv: 'shield', n: 1, cost: { s: 320 }, ic: '🛡️', fa: 'سپرِ استریک', en: 'Streak shield', dfa: 'یک روزِ ازدست‌رفته را جبران می‌کند (حداکثر ۳)', den: 'Covers one missed day (max 3)', cap: 3 },
    { id: 'shield2', inv: 'shield', n: 1, cost: { c: 2 }, ic: '🛡️', fa: 'سپرِ استریک (بلور)', en: 'Streak shield (gems)', dfa: 'همان سپر، با بلور', den: 'The same shield, bought with gems', cap: 3 }
  ];
  Sh.consById = id => Sh.CONS.filter(x => x.id === id)[0];

  const afford = p => (!p.s || S().wallet.stardust >= p.s) && (!p.c || S().wallet.crystals >= p.c);
  const pay = p => { if (!afford(p)) return false; if (p.s) ORB.store.spendStardust(p.s); if (p.c) ORB.store.spendCrystals(p.c); return true; };
  Sh.afford = afford;

  Sh.isPro = () => !!S().pro;
  Sh.reqOk = it => !it.req || !it.req.rank || ORB.rules.rankNow().r >= it.req.rank;
  Sh.owned = (kind, id) => S().owned[kind].indexOf(id) >= 0;
  /** وضعیتِ یک آیتمِ ظاهر: 'equipped' | 'owned' | 'pro' | 'rank' | 'buy' */
  Sh.state = (kind, it) => {
    if (S().equip[kind] === it.id) return 'equipped';
    if (Sh.owned(kind, it.id)) return 'owned';
    if (it.pro && !Sh.isPro()) return 'pro';
    if (!Sh.reqOk(it)) return 'rank';
    return 'buy';
  };

  /** خرید و (اختیاری) پوشیدن */
  Sh.buyCosmetic = (kind, id, price) => {
    const it = ORB.content.item(kind, id); if (!it) return { ok: false, err: 'none' };
    if (Sh.owned(kind, id)) return { ok: false, err: 'owned' };
    if (it.pro && !Sh.isPro()) return { ok: false, err: 'pro' };
    if (!Sh.reqOk(it)) return { ok: false, err: 'rank' };
    const p = price || it.price || {}; if (!(p.s || p.c)) { S().owned[kind].push(id); ORB.store.touch(); return { ok: true }; }
    if (!pay(p)) return { ok: false, err: 'funds' };
    S().owned[kind].push(id); ORB.store.stat('purchases'); ORB.store.touch(); if (ORB.bus) ORB.bus.emit('purchase', kind, id);
    return { ok: true };
  };
  Sh.equip = (kind, id) => {
    if (!Sh.owned(kind, id)) return false;
    if (kind === 'avatar') S().profile.avatar = id; else S().equip[kind] = id;
    ORB.store.touch(); if (ORB.bus) ORB.bus.emit('equip', kind, id); return true;
  };
  Sh.equipped = kind => (kind === 'avatar' ? S().profile.avatar : S().equip[kind]);

  Sh.buyCons = id => {
    const x = Sh.consById(id); if (!x) return { ok: false };
    const inv = S().inv; if (x.cap && inv[x.inv] + x.n > x.cap) return { ok: false, err: 'cap' };
    if (!pay(x.cost)) return { ok: false, err: 'funds' };
    inv[x.inv] += x.n; ORB.store.stat('purchases'); ORB.store.touch(); if (ORB.bus) ORB.bus.emit('purchase', 'cons', id); return { ok: true };
  };

  /* ---------- پیشنهادهای روزانه ---------- */
  const discount = (p, off) => { const o = {}; if (p.s) o.s = Math.max(10, Math.round(p.s * (1 - off) / 5) * 5); if (p.c) o.c = Math.max(1, Math.ceil(p.c * (1 - off))); return o; };
  function candidates() {
    const out = [];
    ['skin', 'theme', 'trail', 'avatar'].forEach(kind => ORB.content.kinds[kind].forEach(it => { if (it.price && !it.pro && !Sh.owned(kind, it.id) && Sh.reqOk(it)) out.push({ kind, it }); }));
    return out;
  }
  /** ساختِ فهرست با بذر؛ هرکدام: {id,type,kind?,item?,cons?,pack?,n?,price,was,off} */
  Sh.makeOffers = seed => {
    const r = ORB.rng.make(seed), list = [], cs = candidates();
    if (cs.length) { const c = r.pick(cs), off = r.pick([.2, .25, .3, .35, .4]); list.push({ id: 'o0', type: 'cos', kind: c.kind, item: c.it.id, price: discount(c.it.price, off), was: c.it.price, off: Math.round(off * 100) }); }
    const bundles = [
      { cons: 'hint', n: 5, was: { s: 300 }, price: { s: 210 }, ic: '💡', fa: 'پنج سرنخ', en: '5 Hints' },
      { cons: 'extra', n: 5, was: { s: 400 }, price: { s: 280 }, ic: '➕', fa: 'پنج پرتاب اضافه', en: '5 Extra launches' },
      { cons: 'hint', n: 2, was: { s: 120 }, price: { s: 60 }, ic: '💡', fa: 'دو سرنخ', en: '2 Hints' }];
    const b = r.pick(bundles); list.push({ id: 'o1', type: 'bundle', cons: b.cons, n: b.n, ic: b.ic, fa: b.fa, en: b.en, price: b.price, was: b.was, off: Math.round((1 - b.price.s / b.was.s) * 100) });
    const pk = r.pick(['basic', 'rich']), base = ORB.album.PACKS[pk].cost.s, off = pk === 'basic' ? .35 : .25;
    list.push({ id: 'o2', type: 'pack', pack: pk, price: discount({ s: base }, off), was: { s: base }, off: Math.round(off * 100) });
    return list;
  };
  Sh.refresh = () => {
    const sh = S().shop, day = ORB.cal.day();
    if (sh.day !== day || !sh.offers.length) { sh.day = day; sh.offers = Sh.makeOffers('shop' + day); sh.rerolls = 0; sh.bought = {}; ORB.store.touch(); return true; }
    return false;
  };
  Sh.offers = () => { Sh.refresh(); return S().shop.offers; };
  Sh.REROLL_GEMS = 1;
  Sh.reroll = () => {
    Sh.refresh(); const sh = S().shop;
    if (!ORB.store.spendCrystals(Sh.REROLL_GEMS)) return { ok: false, err: 'funds' };
    sh.rerolls++; sh.offers = Sh.makeOffers('shop' + sh.day + 'r' + sh.rerolls); sh.bought = {}; ORB.store.touch(); return { ok: true };
  };
  Sh.buyOffer = id => {
    Sh.refresh(); const sh = S().shop, o = sh.offers.filter(x => x.id === id)[0]; if (!o) return { ok: false, err: 'none' };
    if (sh.bought[id]) return { ok: false, err: 'bought' };
    if (o.type === 'cos') {
      if (Sh.owned(o.kind, o.item)) return { ok: false, err: 'owned' };
      const r = Sh.buyCosmetic(o.kind, o.item, o.price); if (r.ok) sh.bought[id] = 1; ORB.store.touch(); return r;
    }
    if (o.type === 'bundle') { if (!pay(o.price)) return { ok: false, err: 'funds' }; S().inv[o.cons] += o.n; sh.bought[id] = 1; ORB.store.stat('purchases'); ORB.store.touch(); if (ORB.bus) ORB.bus.emit('purchase', 'bundle', id); return { ok: true }; }
    if (o.type === 'pack') {
      if (!afford(o.price)) return { ok: false, err: 'funds' };
      pay(o.price); const r = ORB.album.openPack(o.pack, { free: true }); sh.bought[id] = 1; ORB.store.stat('purchases'); ORB.store.touch(); if (ORB.bus) ORB.bus.emit('purchase', 'pack', id);
      return { ok: true, cards: r.cards, pack: o.pack };
    }
    return { ok: false };
  };

  ORB.shop = Sh;
  if (typeof module !== 'undefined' && module.exports) module.exports = Sh;
})(typeof window !== 'undefined' ? window : globalThis);
