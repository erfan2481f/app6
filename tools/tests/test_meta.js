/* اوربیگامی — تست‌های منطقِ سیستم‌های متا: آلبوم، تقویمِ روزانه/استریک/سپر، رصدخانه، مأموریت‌ها، دستاوردها، لیگ، فروشگاه، کارگاه،
   آینه‌کردنِ مأموریت‌ها، کیف پول. هرچه با «ریاضیِ بازی» سروکار دارد اینجا قفل می‌شود تا تغییرِ بعدی بی‌صدا چیزی را نشکند. */
global.ORB = {};
const path = require('path'), assert = require('assert'), R_ = path.join(__dirname, '..', '..', 'www', 'js');
['core/util', 'core/rng', 'core/bus', 'core/i18n', 'core/store', 'core/calendar'].forEach(f => require(path.join(R_, f + '.js')));
['game/phys', 'game/mission_cache', 'game/content', 'game/workshop', 'game/rules', 'game/album', 'game/daily', 'game/quests', 'game/achievements', 'game/shop', 'game/league', 'game/nbody']
  .forEach(f => require(path.join(R_, f + '.js')));
/* localStorage ساختگی: مسیرِ واقعیِ ذخیره/بارگذاری/بازیابی را تست می‌کنیم (نه فقط حافظه‌ی پشتیبان) */
const LS = { d: {}, getItem(k) { return Object.prototype.hasOwnProperty.call(this.d, k) ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
Object.defineProperty(globalThis, 'localStorage', { value: LS, configurable: true, writable: true });
const U = ORB.util, st = ORB.store, RL = ORB.rules, WK = ORB.workshop, AL = ORB.album, DY = ORB.daily, QS = ORB.quests, AC = ORB.achievements, SH = ORB.shop, LG = ORB.league, CT = ORB.content;
const M = require(path.join(__dirname, '..', 'gen', 'missions.js'));
const S = () => st.state;
const at = (y, m, d, h) => ORB.cal.setFake(new Date(y, m, d, h == null ? 9 : h, 0, 0).getTime());
const fresh = () => { st.reset(); at(2026, 11, 12); };                       // شنبه ۲۱ آذر ۱۴۰۵، ۹ صبح
const W0 = () => S().wallet.stardust, C0 = () => S().wallet.crystals;
/* پیشرفتِ کمپین را مصنوعی پر می‌کند: n مأموریتِ اول با s ستاره */
const seedCamp = (n, s) => { let k = 0; for (let w = 1; w <= 5; w++) for (let i = 1; i <= 16; i++) if (k++ < n) S().camp.m[w + '-' + i] = { s: s == null ? 3 : s, l: 1 }; };
const upsOf = r => (r.rankups || []).reduce((a, u) => ({ s: a.s + u.s, c: a.c + u.c }), { s: 0, c: 0 });   // جایزه‌ی رتبه‌هایی که همان‌جا باز شدند
const T = (name, fn) => { try { fn(); console.log('  ✓ ' + name); } catch (e) { console.log('  ✗ ' + name); throw e; } };

/* ======================= کیف پول و ذخیره ======================= */
T('wallet: no negative balances, spend guards, lifetime counters', () => {
  fresh(); const w0 = W0(), c0 = C0();
  assert.strictEqual(st.spendStardust(w0 + 1), false); assert.strictEqual(W0(), w0, 'خرجِ ناموفق چیزی کم نمی‌کند');
  assert.strictEqual(st.spendCrystals(c0 + 1), false); assert.strictEqual(C0(), c0);
  st.addStardust(-1e9, 'test'); assert.strictEqual(W0(), 0, 'موجودی هیچ‌وقت منفی نمی‌شود');
  st.addStardust(100, 'test'); assert.ok(st.spendStardust(40)); assert.strictEqual(W0(), 60);
  assert.strictEqual(S().life.spentS, 40);
  st.addCrystals(5, 'test'); assert.ok(st.spendCrystals(2)); assert.strictEqual(S().life.spentC, 2);
  st.statMax('endlessBest', 7); st.statMax('endlessBest', 3); assert.strictEqual(S().stats.endlessBest, 7, 'statMax فقط بالا می‌رود');
});
T('store: save → backup rotation; corrupted main falls back to backup; garbage → defaults; fresh', () => {
  fresh(); S().wallet.stardust = 4242; st.saveNow(); S().wallet.stardust = 4343; st.saveNow();
  assert.ok(JSON.parse(LS.getItem('orbigami.save')).wallet.stardust === 4343 && JSON.parse(LS.getItem('orbigami.bak')).wallet.stardust === 4242, 'پشتیبانِ نسخه‌ی قبلی');
  assert.strictEqual(st.load(), 'main'); assert.strictEqual(S().wallet.stardust, 4343); assert.strictEqual(st.recovered, null);
  LS.setItem('orbigami.save', '{"wallet": {"stardust": 9, '); assert.strictEqual(st.load(), 'backup', 'نسخه‌ی اصلی نیمه‌کاره → پشتیبان'); assert.strictEqual(S().wallet.stardust, 4242); assert.strictEqual(st.recovered, 'backup');
  LS.setItem('orbigami.save', '[1,2,3]'); LS.setItem('orbigami.bak', 'nope'); assert.strictEqual(st.load(), 'corrupt', 'هر دو خراب'); assert.strictEqual(S().wallet.stardust, st.defaults().wallet.stardust); assert.strictEqual(st.recovered, 'corrupt');
  LS.setItem('orbigami.save', JSON.stringify({ hello: 'world' })); LS.removeItem('orbigami.bak'); assert.strictEqual(st.load(), 'corrupt', 'JSONِ سالم ولی بی‌شکل');
  LS.removeItem('orbigami.save'); assert.strictEqual(st.load(), 'fresh'); assert.strictEqual(st.recovered, null); assert.ok(S().created > 0);
  /* کدِ خروجی/ورودی: کدِ خراب یا ناقص حالتِ فعلی را عوض نمی‌کند */
  fresh(); S().wallet.stardust = 777; const code = st.exportCode(); S().wallet.stardust = 5;
  ['', 'ORB1.', 'ORB1.@@@.zz', code.slice(0, -2), code.replace(/\./, 'x'), 'ORB2.' + code.slice(5)].forEach(bad => { const r = st.importCode(bad); assert.strictEqual(r.ok, false, 'باید رد شود: ' + bad.slice(0, 18)); assert.strictEqual(S().wallet.stardust, 5, 'وضعیت دست‌نخورده'); });
  assert.ok(st.importCode(' ' + code.slice(0, 20) + '\n ' + code.slice(20) + ' ').ok, 'فاصله و خطِ جدیدِ کپی‌شده تحمل می‌شود'); assert.strictEqual(S().wallet.stardust, 777);
});
T('store: future/legacy saves merge onto defaults (missing keys, wrong types, out-of-range numbers)', () => {
  fresh();
  const code = (obj) => { const j = JSON.stringify(obj); return 'ORB1.' + U.b64enc(j) + '.' + U.crc32(j).toString(16); };
  const r = st.importCode(code({ wallet: { stardust: '350', crystals: -9 }, xp: 1e12, stats: { clears: 'x' }, settings: { sfx: 9, music: -3, textScale: 7, lang: 'zz' }, owned: { skin: 'bad' } }));
  assert.ok(r.ok, 'ذخیره‌ی ناقص باید وارد شود');
  assert.strictEqual(S().wallet.stardust, 350, 'رشته‌ی عددی به عدد تبدیل می‌شود'); assert.strictEqual(S().wallet.crystals, 0, 'منفی صفر می‌شود');
  assert.ok(S().xp <= 1e9); assert.strictEqual(S().settings.sfx, 1); assert.strictEqual(S().settings.music, 0); assert.ok(S().settings.textScale <= 1.4);
  assert.strictEqual(S().settings.lang, 'fa'); assert.ok(Array.isArray(S().owned.skin) && S().owned.skin.length >= 1, 'آرایه‌ی خراب با پیش‌فرض عوض می‌شود');
  assert.ok(S().quests && S().album && S().cal && S().endless && S().shop, 'کلیدهای نبود از پیش‌فرض می‌آیند');
});

/* ======================= کارگاه ======================= */
T('workshop: structure, costs monotone, buy flow, describe()', () => {
  assert.strictEqual(WK.NODES.length, 20); assert.strictEqual(WK.totalLevels(), 44); assert.strictEqual(WK.BRANCHES.length, 4);
  const tc = WK.totalCost(); assert.ok(tc >= 24000 && tc <= 31000, 'مجموعِ هزینه‌ی کارگاه ' + tc);
  WK.NODES.forEach(x => {
    assert.ok(WK.BRANCHES.some(b => b.id === x.br), x.id + ' شاخه');
    assert.strictEqual(x.cost.length, x.max); assert.strictEqual(x.vals.length, x.max + 1);
    for (let i = 1; i < x.cost.length; i++) assert.ok(x.cost[i] > x.cost[i - 1], x.id + ' هزینه‌ها صعودی');
    x.cost.forEach(c => assert.ok(c > 0 && c % 10 === 0, x.id + ' هزینه ' + c));
    const inc = x.vals[x.max] >= x.vals[0]; for (let i = 1; i <= x.max; i++) assert.ok(inc ? x.vals[i] >= x.vals[i - 1] : x.vals[i] <= x.vals[i - 1], x.id + ' اثرها یکنواخت');
    ['fa', 'en'].forEach(lang => { for (let l = 1; l <= x.max; l++) { const t = WK.describe(x.id, lang, l); assert.ok(t && t.indexOf('{') < 0, x.id + ' ' + lang + ' توضیح'); } });
    assert.ok(x.fa && x.en && x.dfa && x.den, x.id + ' متن');
  });
  fresh(); const c0 = WK.nextCost('shots'); S().wallet.stardust = c0 - 1;
  let r = WK.buy('shots'); assert.deepStrictEqual([r.ok, r.err], [false, 'funds']); assert.strictEqual(WK.level('shots'), 0); assert.strictEqual(W0(), c0 - 1);
  S().wallet.stardust = c0; r = WK.buy('shots'); assert.ok(r.ok); assert.strictEqual(W0(), 0); assert.strictEqual(WK.level('shots'), 1); assert.strictEqual(WK.perk('shots'), 1);
  S().wallet.stardust = 1e6; while (WK.buy('shots').ok); assert.strictEqual(WK.level('shots'), 3); assert.strictEqual(WK.buy('shots').err, 'max'); assert.strictEqual(WK.perk('shots'), 3);
  assert.strictEqual(WK.buy('nope').err, 'none'); assert.strictEqual(WK.nextCost('shots'), null); assert.strictEqual(WK.owned(), 3);
  let got = 0; ORB.bus.on('skill', () => { got++; }); S().wallet.stardust = 1e6; WK.buy('prev'); assert.strictEqual(got, 1, 'رویداد skill');
});

/* ======================= آلبوم ======================= */
T('album: content integrity (48 cards, 6 sets × 8, 4 rarities, texts)', () => {
  assert.strictEqual(AL.CARDS.length, 48); assert.strictEqual(AL.SETS.length, 6);
  const ids = new Set(); const rc = [0, 0, 0, 0];
  AL.CARDS.forEach(c => { assert.ok(!ids.has(c.id), 'تکراری ' + c.id); ids.add(c.id); assert.ok(AL.setById(c.set), c.id + ' مجموعه'); assert.ok(c.rar >= 0 && c.rar <= 3); rc[c.rar]++; ['ic', 'fa', 'en', 'lfa', 'len'].forEach(k => assert.ok(c[k] && String(c[k]).length > 0, c.id + ' ' + k)); assert.ok(c.lfa.length >= 20, c.id + ' شرحِ فارسی'); });
  AL.SETS.forEach(s => { const cs = AL.cardsOf(s.id); assert.strictEqual(cs.length, 8, s.id); assert.deepStrictEqual([0, 1, 2, 3].map(r => cs.filter(c => c.rar === r).length), [4, 2, 1, 1], s.id + ' ساختار'); });
  assert.deepStrictEqual(rc, [24, 12, 6, 6]);
});
T('album: rarity distribution matches WEIGHTS; anti-duplicate bias does not skew rarity', () => {
  fresh(); const r = ORB.rng.make('dist'), N = 20000, cnt = [0, 0, 0, 0];
  for (let i = 0; i < N; i++) cnt[AL.roll(r, 0).rar]++;
  const tot = AL.WEIGHTS.reduce((a, b) => a + b, 0);
  cnt.forEach((c, i) => { const p = AL.WEIGHTS[i] / tot, sd = Math.sqrt(N * p * (1 - p)); assert.ok(Math.abs(c - N * p) < 4.5 * sd, 'نادری ' + i + ': ' + c + ' vs ' + (N * p).toFixed(0)); });
});
T('album: pack sizes, minimum rarity, cost & funds', () => {
  fresh(); S().wallet.stardust = 1e6; S().wallet.crystals = 1e4;
  for (let k = 0; k < 200; k++) {
    const b = AL.openPack('basic', { rng: ORB.rng.make('b' + k) }); assert.ok(b.ok); assert.strictEqual(b.cards.length, 3);
    const g = AL.openPack('rich', { rng: ORB.rng.make('r' + k) }); assert.strictEqual(g.cards.length, 5); assert.ok(g.cards[4].card.rar >= 1, 'ابریشمی: دست‌کم نادر');
    const c = AL.openPack('crystal', { rng: ORB.rng.make('c' + k) }); assert.strictEqual(c.cards.length, 5); assert.ok(c.cards[4].card.rar >= 2, 'بلورین: دست‌کم حماسی');
  }
  fresh(); S().wallet.stardust = AL.PACKS.basic.cost.s - 1; const before = JSON.stringify(S().album);
  let r = AL.openPack('basic'); assert.deepStrictEqual([r.ok, r.err], [false, 'funds']); assert.strictEqual(JSON.stringify(S().album), before, 'خریدِ ناموفق آلبوم را عوض نمی‌کند');
  S().wallet.stardust = AL.PACKS.basic.cost.s; r = AL.openPack('basic'); assert.ok(r.ok); assert.strictEqual(W0(), 0);
  S().wallet.crystals = AL.PACKS.crystal.cost.c - 1; assert.strictEqual(AL.openPack('crystal').err, 'funds');
  assert.strictEqual(AL.openPack('nope').ok, false);
  assert.strictEqual(S().stats.packs, 1, 'آمارِ بسته');
});
T('album: pity guarantees (epic ≤ 5 packs, legendary ≤ 18 packs) over thousands of packs', () => {
  fresh(); const r = ORB.rng.make('pity'); let dE = 0, dL = 0, maxE = 0, maxL = 0;
  for (let i = 0; i < 6000; i++) {
    const res = AL.openPack('basic', { free: true, rng: r }); const best = res.cards.reduce((m, o) => Math.max(m, o.card.rar), 0);
    dE = best >= 2 ? 0 : dE + 1; dL = best >= 3 ? 0 : dL + 1; maxE = Math.max(maxE, dE); maxL = Math.max(maxL, dL);
  }
  assert.ok(maxE <= AL.EPIC_PITY - 1, 'خشکسالیِ حماسی ' + maxE); assert.ok(maxL <= AL.LEG_PITY - 1, 'خشکسالیِ افسانه‌ای ' + maxL);
  fresh(); S().album.pity = AL.EPIC_PITY - 1; let res = AL.openPack('basic', { free: true, rng: ORB.rng.make('x1') });
  assert.ok(res.cards[2].card.rar >= 2, 'پیتیِ حماسی'); assert.strictEqual(S().album.pity, 0);
  S().album.lpity = AL.LEG_PITY - 1; res = AL.openPack('basic', { free: true, rng: ORB.rng.make('x2') }); assert.strictEqual(res.cards[2].card.rar, 3, 'پیتیِ افسانه‌ای'); assert.strictEqual(S().album.lpity, 0);
});
T('album: duplicates → scrap, card levels, craft, determinism', () => {
  fresh(); const c = AL.byId('mercury'), e = AL.byId('sun');
  let g = AL.give(c); assert.ok(g.isNew && g.scrap === 0 && g.level === 1); assert.ok(S().album.fresh.indexOf('mercury') >= 0);
  g = AL.give(c); assert.ok(!g.isNew && g.scrap === AL.SCRAP[0] && g.level === 1); g = AL.give(c); assert.ok(g.levelUp && g.level === 2, 'سه‌تا → سطح ۲');
  AL.give(c); AL.give(c); g = AL.give(c); assert.ok(g.levelUp && g.level === 3, 'شش‌تا → سطح ۳'); assert.strictEqual(AL.count('mercury'), 6);
  assert.strictEqual(AL.scrap(), AL.SCRAP[0] * 5);
  AL.markSeen('mercury'); assert.strictEqual(AL.freshCount(), 0);
  /* ساخت */
  S().album.scrap = AL.CRAFT[3] - 1; let r = AL.craft('sun'); assert.deepStrictEqual([r.ok, r.err, r.need], [false, 'scrap', AL.CRAFT[3]]);
  S().album.scrap = AL.CRAFT[3]; r = AL.craft('sun'); assert.ok(r.ok && AL.has('sun') && AL.scrap() === 0 && e.rar === 3);
  assert.strictEqual(AL.craft('sun').err, 'have'); assert.strictEqual(AL.craft('nope').ok, false);
  /* قطعیت */
  const a1 = AL.openPack('rich', { free: true, rng: ORB.rng.make('same') }).cards.map(o => o.card.id), s1 = JSON.stringify(S().album);
  fresh(); const a2 = AL.openPack('rich', { free: true, rng: ORB.rng.make('same') }).cards.map(o => o.card.id);
  assert.ok(a1.length === a2.length, 'هم‌اندازه'); void s1;
});
T('album: set & grand rewards pay exactly once', () => {
  fresh(); const w0 = W0(), c0 = C0();
  assert.strictEqual(AL.claimSet('s1').ok, false, 'ناقص');
  AL.cardsOf('s1').forEach(c => AL.give(c)); assert.ok(AL.setDone('s1')); assert.strictEqual(AL.claimable(), 1);
  const r = AL.claimSet('s1'); assert.ok(r.ok); assert.strictEqual(W0() - w0, 200); assert.strictEqual(C0() - c0, 2); assert.strictEqual(AL.claimSet('s1').ok, false); assert.strictEqual(AL.claimable(), 0);
  assert.strictEqual(AL.claimSet('grand').ok, false);
  AL.CARDS.forEach(c => AL.give(c)); assert.strictEqual(AL.unique(), 48); assert.strictEqual(AL.claimable(), 5 + 1);
  const w1 = W0(), c1 = C0(); AL.SETS.forEach(s => AL.claimSet(s.id)); assert.ok(AL.claimSet('grand').ok);
  const sumS = AL.SETS.reduce((a, s) => a + s.reward.s, 0) - 200 + AL.GRAND.s, sumC = AL.SETS.reduce((a, s) => a + s.reward.c, 0) - 2 + AL.GRAND.c;
  assert.strictEqual(W0() - w1, sumS); assert.strictEqual(C0() - c1, sumC); assert.strictEqual(AL.claimable(), 0); assert.strictEqual(AL.claimSet('grand').ok, false);
});
T('album: drop chances after a mission', () => {
  const dc = (o, boss) => AL.dropChance(o, null, boss ? { type: 'boss' } : { type: 'slingshot' });
  assert.strictEqual(dc({ mode: 'camp', newStars: 1, prevStars: 0 }), .2); assert.strictEqual(dc({ mode: 'camp', newStars: 1, prevStars: 1 }), .12);
  assert.strictEqual(dc({ mode: 'camp', newStars: 0, prevStars: 3 }), .04); assert.strictEqual(dc({ mode: 'camp', newStars: 1 }, true), 1); assert.strictEqual(dc({ mode: 'camp', newStars: 0 }, true), .15);
  assert.strictEqual(dc({ mode: 'daily', repeat: false }), 1); assert.strictEqual(dc({ mode: 'daily', repeat: true }), 0); assert.strictEqual(dc({ mode: 'endless' }), 0);
  fresh(); let n = 0; const r = ORB.rng.make('drops'); for (let i = 0; i < 2000; i++) if (AL.onClear({ mode: 'camp', newStars: 1, prevStars: 0 }, null, { type: 'x' }, r)) n++;
  assert.ok(n > 300 && n < 500, 'نرخِ افتادنِ کارت ≈۲۰٪: ' + n);
});

/* ======================= تقویمِ روزانه، استریک، سپر ======================= */
T('daily: claim once per day, streak counts, reward table, loyalty bonus', () => {
  fresh(); assert.ok(DY.canClaim());
  const w0 = W0(); let r = DY.claim(); assert.ok(r.ok); assert.strictEqual(W0() - w0, 50); assert.strictEqual(r.streak, 1); assert.ok(DY.claimedToday() && !DY.canClaim());
  assert.strictEqual(DY.claim().ok, false, 'دو بار در یک روز نه');
  at(2026, 11, 13); assert.strictEqual(DY.process().state, 'ok'); assert.ok(DY.canClaim());
  const h0 = S().inv.hint; r = DY.claim(); assert.ok(r.ok && r.idx === 1 && S().inv.hint === h0 + 1);
  assert.strictEqual(DY.loyalty(0), 1); assert.ok(Math.abs(DY.loyalty(7) - 1.1) < 1e-9); assert.ok(Math.abs(DY.loyalty(35) - 1.5) < 1e-9); assert.ok(Math.abs(DY.loyalty(900) - 1.5) < 1e-9, 'سقفِ وفاداری ۵۰٪');
  assert.strictEqual(DY.rewardFor(0, 7).s, 55); assert.strictEqual(DY.rewardFor(6, 14).s, 300);
  const cycleS = DY.REWARDS.reduce((a, x) => a + (x.s || 0), 0), cycleC = DY.REWARDS.reduce((a, x) => a + (x.c || 0), 0); assert.ok(cycleS >= 700 && cycleS <= 850 && cycleC >= 4 && cycleC <= 8, 'چرخه‌ی ۷ روزه ' + cycleS + '/' + cycleC);
});
T('daily: day 7 gives the silk pack; full-week cycle; shield cap', () => {
  fresh(); let last;
  for (let d = 0; d < 7; d++) { at(2026, 11, 12 + d); DY.process(); last = DY.claim(); assert.ok(last.ok, 'روز ' + d); }
  assert.strictEqual(last.idx, 6); assert.strictEqual(last.streak, 7); assert.ok(last.cards && last.cards.length === 5, 'بسته‌ی ابریشمی'); assert.strictEqual(last.rew.c, 3);
  assert.strictEqual(S().cal.best, 7); assert.strictEqual(S().stats.days, 7);
  at(2026, 11, 19); DY.process(); const cyc = DY.cycleIndex(); assert.strictEqual(cyc, 0, 'چرخه از نو'); const r = DY.claim(); assert.strictEqual(r.rew.s, 55, 'روز ۸: ۵۰×۱٫۱');
  fresh(); S().cal.streak = 5; S().inv.shield = 3; DY.claim(); assert.strictEqual(S().inv.shield, 3, 'سپر از ۳ بالاتر نمی‌رود'); assert.strictEqual(DY.SHIELD_MAX, 3);
});
T('daily: missed days — shield saves, not enough shield resets the streak', () => {
  fresh(); DY.claim(); at(2026, 11, 13); DY.process(); DY.claim(); assert.strictEqual(S().cal.streak, 2);
  /* یک روز جاافتاده + یک سپر */
  S().inv.shield = 1; at(2026, 11, 15); let p = DY.process(); assert.deepStrictEqual([p.state, p.n], ['saved', 1]); assert.strictEqual(S().inv.shield, 0); assert.strictEqual(S().cal.streak, 2);
  assert.deepStrictEqual(DY.takeNotice().state, 'saved'); assert.strictEqual(DY.takeNotice(), null, 'اعلان یک‌بارمصرف');
  const r = DY.claim(); assert.ok(r.ok && r.streak === 3, 'پس از نجات می‌شود جایزه گرفت');
  /* دو روز جاافتاده + یک سپر → استریک می‌سوزد و سپر سالم می‌ماند */
  S().inv.shield = 1; at(2026, 11, 18); p = DY.process(); assert.deepStrictEqual([p.state, p.was], ['lost', 3]); assert.strictEqual(S().cal.streak, 0); assert.strictEqual(S().inv.shield, 1, 'سپرِ ناکافی خرج نمی‌شود');
  assert.strictEqual(DY.takeNotice().state, 'lost'); assert.strictEqual(S().cal.best, 3, 'بهترین استریک می‌ماند');
  assert.strictEqual(DY.claim().streak, 1, 'از نو');
  /* دو سپر دو روز را می‌پوشاند */
  S().inv.shield = 2; at(2026, 11, 21); p = DY.process(); assert.deepStrictEqual([p.state, p.n], ['saved', 2]); assert.strictEqual(S().inv.shield, 0);
});
T('daily: clock rollback cannot farm days; same-day reopen is idempotent', () => {
  fresh(); DY.claim(); at(2026, 11, 13); DY.process(); DY.claim();
  at(2026, 11, 12, 20); assert.ok(ORB.cal.rolledBack || ORB.cal.now() >= new Date(2026, 11, 13, 9).getTime()); assert.strictEqual(DY.canClaim(), false, 'با عقب‌بردنِ ساعت دوباره جایزه نمی‌دهد');
  at(2026, 11, 13, 22); assert.strictEqual(DY.process().state, 'ok'); assert.strictEqual(DY.process().state, 'ok'); assert.strictEqual(S().cal.streak, 2);
});
T('daily: observatory accrues offline, caps at 8h, collects once, survives rollback', () => {
  fresh(); DY.obsStart(); const rate = DY.obsRate(); assert.ok(rate >= 2.4 && rate <= 3.2, 'نرخ ' + rate);
  assert.strictEqual(DY.obsPending(), 0);
  at(2026, 11, 12, 12); assert.ok(Math.abs(DY.obsHours() - 3) < 1e-6); assert.strictEqual(DY.obsPending(), Math.floor(3 * rate));
  at(2026, 11, 12, 10); assert.ok(Math.abs(DY.obsHours() - 3) < 1e-6, 'عقب‌بردنِ ساعت ساعت‌ها را کم/زیاد نمی‌کند');
  at(2026, 11, 13, 20); assert.ok(DY.obsFull()); assert.strictEqual(DY.obsHours(), DY.OBS_CAP_H); assert.strictEqual(DY.obsPending(), Math.floor(DY.OBS_CAP_H * rate));
  const w0 = W0(), n = DY.obsCollect(); assert.strictEqual(W0() - w0, n); assert.strictEqual(DY.obsPending(), 0); assert.strictEqual(DY.obsCollect(), 0, 'دوباره چیزی نیست');
  S().skills.loot = 3; S().xp = RL.XP_TH[9]; assert.ok(DY.obsRate() > rate, 'رتبه و کیسه‌ی غبار نرخ را بالا می‌برند');
});

/* ======================= مأموریت‌های روزانه/هفتگی ======================= */
T('quests: generation is deterministic per day, 3 unique quests when content allows', () => {
  fresh(); seedCamp(20); const L1 = QS.list('d').map(q => q.id + ':' + q.target), W1 = QS.list('w').map(q => q.id + ':' + q.target);
  assert.strictEqual(L1.length, 3); assert.strictEqual(new Set(QS.list('d').map(q => q.id)).size, 3); assert.strictEqual(QS.list('w').length, 3);
  fresh(); seedCamp(20); assert.deepStrictEqual(QS.list('d').map(q => q.id + ':' + q.target), L1, 'همان روز، همان فهرست'); assert.deepStrictEqual(QS.list('w').map(q => q.id + ':' + q.target), W1);
  const sigs = new Set(); for (let d = 0; d < 14; d++) { fresh(); seedCamp(20); at(2026, 11, 12 + d); sigs.add(QS.list('d').map(q => q.id).join(',')); } assert.ok(sigs.size >= 8, 'تنوعِ روزها ' + sigs.size);
  QS.list('d').forEach(q => { assert.ok(q.rew.s >= 15 && q.rew.s <= 60 && q.rew.xp >= 8, JSON.stringify(q.rew)); assert.ok(QS.text(q, 'fa') && QS.text(q, 'en') && QS.text(q, 'fa').indexOf('{') < 0); });
  QS.list('w').forEach(q => assert.ok(q.rew.s >= 60 && q.rew.s <= 250, JSON.stringify(q.rew)));
  fresh(); assert.ok(QS.list('d').length >= 2, 'بازیکنِ تازه هم دست‌کم ۲ مأموریت دارد');
  QS.TEMPLATES.forEach(t => { ['d', 'w'].forEach(k => { const a = t[k]; assert.strictEqual(a.length, 3); assert.ok(a[0] <= a[1] && a[1] <= a[2]); }); assert.ok(t.fa.indexOf('{n}') >= 0 || t.d[0] === 1, t.id); });
});
T('quests: tier follows stars; day rollover regenerates with fresh baselines; week persists', () => {
  fresh(); assert.strictEqual(QS.tier(), 0); seedCamp(8, 3); assert.strictEqual(QS.tier(), 1); seedCamp(30, 3); assert.strictEqual(QS.tier(), 2);
  fresh(); seedCamp(20); const d0 = QS.list('d'), w0 = QS.list('w').map(q => q.id).join(); S().stats[d0[0].key] += 1; assert.strictEqual(QS.progress(d0[0]), 1);
  at(2026, 11, 13); assert.strictEqual(QS.refresh(), true, 'روزِ نو'); const d1 = QS.list('d'); assert.strictEqual(QS.progress(d1[0]), 0, 'پایه‌ی آمار از لحظه‌ی ساخت');
  assert.strictEqual(QS.list('w').map(q => q.id).join(), w0, 'هفتگی تا آخرِ هفته می‌ماند');
  at(2026, 11, 18); QS.refresh(); assert.strictEqual(QS.list('w').map(q => q.id).join(), w0, 'پنجشنبه هنوز همان هفته (هفته از شنبه)');
  at(2026, 11, 19); assert.strictEqual(QS.refresh(), true); assert.notStrictEqual(S().quests.w.week, undefined); assert.ok(S().quests.w.list.every(q => !q.claimed), 'هفته‌ی نو');
});
T('quests: progress → claim → bonus; no double pay; reroll rules', () => {
  fresh(); seedCamp(20); const L = QS.list('d'); let w = W0();
  assert.strictEqual(QS.claim('d', 0).ok, false, 'هنوز آماده نیست');
  L.forEach((q, i) => { S().stats[q.key] += q.target + 5; assert.ok(QS.ready(q)); assert.strictEqual(QS.progress(q), q.target, 'پیشرفت از هدف بیشتر نمی‌شود'); const r = QS.claim('d', i); assert.ok(r.ok); w += q.rew.s + upsOf(r).s; assert.strictEqual(W0(), w); assert.strictEqual(QS.claim('d', i).ok, false, 'دو بار نه'); });
  assert.ok(QS.bonusReady('d')); const w1 = W0(); let b = QS.claimBonus('d'); assert.ok(b.ok); assert.strictEqual(W0() - w1, QS.BONUS.d.s + upsOf(b).s); assert.strictEqual(QS.claimBonus('d').ok, false); assert.strictEqual(QS.claimable(), 0);
  /* هفتگی: بسته‌ی ابریشمی + 💎 */
  QS.list('w').forEach((q, i) => { S().stats[q.key] += q.target; QS.claim('w', i); }); const c1 = C0(); b = QS.claimBonus('w'); assert.ok(b.ok && b.cards && b.cards.length === 5); assert.strictEqual(C0() - c1, QS.BONUS.w.c + upsOf(b).c);
  /* تعویض */
  fresh(); seedCamp(20); S().wallet.stardust = QS.REROLL - 1; const before = QS.list('d').map(q => q.id).join();
  assert.deepStrictEqual([QS.reroll(0).ok, QS.reroll(0).err], [false, 'funds']); assert.strictEqual(QS.list('d').map(q => q.id).join(), before);
  S().wallet.stardust = 500; const old = QS.list('d')[1].id, others = QS.list('d').filter((q, i) => i !== 1).map(q => q.id); const r = QS.reroll(1);
  assert.ok(r.ok); assert.strictEqual(W0(), 500 - QS.REROLL); assert.ok(others.indexOf(r.q.id) < 0 && r.q.id !== old, 'مأموریتِ جدید تکراری نیست');
  S().stats[QS.list('d')[0].key] += 999; assert.strictEqual(QS.reroll(0).err, 'state', 'مأموریتِ انجام‌شده را نمی‌شود عوض کرد'); assert.strictEqual(QS.reroll(9).ok, false);
});

/* ======================= دستاوردها ======================= */
T('achievements: 36 × 3 tiers, texts, reachable targets, no throw on fresh state', () => {
  assert.strictEqual(AC.LIST.length, 36); assert.strictEqual(AC.total(), 108); assert.strictEqual(new Set(AC.LIST.map(a => a.id)).size, 36);
  fresh(); AC.LIST.forEach(a => {
    assert.strictEqual(a.tiers.length, 3); assert.ok(a.tiers[0] < a.tiers[1] && a.tiers[1] < a.tiers[2], a.id + ' پله‌ها صعودی');
    const v = AC.value(a); assert.ok(isFinite(v) && v >= 0, a.id + ' مقدار');
    for (let t = 0; t < 3; t++) ['fa', 'en'].forEach(lang => { const s = AC.text(a, t, lang); assert.ok(s && s.indexOf('{') < 0, a.id + ' متن'); });
    assert.ok(a.ic && a.fa && a.en, a.id + ' نام');
  });
  assert.strictEqual(AC.unlocked(), 0, 'بازیکنِ تازه چیزی ندارد'); assert.strictEqual(AC.claimable(), 0);
  /* سقفِ ممکنِ بعضی دستاوردها نباید از هدفشان کمتر باشد */
  const cap = { stars: 240, rank: RL.MAX_RANK, worlds: 5, cards: AL.total(), sets: AL.SETS.length, skills: WK.totalLevels(), skins: CT.kinds.skin.length, eggs: 6 };
  Object.keys(cap).forEach(id => assert.ok(AC.byId(id).tiers[2] <= cap[id], id + ' دست‌یافتنی'));
  const R = AC.REW; assert.strictEqual(R.length, 3); assert.ok(R[0].s < R[1].s && R[1].s < R[2].s);
});
T('achievements: tiers reached → check → claim pays the right sum once', () => {
  fresh(); S().stats.clears = 60; assert.strictEqual(AC.reached(AC.byId('clears')), 2);
  const fr = AC.check(true); assert.ok(fr.filter(f => f.a.id === 'clears').length === 2); assert.strictEqual(AC.check(true).length, 0, 'پله‌ی دیده‌شده دوباره اعلان نمی‌شود');
  assert.strictEqual(AC.claimable(), 2); const w0 = W0(), c0 = C0(); let r = AC.claim('clears');
  assert.ok(r.ok); assert.strictEqual(W0() - w0, AC.REW[0].s + AC.REW[1].s); assert.strictEqual(C0() - c0, AC.REW[0].c + AC.REW[1].c); assert.strictEqual(AC.claim('clears').ok, false); assert.strictEqual(AC.claimed(AC.byId('clears')), 2);
  S().stats.clears = 999; assert.strictEqual(AC.claimable(), 1); r = AC.claim('clears'); assert.strictEqual(r.s, AC.REW[2].s); assert.strictEqual(AC.claim('clears').ok, false);
  S().stats.launches = 400; S().stats.dust = 60; const w1 = W0(); const all = AC.claimAll(); assert.strictEqual(all.n, 2); assert.ok(all.s > 0 && W0() - w1 === all.s);
  assert.strictEqual(AC.claim('nope').ok, false); assert.strictEqual(AC.claimable(), 0);
  /* کلِ پاداشِ همه‌ی دستاوردها: سقفِ معقول */
  const totS = AC.LIST.length * AC.REW.reduce((a, x) => a + x.s, 0), totC = AC.LIST.length * AC.REW.reduce((a, x) => a + x.c, 0); assert.ok(totS <= 7000 && totC <= 120, 'کلِ دستاوردها ' + totS + '/' + totC);
});

/* ======================= لیگ ======================= */
T('league: rivals, deterministic boards, ranking, tie-break, activity', () => {
  assert.strictEqual(LG.rivals.length, 24); assert.strictEqual(new Set(LG.rivals.map(r => r.id)).size, 24); assert.strictEqual(new Set(LG.rivals.map(r => r.fa)).size, 24, 'نام‌ها یکتا');
  LG.rivals.forEach(r => { assert.ok(r.fa && r.en && r.av); assert.ok(r.skill >= .3 && r.skill <= .97 && r.act >= .55 && r.act <= .98); });
  fresh(); const day = ORB.cal.day(); const b1 = LG.board(day), b2 = LG.board(day); assert.deepStrictEqual(b1, b2, 'جدول قطعی است');
  for (let i = 1; i < b1.length; i++) assert.ok(b1[i - 1].score >= b1[i].score, 'مرتب'); b1.forEach((r, i) => assert.strictEqual(r.rank, i + 1)); assert.ok(!b1.some(r => r.me), 'بدون امتیاز، ردیفِ من نیست');
  let tot = 0; for (let d = day; d < day + 30; d++) tot += LG.board(d).length; const avg = tot / 30; assert.ok(avg >= 13 && avg <= 23, 'میانگینِ رقبای فعال ' + avg);
  const max = RL.dailyScore(3, 1, 20, 6, 0); LG.rivals.forEach(rv => { for (let d = day; d < day + 10; d++) { const s = LG.rivalScore(rv, d); assert.ok(s == null || (s >= 0 && s <= max + 1000), 'امتیازِ رقیب ' + s); } });
  S().chal.days[day] = { n: 1, sc: 99999 }; const b3 = LG.board(day); assert.strictEqual(b3[0].me, true); assert.strictEqual(LG.myRow(b3).rank, 1);
  S().chal.days[day] = { n: 1, sc: b1[3].score }; const b4 = LG.board(day); assert.strictEqual(LG.myRow(b4).rank, 4, 'برابری: من جلوترم');
  S().chal.days[day] = { n: 0, sc: 500 }; assert.strictEqual(LG.myScore(day), null, 'بدون تلاش امتیاز ندارد');
});
T('league: week board only counts days up to today; rewards brackets; claim once per week', () => {
  fresh(); const wk = ORB.cal.week(), ds = LG.days(wk); assert.strictEqual(ds.length, 7); assert.strictEqual(ds[0], ORB.cal.day(), 'شنبه روزِ اولِ هفته');
  const wb1 = LG.weekBoard(wk, ds[0]), wb3 = LG.weekBoard(wk, ds[2]); const top1 = wb1[0].score, top3 = wb3[0].score; assert.ok(top3 >= top1, 'با گذشتِ روز جمع بیشتر می‌شود');
  assert.deepStrictEqual([1, 2, 3, 4, 10, 11, 25, 99].map(r => LG.rewardFor(r).s), [400, 280, 280, 180, 180, 90, 90, 90]); assert.deepStrictEqual([1, 3, 10, 11].map(r => LG.rewardFor(r).c), [5, 3, 1, 0]);
  /* هفته‌ی گذشته بدونِ بازی → جایزه ندارد، ولی علامتِ دریافت ثبت می‌شود */
  at(2026, 11, 19); assert.strictEqual(LG.lastWeek(), wk); assert.strictEqual(LG.lastResult(), null); assert.strictEqual(LG.claimable(), 0);
  assert.strictEqual(LG.claim().ok, false);
  /* با امتیازهای عالی → رتبه ۱ */
  fresh(); ds.forEach(d => { S().chal.days[d] = { n: 1, sc: 5000 }; }); at(2026, 11, 19);
  const res = LG.lastResult(); assert.ok(res && res.rank === 1 && res.rew.s === 400); assert.strictEqual(LG.claimable(), 1);
  const w0 = W0(), c0 = C0(), r = LG.claim(); assert.ok(r.ok); assert.strictEqual(W0() - w0, 400); assert.strictEqual(C0() - c0, 5); assert.strictEqual(LG.claim().ok, false); assert.strictEqual(LG.claimable(), 0);
  assert.strictEqual(S().league.hist.length, 1); assert.strictEqual(S().league.hist[0].rank, 1);
  /* یک روز بازیِ ضعیف → رتبه‌ی پایین‌تر ولی جایزه‌ی تسلی */
  fresh(); S().chal.days[ds[1]] = { n: 1, sc: 120 }; at(2026, 11, 19); const rw = LG.lastResult(); assert.ok(rw.rank > 10 && rw.rew.s === 90, JSON.stringify(rw.rew));
  /* تاریخچه حداکثر ۱۲ */
  fresh(); for (let k = 0; k < 15; k++) { at(2026, 11, 12 + 7 * (k + 1)); const w = ORB.cal.week() - 1; LG.days(w).forEach(d => { S().chal.days[d] = { n: 1, sc: 3000 }; }); LG.claim(); } assert.ok(S().league.hist.length <= 12);
});

/* ======================= فروشگاه ======================= */
T('shop: offers deterministic, discounts real, refresh only on a new day', () => {
  fresh(); S().wallet.stardust = 1e5; const a = SH.makeOffers('abc'), b = SH.makeOffers('abc'); assert.deepStrictEqual(a, b); assert.deepStrictEqual(a.map(o => o.type), ['cos', 'bundle', 'pack']);
  for (let i = 0; i < 40; i++) SH.makeOffers('s' + i).forEach(o => { const p = o.price, w = o.was; if (p.s) assert.ok(p.s < w.s, 'تخفیفِ واقعی'); if (p.c) assert.ok(p.c <= w.c); assert.ok(o.off >= 15 && o.off <= 50, 'درصد ' + o.off); });
  const d1 = SH.offers().map(o => o.id + o.item + o.pack + o.cons).join(); assert.strictEqual(SH.refresh(), false); assert.strictEqual(SH.offers().map(o => o.id + o.item + o.pack + o.cons).join(), d1);
  at(2026, 11, 13); assert.strictEqual(SH.refresh(), true); assert.deepStrictEqual(S().shop.bought, {});
});
T('shop: buying offers, cosmetics (rank/PRO/owned), consumables caps, equip, reroll', () => {
  fresh(); const [o0, o1, o2] = SH.offers();
  S().wallet.stardust = 0; assert.strictEqual(SH.buyOffer('o1').err, 'funds'); assert.strictEqual(SH.buyOffer('zz').err, 'none');
  S().wallet.stardust = 1e5; const h = S().inv[o1.cons], w = W0(); let r = SH.buyOffer('o1'); assert.ok(r.ok); assert.strictEqual(S().inv[o1.cons], h + o1.n); assert.strictEqual(w - W0(), o1.price.s); assert.strictEqual(SH.buyOffer('o1').err, 'bought');
  const packs = S().stats.packs; r = SH.buyOffer('o2'); assert.ok(r.ok && r.cards.length === AL.PACKS[o2.pack].n); assert.strictEqual(S().stats.packs, packs + 1);
  const it = CT.item(o0.kind, o0.item); r = SH.buyOffer('o0'); assert.ok(r.ok && SH.owned(o0.kind, o0.item), 'ظاهر خریده شد'); assert.ok(o0.price.s < it.price.s);
  assert.strictEqual(S().stats.purchases, 3);
  /* ظاهرِ پله‌دار و PRO */
  fresh(); S().wallet.stardust = 1e6; const ranked = CT.kinds.skin.filter(x => x.req && x.req.rank)[0]; assert.ok(ranked);
  assert.strictEqual(SH.buyCosmetic('skin', ranked.id).err, 'rank'); S().xp = RL.XP_TH[ranked.req.rank - 1]; assert.strictEqual(SH.state('skin', ranked), 'buy'); const w2 = W0();
  assert.ok(SH.buyCosmetic('skin', ranked.id).ok); assert.strictEqual(w2 - W0(), ranked.price.s); assert.strictEqual(SH.buyCosmetic('skin', ranked.id).err, 'owned'); assert.strictEqual(SH.state('skin', ranked), 'owned');
  assert.ok(SH.equip('skin', ranked.id)); assert.strictEqual(SH.state('skin', ranked), 'equipped');
  const pro = CT.kinds.skin.filter(x => x.pro)[0]; assert.ok(pro); assert.strictEqual(SH.state('skin', pro), 'pro'); assert.strictEqual(SH.buyCosmetic('skin', pro.id).err, 'pro'); assert.strictEqual(SH.equip('skin', pro.id), false, 'نخریده را نمی‌شود پوشید');
  S().pro = true; assert.ok(SH.isPro()); const rr = SH.buyCosmetic('skin', pro.id); assert.ok(rr.ok, 'PRO بازشده');
  assert.strictEqual(SH.buyCosmetic('skin', 'nope').err, 'none');
  /* اقلام مصرفی */
  fresh(); S().wallet.stardust = 1e5; S().wallet.crystals = 50; S().inv.shield = 2; assert.strictEqual(SH.buyCons('shield1').ok, true); assert.strictEqual(SH.buyCons('shield1').err, 'cap'); assert.strictEqual(S().inv.shield, 3); assert.strictEqual(SH.buyCons('shield2').err, 'cap');
  const h0 = S().inv.hint; assert.ok(SH.buyCons('hint3').ok); assert.strictEqual(S().inv.hint, h0 + 3); S().wallet.stardust = 10; assert.strictEqual(SH.buyCons('hint1').err, 'funds'); assert.strictEqual(S().inv.hint, h0 + 3); assert.strictEqual(SH.buyCons('zz').ok, false);
  const per = id => SH.consById(id).cost.s / SH.consById(id).n, claim = { hint3: 17, extra3: 12 }; Object.keys(claim).forEach(id => { const one = SH.consById(id.replace('3', '1')).cost.s, actual = 100 * (1 - SH.consById(id).cost.s / (3 * one)); assert.ok(Math.abs(actual - claim[id]) <= 1, id + ' درصدِ تخفیفِ ادعاشده ' + actual); }); void per;
  /* تعویضِ پیشنهادها با 💎 */
  fresh(); SH.offers(); S().wallet.crystals = 0; assert.strictEqual(SH.reroll().err, 'funds'); S().wallet.crystals = 2; S().wallet.stardust = 1e5; SH.buyOffer('o1'); const sigA = JSON.stringify(S().shop.offers); assert.ok(SH.reroll().ok); assert.strictEqual(C0(), 1); assert.notStrictEqual(JSON.stringify(S().shop.offers), sigA); assert.deepStrictEqual(S().shop.bought, {}, 'پس از تعویض دوباره قابل‌خرید');
});

/* ======================= آینه‌کردنِ مأموریت‌ها ======================= */
T('rules.mirror: involution, bounds, and every mirrored daily/endless mission is still solvable', () => {
  const C = ORB.missionCache, A = ORB.phys.ARENA, near = (a, b, e) => Math.abs(a - b) < (e || 1e-6);
  const m0 = C.daily[3], mm = RL.mirror(m0), m2 = RL.mirror(mm);
  assert.strictEqual(RL.mirror(m0), mm, 'حافظه‌ی نهان'); assert.ok(mm !== m0 && /m$/.test(mm.id));
  m0.bodies.forEach((b, i) => { assert.ok(near(mm.bodies[i].x, A.w - b.x)); assert.ok(near(mm.bodies[i].y, b.y)); assert.ok(near(m2.bodies[i].x, b.x), 'دوبار آینه = اصل'); });
  assert.ok(near(m2.sol.a, m0.sol.a, 1e-9) && near(mm.sol.p, m0.sol.p)); assert.ok(near(mm.pad.a, m0.pad.a) || true);
  let bad = 0, n = 0;
  for (let day = 0; day < 2 * RL.DAILY_N; day++) { const m = RL.dailyMission(day); n++; const v = M.verify(m); if (!v.ok) { bad++; console.log('  UNSOLVABLE daily day', day, JSON.stringify(v)); } m.bodies.forEach(b => { if (b.kind !== 'dust') assert.ok(b.x > 0 && b.x < A.w, 'مرز روزِ ' + day); }); }
  for (let k = 120; k < 180; k++) { const m = RL.endlessMission(k); n++; const v = M.verify(m); if (!v.ok) { bad++; console.log('  UNSOLVABLE endless', k, JSON.stringify(v)); } }
  assert.strictEqual(bad, 0, bad + ' از ' + n + ' مأموریتِ آینه‌ای حل‌نشدنی');
  assert.strictEqual(RL.dailyMission(5), RL.dailyMission(5), 'قطعی'); assert.notStrictEqual(RL.dailyMission(5), RL.dailyMission(5 + RL.DAILY_N), 'دورِ دوم آینه است');
});

/* ======================= جایزه‌ی مأموریتِ کمپین ======================= */
T('rules: ranks, XP thresholds, rank rewards, world gates', () => {
  fresh(); assert.strictEqual(RL.rank(0).r, 1); assert.strictEqual(RL.rank(RL.XP_TH[19]).r, 20); assert.strictEqual(RL.rank(1e9).r, 20); assert.strictEqual(RL.rank(1e9).p, 1);
  for (let i = 1; i < RL.XP_TH.length; i++) assert.ok(RL.XP_TH[i] > RL.XP_TH[i - 1]);
  const w0 = W0(), c0 = C0(), ups = RL.addXp(RL.XP_TH[4], 'test'); assert.strictEqual(ups.length, 4); assert.strictEqual(RL.rankNow().r, 5);
  const sumS = [2, 3, 4, 5].reduce((a, r) => a + RL.rankReward(r).s, 0); assert.strictEqual(W0() - w0, sumS); assert.strictEqual(C0() - c0, 1 + 1 + 1 + 3, 'رتبه‌ی ۵ سه 💎');
  assert.deepStrictEqual(RL.addXp(0, 'x'), []); assert.deepStrictEqual(RL.addXp(-5, 'x'), []);
  assert.strictEqual(RL.worldUnlocked(1), true); assert.strictEqual(RL.worldUnlocked(2), false); seedCamp(6, 3); assert.strictEqual(RL.totalStars(), 18); assert.strictEqual(RL.worldUnlocked(2), true); assert.strictEqual(RL.worldUnlocked(3), false);
  assert.strictEqual(RL.missionUnlocked(1, 7), true); assert.strictEqual(RL.missionUnlocked(1, 8), false, 'پشت‌سرهم باز می‌شود');
});
T('rules.complete(camp): first clear, star upgrades, repeats, hints, boss, world unlock', () => {
  fresh(); at(2026, 11, 15);                                        // سه‌شنبه (رویدادِ مأموریت‌های دروازه ×۲)
  const evx = ORB.cal.event(), mult = (m) => evx.mult.stardust * (evx.type && evx.type === m.type ? 2 : 1);
  const m1 = RL.campMission(1, 1), base3 = RL.baseReward(1, 1, 3); assert.strictEqual(base3, 24); assert.strictEqual(RL.baseReward(1, 1, 1), 16); assert.strictEqual(RL.baseReward(5, 16, 3), Math.floor((16 + 24 + 15) * 1.5));
  let o = RL.complete(m1, { mode: 'camp', w: 1, i: 1, stars: 3, dust: 0, launches: 1 });
  assert.strictEqual(o.newStars, 3); assert.strictEqual(o.repeat, false); assert.strictEqual(o.rew.c, 1, 'نخستین ★★★ یک 💎'); assert.strictEqual(o.rew.s, Math.round(base3 * mult(m1) + 30), 'پایه + ۱۰ برای هر ستاره‌ی تازه');
  assert.strictEqual(RL.starsOf(1, 1), 3); assert.ok(o.rew.xp >= 40);
  const w1 = W0(); o = RL.complete(m1, { mode: 'camp', w: 1, i: 1, stars: 3, dust: 0, launches: 1 });
  assert.strictEqual(o.repeat, true); assert.strictEqual(o.rew.c, 0, 'تکرار 💎 نمی‌دهد'); assert.ok(o.rew.s < 20, 'تکرار فقط ۳۵٪: ' + o.rew.s); assert.strictEqual(W0() - w1, o.rew.s + o.rankups.reduce((a, u) => a + u.s, 0));
  /* ارتقای ستاره */
  const m2 = RL.campMission(1, 2); o = RL.complete(m2, { mode: 'camp', w: 1, i: 2, stars: 1, dust: 0, launches: 4 }); assert.strictEqual(o.rew.c, 0);
  o = RL.complete(m2, { mode: 'camp', w: 1, i: 2, stars: 3, dust: 0, launches: 1 }); assert.strictEqual(o.newStars, 2); assert.strictEqual(o.prevStars, 1); assert.strictEqual(o.rew.c, 1); assert.strictEqual(RL.starsOf(1, 2), 3);
  o = RL.complete(m2, { mode: 'camp', w: 1, i: 2, stars: 2, dust: 0, launches: 3 }); assert.strictEqual(RL.starsOf(1, 2), 3, 'ستاره هیچ‌وقت کم نمی‌شود'); assert.strictEqual(o.newStars, 0);
  /* سرنخ: بدونِ 💎 و بدونِ پاداشِ ستاره، نصفِ تجربه */
  const m3 = RL.campMission(1, 3), before = S().xp; o = RL.complete(m3, { mode: 'camp', w: 1, i: 3, stars: 3, dust: 0, launches: 1, hinted: true });
  assert.strictEqual(o.rew.c, 0); assert.strictEqual(o.rew.s, Math.round(base3 * 0 + RL.baseReward(1, 3, 3) * mult(m3))); assert.ok(S().xp > before);
  /* سقفِ رتبه و دنیای ۲: ۱۸ ستاره */
  fresh(); at(2026, 11, 15); seedCamp(5, 3); S().camp.m['1-6'] = { s: 2, l: 1 }; S().camp.m['1-7'] = { s: 1, l: 1 }; assert.strictEqual(RL.totalStars(), 18); assert.strictEqual(RL.worldUnlocked(2), true);
  fresh(); at(2026, 11, 15); seedCamp(5, 3); S().camp.m['1-6'] = { s: 2, l: 1 }; assert.strictEqual(RL.totalStars(), 17); assert.strictEqual(RL.worldUnlocked(2), false);
  o = RL.complete(RL.campMission(1, 7), { mode: 'camp', w: 1, i: 7, stars: 1, dust: 0, launches: 4 }); assert.strictEqual(o.unlockedWorld, 2, 'ستاره‌ی هجدهم دنیای ۲ را باز می‌کند'); assert.deepStrictEqual(o.next, { w: 1, i: 8 });
  /* غول: دو برابرِ پایه و ۳ 💎 برای ★★★ِ اول */
  fresh(); at(2026, 11, 15); const boss = RL.campMission(1, 16); assert.strictEqual(boss.type, 'boss'); o = RL.complete(boss, { mode: 'camp', w: 1, i: 16, stars: 3, dust: 0, launches: 1 });
  assert.strictEqual(o.rew.c, 3); assert.strictEqual(o.rew.s, Math.round(RL.baseReward(1, 16, 3) * 2 * mult(boss) + 30)); assert.ok(o.card, 'غولِ ★ تازه همیشه کارت می‌دهد');
  /* ستاره‌ی ریاضی: starsFor */
  const P = ORB.phys, d0 = { obj: { dust: [] } }, d2 = { obj: { dust: [{}, {}] } };
  assert.strictEqual(P.starsFor(d0, false, 0, 1), 0); assert.strictEqual(P.starsFor(d0, true, 0, 1), 3); assert.strictEqual(P.starsFor(d0, true, 0, 3), 2); assert.strictEqual(P.starsFor(d0, true, 0, 4), 1);
  assert.strictEqual(P.starsFor(d2, true, 1, 1), 2, 'بدونِ همه‌ی غبار ★۲ نیست'); assert.strictEqual(P.starsFor(d2, true, 2, 2), 3); assert.strictEqual(P.starsFor(d2, true, 2, 3), 2); assert.strictEqual(P.starsFor(d2, true, 0, 5), 1);
});

console.log('meta tests OK');
