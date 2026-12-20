/* اوربیگامی — فازینگ و سلامتِ ذخیره.
   ۱) ذخیره‌ی خراب/خصمانه (هر فیلد با null/[]/{}/رشته/منفی/بی‌نهایت…) نباید بارگذاری یا هیچ‌یک از خواننده‌های رابط را بشکند؛
   ۲) ذخیره‌ی سالم و پُر دقیقاً با رفت‌وبرگشت برمی‌گردد (اعتبارسنج‌ها داده‌ی واقعی را حذف نمی‌کنند)؛
   ۳) کدِ ورودیِ مخرب/تصادفی هرگز Object.prototype را آلوده نمی‌کند و هرگز پرتاب نمی‌کند؛
   ۴) دنباله‌های تصادفیِ عملیات با پرش‌های زمانی (جلو/عقب): بی‌خطا، موجودیِ صحیحِ ناقصِ منفی، شمارنده‌های یکنوا، بدون پرداختِ دوباره. */
global.ORB = {};
const path = require('path'), assert = require('assert'), R_ = path.join(__dirname, '..', '..', 'www', 'js');
['core/util', 'core/rng', 'core/bus', 'core/i18n', 'core/store', 'core/calendar'].forEach(f => require(path.join(R_, f + '.js')));
['game/phys', 'game/mission_cache', 'game/content', 'game/workshop', 'game/rules', 'game/album', 'game/daily', 'game/quests', 'game/achievements', 'game/shop', 'game/league', 'game/nbody', 'game/mbox', 'game/integrity']
  .forEach(f => require(path.join(R_, f + '.js')));
const LS = { d: {}, getItem(k) { return Object.prototype.hasOwnProperty.call(this.d, k) ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
Object.defineProperty(globalThis, 'localStorage', { value: LS, configurable: true, writable: true });
const U = ORB.util, st = ORB.store, RL = ORB.rules, WK = ORB.workshop, AL = ORB.album, DY = ORB.daily, QS = ORB.quests, AC = ORB.achievements, SH = ORB.shop, LG = ORB.league, N = ORB.nbody, M = ORB.mbox, C = ORB.content;
const S = () => st.state;
const at = ms => ORB.cal.setFake(ms);
const T0 = new Date(2026, 11, 12, 9, 0, 0).getTime();
const fresh = () => { st.reset(); at(T0); };
const T = (name, fn) => { const t0 = Date.now(); try { fn(); console.log('  ✓ ' + name + '  (' + (Date.now() - t0) + ' ms)'); } catch (e) { console.log('  ✗ ' + name); throw e; } };
const lcg = seed => { let s = (Math.imul(seed + 1, 2654435761)) >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, key) => { o[key] = x[key]; return o; }, {}) : x));
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const pollutionFree = () => {
  assert.strictEqual(({}).polluted, undefined, 'Object.prototype آلوده شد'); assert.strictEqual(([]).polluted, undefined, 'Array.prototype آلوده شد');
  assert.strictEqual(Object.keys(Object.prototype).length, 0, 'کلیدِ تازه روی Object.prototype');
};
/** مسیرهای اختلاف بین دو مقدارِ JSON (برای پیام‌های روشنِ خطا) */
function diff(a, b, p, out) {
  out = out || []; p = p || '';
  if (out.length > 12) return out;
  if (isObj(a) && isObj(b)) { new Set(Object.keys(a).concat(Object.keys(b))).forEach(k => diff(a[k], b[k], p + '.' + k, out)); }
  else if (Array.isArray(a) && Array.isArray(b)) { for (let i = 0; i < Math.max(a.length, b.length); i++) diff(a[i], b[i], p + '[' + i + ']', out); }
  else if (JSON.stringify(a) !== JSON.stringify(b)) out.push(p + ': ' + JSON.stringify(a) + ' → ' + JSON.stringify(b));
  return out;
}
function scanFinite(v, p, out) {
  if (typeof v === 'number') { if (!isFinite(v)) out.push(p + ' = ' + v); }
  else if (Array.isArray(v)) v.forEach((x, i) => scanFinite(x, p + '[' + i + ']', out));
  else if (isObj(v)) for (const k in v) { if (k === '__proto__' || k === 'constructor' || k === 'prototype') out.push(p + '.' + k + ' (کلیدِ خطرناک)'); scanFinite(v[k], p + '.' + k, out); }
  return out;
}

/* آنچه رابط هنگامِ بوت/خانه و صفحه‌ها می‌خواند — روی هر وضعیتِ بارگذاری‌شده باید بی‌خطا باشد */
function battery() {
  at(T0);
  RL.rankNow(); RL.totalStars(); RL.totalCleared(); [1, 2, 3, 4, 5].forEach(w => { RL.worldUnlocked(w); RL.worldStars(w); RL.worldCleared(w); });
  RL.nextMission(); RL.missionUnlocked(1, 2); RL.starsOf(1, 1); RL.shotsFor(RL.campMission(1, 1));
  DY.process(); DY.canClaim(); DY.claimedToday(); DY.obsPending(); DY.obsRate(); DY.obsHours(); DY.cycleIndex(); DY.loyalty(0); DY.takeNotice(); DY.rewardFor(DY.cycleIndex());
  QS.refresh(); QS.list('d'); QS.list('w'); QS.claimable(); QS.tier(); QS.summary();
  AC.check(true); AC.claimable(); AC.total(); AC.unlocked();
  SH.offers(); SH.isPro(); SH.refresh();
  LG.board(ORB.cal.day()); LG.claimable(); LG.lastWeek(); LG.lastResult(); LG.myScore(ORB.cal.day());
  AL.unique(); AL.total(); AL.freshCount(); AL.claimable(); AL.scrap(); AL.setsDone();
  WK.owned(); WK.NODES.forEach(n => { WK.level(n.id); WK.perk(n.id); WK.nextCost(n.id); });
  ORB.cal.event(); ORB.cal.day(); ORB.cal.week();
}
/* خواننده‌های عمیق‌تر: متنِ وظایف/دستاوردها، کارت‌ها، فروشگاه، ساندباکس، جعبه‌ی موزیکال */
function consumers() {
  battery();
  const s = S();
  QS.list('d').concat(QS.list('w')).forEach(q => { QS.text(q, 'fa'); QS.text(q, 'en'); assert.ok(QS.progress(q) >= 0); QS.done(q); QS.ready(q); assert.ok(q.rew.s >= 0 && q.target >= 1); });
  AC.LIST.forEach(a => { AC.text(a, 0, 'fa'); AC.text(a, 2, 'en'); AC.value(a); AC.reached(a); AC.claimed(a); });
  AL.CARDS.forEach(c => { AL.count(c.id); AL.level(c.id); }); AL.SETS.forEach(x => { AL.setOwned(x.id); AL.setDone(x.id); AL.setClaimed(x.id); });
  s.album.fresh.forEach(id => assert.ok(AL.byId(id), 'کارتِ تازه‌ی ناشناخته: ' + id));
  ['skin', 'theme', 'trail', 'avatar'].forEach(k => { C.kinds[k].forEach(it => SH.state(k, it)); assert.ok(C.item(k, SH.equipped(k)), 'پوشیده‌ی ناشناخته: ' + k); s.owned[k].forEach(id => assert.ok(C.item(k, id), 'دارایی‌ی ناشناخته: ' + id)); });
  SH.offers().forEach(o => { SH.afford(o.price); if (o.type === 'cos') assert.ok(C.item(o.kind, o.item)); if (o.type === 'pack') assert.ok(AL.PACKS[o.pack]); });
  WK.NODES.forEach(n => { WK.describe(n.id, 'fa'); WK.describe(n.id, 'en'); assert.ok(isFinite(WK.perk(n.id)), 'perk نامتناهی: ' + n.id); });
  const m0 = RL.campMission(1, 1); assert.ok(isFinite(RL.shotsFor(m0)) && isFinite(RL.prevLen(m0)) && isFinite(RL.clockSpeed()) && isFinite(RL.fineStep()) && isFinite(RL.magnet()));
  for (let w = 1; w <= 5; w++) for (let i = 1; i <= 16; i++) RL.rec(w, i);
  /* ساندباکس */
  const sim = N.create({ cap: 12, seed: 5 });
  s.sb.slots.forEach(sl => { if (sl && Array.isArray(sl.b)) sim.restoreSnapshot(sl.b); });
  if (isObj(s.sb.last) && Array.isArray(s.sb.last.b)) { sim.restoreSnapshot(s.sb.last.b); const c = s.sb.last.cam; if (c) assert.ok(c.length === 3 && c.every(isFinite)); } else if (typeof s.sb.last === 'string') N.preset(s.sb.last);
  for (let i = 0; i < 20; i++) sim.step(N.DT);
  sim.bodies.forEach(b => assert.ok(isFinite(b.x) && isFinite(b.y) && isFinite(b.m) && b.m > 0, 'جرمِ خراب در ساندباکس'));
  /* جعبه‌ی موزیکال */
  const B = s.box, box = M.create({ cap: WK.perk('box') || 4, bpm: B.bpm, scale: B.scale, mode: B.mode });
  if (Array.isArray(B.bodies)) box.load(B.bodies); else box.load(M.preset('lullaby').bodies);
  assert.ok(isFinite(box.bpm) && box.bpm > 0); box.advance(box.time + 3); M.scale(B.scale); box.save();
}
const checkState = tag => {
  const s = S(), w = s.wallet;
  assert.ok(w && typeof w === 'object' && !Array.isArray(w), tag + ': wallet باید شیء باشد');
  ['stardust', 'crystals'].forEach(k => assert.ok(Number.isInteger(w[k]) && w[k] >= 0, tag + ': wallet.' + k + ' = ' + w[k]));
  assert.ok(Number.isFinite(s.xp) && s.xp >= 0, tag + ': xp = ' + s.xp);
  assert.ok(s.inv && ['hint', 'extra', 'shield'].every(k => Number.isInteger(s.inv[k]) && s.inv[k] >= 0), tag + ': inv');
  const se = s.settings; assert.ok(se && typeof se === 'object', tag + ': settings');
  assert.ok(['auto', 'high', 'mid', 'low'].indexOf(se.quality) >= 0, tag + ': settings.quality = ' + JSON.stringify(se.quality));
  assert.ok(se.lang === 'fa' || se.lang === 'en', tag + ': settings.lang'); assert.ok(Number.isFinite(se.textScale) && se.textScale >= .85 && se.textScale <= 1.4, tag + ': textScale');
  assert.ok(Number.isFinite(se.sfx) && se.sfx >= 0 && se.sfx <= 1 && Number.isFinite(se.music) && se.music >= 0 && se.music <= 1, tag + ': volumes');
  const bad = scanFinite(s, 'state', []); assert.strictEqual(bad.length, 0, tag + ': ' + bad.slice(0, 5).join(' | '));
  assert.doesNotThrow(() => JSON.stringify(s), tag + ': قابل‌سریالایز');
  assert.strictEqual(st.vErrors.length, 0, tag + ': اعتبارسنج پرتاب کرد: ' + st.vErrors.join(' | '));
};

/* ذخیره‌ی پُرِ واقعی با همه‌ی بخش‌ها (قطعی) */
function populated() {
  fresh(); st.addStardust(60000, 't'); st.addCrystals(600, 't');
  for (let d = 0; d < 10; d++) {
    at(T0 + d * 86400e3); DY.process(); if (DY.canClaim()) DY.claim(); QS.refresh(); SH.offers();
    for (let k = 0; k < 4; k++) { const nx = RL.nextMission(); if (nx && !nx.locked) RL.complete(RL.campMission(nx.w, nx.i), { mode: 'camp', w: nx.w, i: nx.i, stars: 1 + (k % 3), dust: 2, launches: 1 + k }); }
    RL.complete(RL.dailyMission(ORB.cal.day()), { mode: 'daily', day: ORB.cal.day(), stars: 2, dust: 1, launches: 2, score: 1500 + d });
    AL.openPack('basic'); AC.check(true); LG.board(ORB.cal.day());
  }
  RL.complete(RL.endlessMission(3), { mode: 'endless', n: 3, launches: 1, dust: 1 }); RL.endlessEnd(12);
  WK.NODES.slice(0, 7).forEach(n => WK.buy(n.id));
  SH.offers().forEach(o => SH.buyOffer(o.id)); SH.buyCons('hint3'); SH.buyCons('shield1'); SH.reroll();
  ['skin', 'theme', 'trail', 'avatar'].forEach(k => { const it = C.kinds[k].filter(x => x.price && !x.pro && !SH.owned(k, x.id) && SH.reqOk(x))[0]; if (it) { const r = SH.buyCosmetic(k, it.id); if (r.ok) SH.equip(k, it.id); } });
  st.stat('clears', 20); st.stat('launches', 40); st.stat('dust', 60); QS.list('d').forEach((q, i) => QS.claim('d', i)); QS.reroll(2);
  AL.SETS.forEach(x => AL.cardsOf(x.id).forEach(c => { if (x.id === 's1') AL.give(c, 'test'); })); AL.claimSet('s1'); AC.check(true); AC.claimAll();
  const sim = N.create({ cap: 12, seed: 1 }), pr = N.PRESETS[0]; sim.load(pr.build(), { preset: pr.id });
  S().sb.slots[0] = { b: sim.snapshot(), t: T0, n: sim.bodies.length, p: pr.id };
  S().sb.last = { b: sim.snapshot(), cam: [10.5, -4, 0.8], p: pr.id, t: 12.5 }; S().sb.exp = { e1: 1, e2: 1 }; S().sb.trails = false; S().sb.labels = true;
  const box = M.create({ cap: 8 }), pb = M.preset('lullaby'); box.load(pb.bodies); S().box = { scale: pb.scale, bpm: pb.bpm, mode: pb.mode, bodies: box.save() };
  S().flags.intro = true; S().flags.tutorial = true; S().flags.finale = true; S().flags.egg = { ta: 1, twinkle: 1 }; DY.obsStart(); RL.refillHints(); RL.repeatRate(true);
  S().camp.seen = { w1: 1, w2: 1 }; S().tips = { mbCoach: 1, sbTap: 1 }; S().profile.name = 'نیلوفر'; S().news = 3; S().settings.lang = 'en'; S().settings.sfx = 0.4;
  S().cal.ms = { m7: 1 };
  st.saveNow();
  return JSON.parse(JSON.stringify(S()));
}

/* ======================= ۱) رفت‌وبرگشتِ ذخیره‌ی سالم ======================= */
let POP = null;
T('round trip: a real, fully populated save loads back EXACTLY (validators never eat real data)', () => {
  POP = populated();
  assert.ok(Object.keys(POP.camp.m).length >= 30 && Object.keys(POP.album.c).length >= 10 && Object.keys(POP.ach).length >= 5, 'سناریوی ذخیره‌ی پر ضعیف است');
  LS.setItem('orbigami.save', JSON.stringify(POP)); LS.removeItem('orbigami.bak'); st.load();
  const d = diff(POP, JSON.parse(JSON.stringify(S()))); assert.strictEqual(d.length, 0, 'بعد از بارگذاری تغییر کرد:\n    ' + d.join('\n    '));
  consumers(); checkState('roundtrip');
  LS.setItem('orbigami.save', JSON.stringify(POP)); st.load();
  st.saveNow(); const again = JSON.parse(JSON.stringify(S())); st.load(); assert.strictEqual(canon(S()), canon(again), 'بارگذاری ایدمپوتنت نیست');
  const code = st.exportCode(), before = canon(S()); fresh(); assert.ok(st.importCode(code).ok); assert.strictEqual(canon(S()), before, 'export→import یکسان نیست');
});

/* ======================= ۲) ذخیره‌ی خصمانه ======================= */
const INF = '@@INF@@', VALS = [null, [], {}, 'x', '', true, false, -1, 0, 1e18, INF, [1, 2, 3], { a: 1 }, [null], '١٢٣', { __proto__: { z: 1 } }, 'constructor', '__proto__', 'toString', 0.5, -1e18];
const installRaw = (obj) => { const txt = JSON.stringify(obj).split(JSON.stringify(INF)).join('1e999'); LS.setItem('orbigami.save', txt); LS.removeItem('orbigami.bak'); };
function mutateAndLoad(base, p, v, bad, tag) {
  const c = JSON.parse(JSON.stringify(base)); let o = c;
  for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
  const key = p[p.length - 1]; if (Array.isArray(o) && !(key in o)) return false;
  o[key] = v; installRaw(c);
  try { st.vErrors.length = 0; st.load(); checkState(tag + p.join('.')); consumers(); checkState('after ' + p.join('.')); }
  catch (e) { bad.push(p.join('.') + ' = ' + JSON.stringify(v) + '  →  ' + String(e && e.message ? e.message : e).split('\n')[0].slice(0, 130)); }
  return true;
}
T('hostile saves (defaults): every top- and second-level field → null/[]/{}/string/bool/negative/huge/Infinity: load() and all UI readers survive', () => {
  const base = JSON.parse(JSON.stringify(st.defaults())), paths = [];
  Object.keys(base).forEach(k => { paths.push([k]); const v = base[k]; if (isObj(v)) Object.keys(v).forEach(k2 => paths.push([k, k2])); });
  let n = 0; const bad = [];
  paths.forEach(p => VALS.forEach(v => { if (mutateAndLoad(base, p, v, bad, '')) n++; }));
  pollutionFree(); console.log('      (' + n + ' ذخیره‌ی خصمانه روی ' + paths.length + ' مسیر)');
  assert.strictEqual(bad.length, 0, bad.length + ' از ' + n + ' ذخیره‌ی خصمانه خطا داد:\n    ' + bad.slice(0, 14).join('\n    '));
});
T('hostile saves (populated, depth ≤ 4): every leaf and container of a REAL save is corrupted one at a time', () => {
  const base = POP, paths = [];
  (function walk(v, p) {
    if (p.length) paths.push(p);
    if (p.length >= 4) return;
    if (Array.isArray(v)) v.slice(0, 3).forEach((x, i) => walk(x, p.concat(i)));
    else if (isObj(v)) { let n = 0; for (const k in v) { if (++n > 14) break; walk(v[k], p.concat(k)); } }
  })(base, []);
  let n = 0; const bad = [];
  paths.forEach(p => VALS.forEach(v => { if (mutateAndLoad(base, p, v, bad, '')) n++; }));
  pollutionFree(); console.log('      (' + n + ' ذخیره‌ی خصمانه روی ' + paths.length + ' مسیر)');
  assert.strictEqual(bad.length, 0, bad.length + ' از ' + n + ' ذخیره‌ی خصمانه (' + paths.length + ' مسیر) خطا داد:\n    ' + bad.slice(0, 16).join('\n    '));
});
T('hostile KEYS: __proto__/constructor/prototype/toString/hasOwnProperty injected into every container of a real save', () => {
  const KEYS = ['__proto__', 'constructor', 'prototype', 'toString', 'hasOwnProperty', 'valueOf'];
  const containers = [];
  (function walk(v, p) { if (Array.isArray(v) ? false : isObj(v)) containers.push(p); if (p.length >= 4) return; if (Array.isArray(v)) v.slice(0, 2).forEach((x, i) => walk(x, p.concat(i))); else if (isObj(v)) { let n = 0; for (const k in v) { if (++n > 14) break; walk(v[k], p.concat(k)); } } })(POP, []);
  let n = 0; const bad = [];
  containers.forEach(p => KEYS.forEach(key => [1, { polluted: 1 }, [], 'x', { s: 3, n: 1, __proto__: { polluted: 2 } }].forEach(val => {
    const c = JSON.parse(JSON.stringify(POP)); let o = c; p.forEach(k => { o = o[k]; });
    Object.defineProperty(o, key, { value: val, enumerable: true, configurable: true, writable: true });
    LS.setItem('orbigami.save', JSON.stringify(c)); LS.removeItem('orbigami.bak'); n++;
    try { st.vErrors.length = 0; st.load(); checkState('keys'); consumers(); } catch (e) { bad.push(p.join('.') + '.' + key + ' = ' + JSON.stringify(val) + ' → ' + String(e.message).split('\n')[0].slice(0, 120)); }
  })));
  pollutionFree(); console.log('      (' + n + ' ذخیره با کلیدِ مخرب روی ' + containers.length + ' شیء)');
  assert.strictEqual(bad.length, 0, bad.length + ' خطا:\n    ' + bad.slice(0, 12).join('\n    '));
});
T('truncated / garbled save text → falls back to the backup or fresh state, never throws', () => {
  const good = JSON.stringify(POP), r = lcg(3);
  for (let i = 0; i < 300; i++) {
    const k = (r() * 4) | 0; let txt;
    if (k === 0) txt = good.slice(0, (r() * good.length) | 0);
    else if (k === 1) { const a = (r() * good.length) | 0; txt = good.slice(0, a) + good.slice(a + 1 + ((r() * 20) | 0)); }
    else if (k === 2) txt = String.fromCharCode(...Array.from({ length: 40 }, () => (r() * 65535) | 0));
    else txt = ['null', '[]', '0', '"x"', '{}', '{"wallet":null}', '{"wallet":5}', '{"wallet":{}}', 'true'][(r() * 9) | 0];
    LS.setItem('orbigami.save', txt); if (r() < .5) LS.setItem('orbigami.bak', good); else LS.removeItem('orbigami.bak');
    st.vErrors.length = 0; assert.doesNotThrow(() => st.load()); consumers(); checkState('garbled#' + i);
  }
});

/* ======================= ۳) کدِ ورودی ======================= */
T('import code: __proto__/constructor/prototype payloads never pollute; garbage, bit-flips, truncations and oversized codes are rejected without throwing', () => {
  fresh();
  const mk = txt => 'ORB1.' + U.b64enc(txt) + '.' + U.crc32(txt).toString(16);
  const evil = [
    '{"wallet":{"stardust":5},"__proto__":{"polluted":"yes"}}',
    '{"wallet":{"stardust":5,"__proto__":{"polluted":"yes"}}}',
    '{"wallet":{"stardust":5},"constructor":{"prototype":{"polluted":"yes"}}}',
    '{"wallet":{"stardust":5},"stats":{"__proto__":{"polluted":"yes"}},"settings":{"__proto__":{"polluted":"yes"}}}',
    '{"wallet":{"stardust":5},"album":{"__proto__":{"polluted":"yes"},"c":{"__proto__":{"polluted":"yes"},"constructor":3}},"cal":{"constructor":{"prototype":{"polluted":"yes"}}}}',
    '{"wallet":{"stardust":5},"camp":{"m":{"__proto__":{"s":3,"polluted":"yes"},"1-1":{"s":3,"__proto__":{"polluted":"yes"}}}},"quests":{"d":{"list":[{"id":"__proto__","rew":{"__proto__":{"polluted":"yes"}}}]}}}',
    '{"wallet":{"stardust":5},"flags":{"__proto__":{"polluted":"yes"},"egg":{"__proto__":{"polluted":"yes"}}},"tips":{"__proto__":1,"constructor":1}}'
  ];
  evil.forEach(t => { st.vErrors.length = 0; let r; assert.doesNotThrow(() => { r = st.importCode(mk(t)); }); assert.ok(r.ok, 'کدِ معتبر پذیرفته می‌شود'); pollutionFree(); consumers(); checkState('evil'); });
  const good = st.exportCode(), r = lcg(7), junk = [];
  for (let i = 0; i < 500; i++) {
    const k = (r() * 8) | 0; let s;
    if (k === 0) s = 'ORB1.' + Array.from({ length: (r() * 60) | 0 }, () => String.fromCharCode(33 + ((r() * 90) | 0))).join('');
    else if (k === 1) { const a = (r() * good.length) | 0; s = good.slice(0, a) + String.fromCharCode(33 + ((r() * 90) | 0)) + good.slice(a + 1); }
    else if (k === 2) s = good.slice(0, (r() * good.length) | 0);
    else if (k === 3) s = good + good;
    else if (k === 4) s = '\u0000\ud800' + good;
    else if (k === 5) s = 'ORB1.' + U.b64enc('{"wallet":' + ['1', 'null', '[]', '"x"', '{"stardust":"9e999"}'][(r() * 5) | 0] + '}') + '.' + ((r() * 1e9) | 0).toString(16);
    else if (k === 6) s = ['', null, undefined, 0, {}, [], 'ORB1.', 'ORB1..', '.'][(r() * 9) | 0];
    else s = 'ORB1.' + 'A'.repeat(1700000) + '.0';
    junk.push(s);
  }
  junk.forEach(s => { let res; assert.doesNotThrow(() => { res = st.importCode(s); }, 'importCode پرتاب کرد: ' + String(s).slice(0, 30)); assert.ok(res && typeof res.ok === 'boolean'); consumers(); checkState('junk'); });
  pollutionFree();
});
T('import code with valid checksum but hostile content is repaired, not trusted', () => {
  fresh();
  const mk = txt => 'ORB1.' + U.b64enc(txt) + '.' + U.crc32(txt).toString(16);
  const hostile = { wallet: { stardust: 1e300, crystals: -50 }, xp: 'Infinity', inv: { hint: -4, extra: 1e9, shield: 99 }, stats: { clears: -3, launches: 1e999 }, life: null, camp: { m: { '9-99': { s: 9 }, '1-1': { s: 99, n: -1 } } }, owned: { skin: ['nope', 3, 'p_classic'], avatar: [] }, equip: { skin: 'nope' }, profile: { name: 'x'.repeat(200) + '\n', avatar: 'ghost' }, skills: { prev: 99, zzz: 4, slow: -2 }, settings: { sfx: 9, textScale: 0.1, lang: 'zz' } };
  const r = st.importCode(mk(JSON.stringify(hostile))); assert.ok(r.ok);
  const s = S(); checkState('hostile-import'); consumers();
  assert.ok(s.wallet.stardust <= 1e9 && s.wallet.crystals === 0 && s.xp === 0 && s.inv.hint === 0 && s.inv.extra <= 999 && s.inv.shield <= 3, 'کیف پول/اقلام');
  assert.strictEqual(s.camp.m['9-99'], undefined); assert.strictEqual(s.camp.m['1-1'].s, 3); assert.strictEqual(s.camp.m['1-1'].n, 0);
  assert.deepStrictEqual(s.owned.skin, ['p_classic']); assert.strictEqual(s.equip.skin, 'p_classic'); assert.strictEqual(s.profile.avatar, 'a_plane');
  assert.ok(s.profile.name.length <= 16 && !/\n/.test(s.profile.name)); assert.strictEqual(s.skills.zzz, undefined); assert.strictEqual(s.skills.prev, WK.node('prev').max); assert.strictEqual(s.skills.slow, undefined);
  assert.ok(s.settings.sfx === 1 && s.settings.textScale === 0.85 && s.settings.lang === 'fa');
});

/* ======================= ۴) دنباله‌های تصادفی با پرشِ زمانی ======================= */
function runSequence(seed, steps) {
  const rnd = lcg(seed), pick = a => a[(rnd() * a.length) | 0]; fresh(); st.saveNow(); st.load(); let t = T0; const trail = [];
  const prev = () => ({ ls: S().life.stardust, lc: S().life.crystals, xp: S().xp, stats: Object.assign({}, S().stats) });
  const noDouble = (name, fn, isOk) => { const r1 = fn(); if (isOk(r1)) { const r2 = fn(); assert.ok(!isOk(r2), 'پرداختِ دوباره: ' + name); } return r1; };
  const ok = r => !!(r && r.ok);
  const ops = [
    ['fwd-days', () => { t += Math.floor(rnd() * 3 * 86400e3); at(t); }],
    ['fwd-hours', () => { t += Math.floor((1 + rnd() * 30) * 3600e3); at(t); }],
    ['fwd-minutes', () => { t += Math.floor(rnd() * 90 * 60e3); at(t); }],
    ['back', () => { at(t - Math.floor(rnd() * 6 * 86400e3)); }],
    ['fwd-week', () => { t += 7 * 86400e3 + Math.floor(rnd() * 86400e3); at(t); }],
    ['daily', () => { DY.process(); if (DY.canClaim()) noDouble('DY.claim', () => DY.claim(), ok); DY.takeNotice(); }],
    ['quests', () => { QS.refresh(); ['d', 'w'].forEach(k => QS.list(k).forEach((q, i) => { if (rnd() < .5) noDouble('QS.claim ' + k + i, () => QS.claim(k, i), ok); })); noDouble('QS.bonus d', () => QS.claimBonus('d'), ok); noDouble('QS.bonus w', () => QS.claimBonus('w'), ok); }],
    ['quest-reroll', () => { QS.refresh(); QS.reroll(Math.floor(rnd() * 3)); }],
    ['shop-buy', () => { const o = pick(SH.offers()); if (o) { SH.buyOffer(o.id); } }],
    ['shop-reroll', () => { SH.reroll(); }],
    ['shop-cons', () => { SH.buyCons(pick(['hint1', 'hint3', 'extra1', 'extra3', 'shield1', 'shield2', 'zz'])); }],
    ['pack', () => { AL.openPack(pick(['basic', 'rich', 'crystal', 'nope'])); }],
    ['craft', () => { AL.craft(pick(AL.CARDS).id); AL.craft('nope'); }],
    ['sets', () => { AL.SETS.forEach(s => noDouble('AL.claimSet ' + s.id, () => AL.claimSet(s.id), ok)); noDouble('AL.grand', () => AL.claimSet('grand'), ok); }],
    ['ach', () => { AC.check(true); noDouble('AC.claimAll', () => AC.claimAll(), r => !!(r && r.n > 0)); }],
    ['league', () => { noDouble('LG.claim', () => LG.claim(), ok); }],
    ['workshop', () => { WK.buy(pick(WK.NODES).id); }],
    ['obs', () => { DY.obsStart(); noDouble('DY.obsCollect', () => DY.obsCollect(), r => r > 0); }],
    ['grant', () => { st.addStardust(Math.floor(rnd() * 4000), 'fuzz'); st.addCrystals(Math.floor(rnd() * 30), 'fuzz'); }],
    ['bad-wallet-args', () => { const a = S().wallet.stardust, c = S().wallet.crystals; st.spendStardust(-5); st.spendCrystals(NaN); st.addStardust(NaN, 'x'); st.addCrystals(Infinity, 'x'); st.addStardust(-Infinity, 'x'); st.stat('clears', -7); st.stat('launches', NaN); st.statMax('endlessBest', Infinity); assert.strictEqual(S().wallet.stardust, a); assert.strictEqual(S().wallet.crystals, c); }],
    ['clear', () => {
      const nx = RL.nextMission(); if (!nx || nx.locked) return;
      RL.complete(RL.campMission(nx.w, nx.i), { mode: 'camp', w: nx.w, i: nx.i, stars: 1 + ((rnd() * 3) | 0), dust: 0, launches: 1 + ((rnd() * 4) | 0) });
    }],
    ['daily-challenge', () => { const d = ORB.cal.day(); RL.complete(RL.dailyMission(d), { mode: 'daily', day: d, stars: 1 + ((rnd() * 3) | 0), dust: 1, launches: 1 + ((rnd() * 3) | 0), score: Math.floor(rnd() * 3000) }); }],
    ['endless', () => { RL.complete(RL.endlessMission(Math.floor(rnd() * 150)), { mode: 'endless', n: Math.floor(rnd() * 40), launches: 1, dust: 1 }); RL.endlessEnd(Math.floor(rnd() * 90)); }],
    ['equip', () => { const k = pick(['skin', 'theme', 'trail', 'avatar']); const o = S().owned[k]; if (o && o.length) SH.equip(k, pick(o)); }],
    ['stats', () => { st.stat(pick(st.STAT_KEYS), Math.floor(rnd() * 30)); }],
    ['sandbox-save', () => { const sim = N.create({ cap: 12, seed: 3 }), pr = pick(N.PRESETS); sim.load(pr.build(), { preset: pr.id }); S().sb.slots[Math.floor(rnd() * 3)] = { b: sim.snapshot(), t: t, n: sim.bodies.length, p: pr.id }; S().sb.last = { b: sim.snapshot(), cam: [1.5, -2, 0.7], p: pr.id, t: 3 }; st.touch(); }],
    ['musicbox-save', () => { const bx = M.create({ cap: 8 }), pb = pick(M.PRESETS); bx.load(pb.bodies); S().box = { scale: pb.scale, bpm: pb.bpm, mode: pb.mode, bodies: bx.save() }; st.touch(); }],
    ['save-load', () => { const before = canon(S()); st.saveNow(); st.vErrors.length = 0; st.load(); const d = diff(JSON.parse(before), JSON.parse(canon(S()))); assert.strictEqual(d.length, 0, 'ذخیره→بارگذاری داده را تغییر داد:\n      ' + d.join('\n      ')); }]
  ];
  let p = prev();
  for (let i = 0; i < steps; i++) {
    const [name, fn] = pick(ops); trail.push(name);
    try {
      fn(); consumers_light();
      checkState('#' + i + ' ' + name);
      const s = S(); assert.ok(s.life.stardust >= p.ls && s.life.crystals >= p.lc, 'شمارنده‌ی عمر کم شد'); assert.ok(s.xp >= p.xp, 'xp کم شد');
      for (const k in p.stats) assert.ok((s.stats[k] || 0) >= p.stats[k], 'آمار کم شد: ' + k);
      p = prev();
    } catch (e) { e.message = 'seed ' + seed + ' step ' + i + ' (' + name + '): ' + e.message + '\n    trail: ' + trail.slice(-14).join(' › '); throw e; }
  }
}
function consumers_light() { RL.rankNow(); DY.canClaim(); QS.claimable(); SH.offers(); LG.claimable(); AL.claimable(); AC.claimable(); }

T('random operation sequences with time travel (60 seeds × 220 steps): no exceptions, integer non-negative wallets, monotone counters, no double claims, save→load is lossless at every step', () => {
  for (let seed = 1; seed <= 60; seed++) runSequence(seed, 220);
  pollutionFree();
});
T('the end state of a random run survives the full hostile reader battery', () => {
  runSequence(99, 400); st.saveNow(); st.load(); consumers(); checkState('end');
});

/* ======================= ۵) اقتصادِ گذشتِ زمان ======================= */
T('clock abuse: jumping back and forth across days never yields more than one daily claim per calendar day', () => {
  fresh(); let claims = 0; const days = [0, 1, 0, 2, 1, 3, 2, 2, 5, 4, 5, 6, 3, 7], seen = {};
  days.forEach(d => { at(T0 + d * 86400e3); DY.process(); if (DY.canClaim()) { const r = DY.claim(); if (r.ok) { claims++; const key = ORB.cal.day(); assert.ok(!seen[key], 'دو ادعا در یک روز تقویمی'); seen[key] = 1; } } });
  assert.ok(claims <= 8, 'ادعای روزانه در ۸ روزِ تقویمی بیش از ۸ بار: ' + claims);
});

console.log('fuzz tests OK');
