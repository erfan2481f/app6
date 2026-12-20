/* اوربیگامی — شبیه‌سازی اقتصاد و پیشرفت (چند شخصیتِ بازیکن، تا ۹۰ روز).
   منطقِ واقعیِ بازی (rules/workshop/album/daily/quests/achievements/shop/league) اجرا می‌شود؛ فقط «رفتارِ بازیکن» مدل است.
   استفاده:  node tools/tests/sim_economy.js [--md]   → جدولِ خلاصه (با --md خروجیِ مارک‌داون برای docs/ECONOMY.md) */
global.ORB = {};
const path = require('path'), R_ = path.join(__dirname, '..', '..', 'www', 'js');
['core/util', 'core/rng', 'core/bus', 'core/i18n', 'core/store', 'core/calendar'].forEach(f => require(path.join(R_, f + '.js')));
['game/phys', 'game/mission_cache', 'game/content', 'game/workshop', 'game/rules', 'game/album', 'game/daily', 'game/quests', 'game/achievements', 'game/shop', 'game/league', 'game/nbody']
  .forEach(f => require(path.join(R_, f + '.js')));
const U = ORB.util, RL = ORB.rules, WK = ORB.workshop, AL = ORB.album, DY = ORB.daily, QS = ORB.quests, AC = ORB.achievements, SH = ORB.shop, LG = ORB.league, CT = ORB.content, P = ORB.phys || require(path.join(R_, 'game/phys.js'));
const st = ORB.store;

/* ---------- شخصیت‌های بازیکن ---------- */
/* skill: مهارت (۰..۱) · play: احتمالِ بازی در هر روز · ses: تعدادِ نشست · per: تلاش در هر نشست · chal: چالشِ روزانه · end: بی‌پایان · chase: بازتکرار برای ستاره
   spend: 'upgrader' (اول کارگاه) | 'collector' (بسته/ظاهر) | 'balanced' · sand: دقیقه ساندباکس در روز · notes: نتِ جعبه‌ی موزیکال در روز */
const PERSONAS = [
  { id: 'casual', fa: 'گاه‌به‌گاه', skill: .40, play: .65, ses: 1, per: 12, chal: .5, end: .15, chase: .25, spend: 'upgrader', sand: 4, notes: 15, obs: .8 },
  { id: 'regular', fa: 'منظم', skill: .55, play: .92, ses: 2, per: 15, chal: .85, end: .3, chase: .6, spend: 'balanced', sand: 8, notes: 35, obs: .9 },
  { id: 'core', fa: 'پرانگیزه', skill: .75, play: 1, ses: 3, per: 24, chal: 1, end: .6, chase: 1, spend: 'balanced', sand: 15, notes: 70, obs: 1 },
  { id: 'lapsed', fa: 'ازدست‌رفته', skill: .45, play: 'lapsed', ses: 1, per: 10, chal: .4, end: .1, chase: .2, spend: 'collector', sand: 3, notes: 10, obs: .5 }
];

const PRIORITY = ['shots', 'prev', 'loot', 'goldust', 'slow', 'magnet', 'fine', 'hints', 'nudge', 'xp', 'second', 'echo', 'ghost', 'gem', 'box', 'sbBodies', 'sbSpeed', 'sbRewind', 'sbTools', 'expx'];

function simulate(persona, days, seed) {
  st.reset(); ORB.bus.clear && ORB.bus.clear();
  const rng = ORB.rng.make('sim|' + persona.id + '|' + (seed || 1));
  const start = new Date(2026, 11, 12, 8, 0, 0).getTime();       // شنبه ۲۱ آذر ۱۴۰۵
  let fake = start; const realNow = Date.now; Date.now = () => fake; ORB.cal.setFake(fake);
  st.state.created = fake;
  const src = { s: {}, c: {} }; let spentS = 0, spentC = 0;
  ORB.bus.on('wallet', (cur, n, why) => { if (n > 0) { const o = cur === 'stardust' ? src.s : src.c; o[why] = (o[why] || 0) + n; } });
  const rows = [], notes = []; const firstDay = { w2: null, w3: null, w4: null, w5: null, camp: null, album: null, work: null, stars240: null, rank10: null, rank20: null };
  const S = st.state;

  /* ---- مدلِ تلاش ---- */
  const perkBonus = () => .035 * WK.level('prev') + .04 * WK.level('slow') + .03 * WK.level('fine') + .05 * WK.level('ghost') + .07 * WK.level('echo') + .05 * WK.level('nudge');
  function launchesFor(m, shots, skill, hinted) {
    if (hinted) return 1;
    const base = Math.max(.04, Math.min(.9, (skill - .1) * .62 * Math.pow(m.meta.frac / .03, .35))), bonus = perkBonus();
    for (let k = 1; k <= shots; k++) { const p = Math.min(.96, base * (1 + .55 * (k - 1)) + bonus); if (rng.chance(p)) return k; }
    return 0;
  }
  function attempt(m, info0) {
    const shots = RL.shotsFor(m); let hinted = false, total = 0, fails = 0, L = 0;
    for (let tries = 0; tries < 4; tries++) {
      if (tries === 3) {
        if (S.inv.hint <= 0 && bal() >= 60 && rng.chance(.75)) { const r = SH.buyCons('hint1'); if (r.ok) spentS += 60; }   // گیرکرده‌ها سرنخ می‌خرند
        if (S.inv.hint > 0) { S.inv.hint--; hinted = true; st.stat('hints'); } else return null;
      }
      L = launchesFor(m, shots, persona.skill, hinted); total += L || shots;
      if (L) break; fails++;
    }
    if (!L) return null;
    st.stat('launches', total); if (fails) st.stat('fails', fails);
    const nd = (m.obj.dust || []).length, c = .55 + .4 * persona.skill; let got = 0; for (let k = 0; k < nd; k++) if (rng.chance(Math.min(.98, c + WK.level('magnet') * .03))) got++;
    const stars = P.starsFor(m, true, got, L);
    const gates = (m.obj.gates || []).length;
    return Object.assign({ stars, dust: got, launches: L, hinted, portals: gates ? Math.min(gates, 1) : 0, starLaunches: L }, info0);
  }
  const endlessOpen = () => RL.cleared(1, 8);
  function playCamp() {
    const nx = RL.nextMission();
    if (nx && !nx.locked) {
      const m = RL.campMission(nx.w, nx.i), info = attempt(m, { mode: 'camp', w: nx.w, i: nx.i }); if (!info) return true;
      RL.complete(m, info); return true;
    }
    return false;
  }
  function replayForStars() {
    /* کم‌ستاره‌ترین مأموریت در دنیاهای باز؛ اولویت با دنیای موردنیازِ قفل بعدی */
    let best = null;
    for (let w = 1; w <= 5; w++) { if (!RL.worldUnlocked(w)) continue; for (let i = 1; i <= 16; i++) { const s = RL.starsOf(w, i); if (s > 0 && s < 3) { const sc = (3 - s) * 10 - w; if (!best || sc > best.sc) best = { w, i, sc }; } } }
    if (!best) return false;
    const m = RL.campMission(best.w, best.i), info = attempt(m, { mode: 'camp', w: best.w, i: best.i }); if (!info) return true;
    RL.complete(m, info); return true;
  }
  function playEndless(units) {
    if (!endlessOpen()) return 0;
    let n = 0, shots = 4; const maxN = Math.min(units == null ? 99 : units, Math.round(8 + persona.skill * 30 + rng.next() * 8));
    while (n < maxN) { const m = RL.endlessMission(n), info = attempt(m, { mode: 'endless', n }); if (!info) break; info.mode = 'endless'; RL.complete(m, info); n++; shots = RL.endlessShots(shots, info.launches); }
    if (n > 0) RL.endlessEnd(n);
    return n;
  }
  function playChallenge(day) {
    const m = RL.dailyMission(day); if ((S.chal.days[day] || { n: 0 }).n > 0) return;
    const info = attempt(m, { mode: 'daily', day, n: 0 }); if (!info) return;
    info.score = RL.dailyScore(info.stars, info.launches, info.dust, RL.shotsFor(m), 20 + rng.next() * 50); RL.complete(m, info);
  }
  /* ---- مصرف ---- */
  const bal = () => S.wallet.stardust;
  function spendS(c) { const ok = st.spendStardust(c); if (ok) spentS += c; return ok; }
  function spendC(c) { const ok = st.spendCrystals(c); if (ok) spentC += c; return ok; }
  function buyWorkshop(reserve) {
    let bought = 0;
    for (let guard = 0; guard < 12; guard++) {
      const cand = WK.NODES.map(n => ({ n, c: WK.nextCost(n.id), pr: PRIORITY.indexOf(n.id) })).filter(x => x.c != null && bal() - x.c >= reserve).sort((a, b) => a.pr - b.pr || a.c - b.c);
      if (!cand.length) break;
      const x = cand[0]; if (WK.buy(x.n.id).ok) { spentS += x.c; bought++; } else break;
    }
    return bought;
  }
  function buyPacks(reserve, max) {
    let n = 0;
    while (n < max && AL.unique() < AL.total() && bal() - AL.PACKS.basic.cost.s >= reserve) { const r = AL.openPack('basic', { rng: rng }); if (!r.ok) break; spentS += AL.PACKS.basic.cost.s; n++; }
    return n;
  }
  function cosmeticsOrder() {
    const out = [];
    ['skin', 'theme', 'trail', 'avatar'].forEach(kind => CT.kinds[kind].forEach(it => { if (it.price && !it.pro && !SH.owned(kind, it.id)) out.push({ kind, it, pr: it.price }); }));
    return out;
  }
  function buyCosmetics(reserve) {
    let n = 0;
    for (let g = 0; g < 6; g++) {
      const cand = cosmeticsOrder().filter(x => SH.reqOk(x.it) && x.pr.s && bal() - x.pr.s >= reserve).sort((a, b) => a.pr.s - b.pr.s);
      if (!cand.length) break; const x = cand[0]; const r = SH.buyCosmetic(x.kind, x.it.id); if (!r.ok) break; spentS += x.pr.s; n++;
    }
    return n;
  }
  function buyCrystals() {
    if (S.inv.shield < 1 && S.wallet.crystals >= 2) { const r = SH.buyCons('shield2'); if (r.ok) spentC += 2; }
    const pr = [['skin', 'p_ice', 12], ['trail', 'tr_rainbow', 8], ['skin', 'p_aurora', 40], ['avatar', 'a_crown', 15]];
    for (const [k, id, c] of pr) if (!SH.owned(k, id) && S.wallet.crystals >= c + 2 && SH.reqOk(CT.item(k, id))) { const r = SH.buyCosmetic(k, id); if (r.ok) spentC += c; }
    while (S.wallet.crystals >= 11 && AL.unique() < AL.total()) { const r = AL.openPack('crystal', { rng: rng }); if (!r.ok) break; spentC += 9; }
  }
  function claimEverything() {
    if (DY.canClaim()) DY.claim();
    for (const k of ['d', 'w']) { QS.list(k).forEach((q, i) => { if (QS.ready(q)) QS.claim(k, i); }); if (QS.bonusReady(k)) QS.claimBonus(k); }
    AC.claimAll();
    if (LG.claimable()) LG.claim();
    AL.SETS.forEach(s => { if (AL.setDone(s.id) && !AL.setClaimed(s.id)) AL.claimSet(s.id); }); if (AL.unique() === AL.total() && !S.album.sets.grand) AL.claimSet('grand');
    /* ساختِ کارت با برشِ کاغذ: ارزان‌ترین کارتِ گمشده */
    for (let g = 0; g < 4; g++) { const miss = AL.CARDS.filter(c => !AL.has(c.id)).sort((a, b) => AL.CRAFT[a.rar] - AL.CRAFT[b.rar])[0]; if (miss && AL.scrap() >= AL.CRAFT[miss.rar]) AL.craft(miss.id); else break; }
  }
  function lab(day) {
    /* آزمایش‌های ساندباکس: هر ۲ روز یکی، پس از رتبه‌ی ۲ */
    if (persona.sand >= 4 && day % 2 === 0 && RL.rankNow().r >= 2) {
      const left = ORB.nbody.EXPERIMENTS.filter(e => !S.sb.exp[e.id]); if (left.length && rng.chance(persona.sand >= 8 ? .9 : .5)) { const e = left[0]; S.sb.exp[e.id] = 1; const s = Math.round(e.rew.s * (WK.perk('expx') || 1)); st.addStardust(s, 'exp'); if (e.rew.c) st.addCrystals(e.rew.c, 'exp'); st.stat('exps'); RL.addXp(20, 'exp'); }
    }
    if (RL.totalCleared() >= 3) { st.stat('sandSec', persona.sand * 60); st.stat('notes', persona.notes); if (persona.sand >= 8) st.stat('merges', 2); if (WK.level('nudge') > 0) st.stat('nudges', 3); }
  }

  /* ---- حلقه‌ی روزها ---- */
  let lastPlayDay = -9, hoardDays = 0, starveDays = 0, maxHoard = 0;
  for (let d = 0; d < days; d++) {
    const dayStart = new Date(2026, 11, 12 + d, 8, 0, 0).getTime();
    fake = dayStart; ORB.cal.setFake(fake);
    let plays = persona.play === 'lapsed' ? (d < 4 || (d % 6 === 0 && rng.chance(.6))) : rng.chance(persona.play);
    if (d === 0) plays = true;
    DY.process(); QS.refresh(); SH.refresh(); RL.refillHints();
    if (plays) {
      for (let s = 0; s < persona.ses; s++) {
        fake = dayStart + s * 5.5 * 3600000; ORB.cal.setFake(fake);
        if (s === 0) { claimEverything(); if (rng.chance(persona.obs)) { DY.obsStart(); DY.obsCollect(); } }
        let budget = persona.per + (rng.chance(.3) ? 3 : 0);          // «واحدِ زمان» = یک تلاشِ مأموریت (~۴۰ ثانیه)
        if (s === 0 && RL.totalCleared() >= 4 && rng.chance(persona.chal)) { playChallenge(ORB.cal.day()); budget -= 2; }
        while (budget > 0) {
          if (playCamp()) { budget -= 1; continue; }
          if (rng.chance(persona.chase) && replayForStars()) { budget -= 1; continue; }
          if (budget >= 6 && rng.chance(persona.end + .25)) { const used = playEndless(budget); if (used > 0) { budget -= used; continue; } }
          break;
        }
        claimEverything();
        /* خرید */
        const res = persona.spend === 'collector' ? 0 : persona.spend === 'upgrader' ? 0 : 60;
        if (persona.spend === 'collector') { buyPacks(80, 3); buyCosmetics(60); buyWorkshop(160); }
        else if (persona.spend === 'upgrader') { buyWorkshop(res); buyPacks(260, 1); buyCosmetics(500); }
        else { buyWorkshop(res + 40); buyPacks(260, 2); buyCosmetics(400); }
        buyCrystals();
      }
      lab(d);
      lastPlayDay = d; claimEverything();
    } else if (d - lastPlayDay >= 2 && rng.chance(.0)) { /* غایب */ }
    /* ردگیریِ رکوردها */
    AC.check(true);
    const stars = RL.totalStars(), rank = RL.rankNow().r;
    for (let w = 2; w <= 5; w++) if (firstDay['w' + w] == null && RL.worldUnlocked(w)) firstDay['w' + w] = d + 1;
    if (firstDay.camp == null && RL.totalCleared() === 80) firstDay.camp = d + 1;
    if (firstDay.stars240 == null && stars === 240) firstDay.stars240 = d + 1;
    if (firstDay.album == null && AL.unique() === AL.total()) firstDay.album = d + 1;
    if (firstDay.work == null && WK.owned() === WK.totalLevels()) firstDay.work = d + 1;
    if (firstDay.rank10 == null && rank >= 10) firstDay.rank10 = d + 1;
    if (firstDay.rank20 == null && rank >= 20) firstDay.rank20 = d + 1;
    /* سلامتِ اقتصاد: انباشتِ بی‌مصرف / گرسنگی */
    const left = WK.NODES.filter(n => WK.nextCost(n.id) != null).length + cosmeticsOrder().filter(x => x.pr.s).length;
    if (plays) { if (bal() > 2500 && left > 0) hoardDays++; else hoardDays = 0; maxHoard = Math.max(maxHoard, hoardDays); }
    rows.push({
      day: d + 1, stars, rank, cleared: RL.totalCleared(), s: bal(), c: S.wallet.crystals, earnedS: S.life.stardust, earnedC: S.life.crystals, spentS, spentC,
      srcS: Object.assign({}, src.s), srcC: Object.assign({}, src.c), work: WK.owned(), cards: AL.unique(), cos: S.owned.skin.length + S.owned.theme.length + S.owned.trail.length + S.owned.avatar.length, streak: S.cal.streak, ach: AC.unlocked(), claimed: AC.LIST.reduce((a, x) => a + AC.claimed(x), 0), plays
    });
  }
  Date.now = realNow;
  return { persona, rows, src, firstDay, maxHoard, final: rows[rows.length - 1] };
}

module.exports = { simulate, PERSONAS };

/* ---------- اجرای مستقیم ---------- */
if (require.main === module) {
  const md = process.argv.indexOf('--md') >= 0, DAYS = 90, CHECK = [1, 2, 3, 5, 7, 10, 14, 21, 30, 45, 60, 90];
  const out = [];
  PERSONAS.forEach(p => {
    const r = simulate(p, DAYS, 1);
    out.push('\n### ' + p.fa + ' (' + p.id + ')  مهارت ' + p.skill + ' · روزِ بازی ' + (p.play === 'lapsed' ? 'ازدست‌رفته' : Math.round(p.play * 100) + '٪') + ' · ' + p.ses + ' نشست × ' + p.per + ' تلاش');
    out.push('| روز | ستاره | مأموریت | رتبه | ✨ موجودی | 💎 موجودی | ✨ درآمدِ تجمعی | 💎 درآمدِ تجمعی | کارگاه/۴۴ | کارت/۴۸ | ظاهرها | استریک |');
    out.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
    CHECK.forEach(d => { const x = r.rows[d - 1]; if (x) out.push('| ' + [x.day, x.stars, x.cleared, x.rank, x.s, x.c, x.earnedS, x.earnedC, x.work, x.cards, x.cos, x.streak].join(' | ') + ' |'); });
    const f = r.firstDay; out.push('\nنقاطِ عطف (روز): دنیای ۲=' + f.w2 + ' · ۳=' + f.w3 + ' · ۴=' + f.w4 + ' · ۵=' + f.w5 + ' · پایانِ کمپین=' + f.camp + ' · ۲۴۰★=' + f.stars240 + ' · رتبه ۱۰=' + f.rank10 + ' · رتبه ۲۰=' + f.rank20 + ' · آلبوم کامل=' + f.album + ' · کارگاه کامل=' + f.work + ' · بیشینه‌ی روزهای انباشت=' + r.maxHoard);
    const tot = o => Object.keys(o).reduce((a, k) => a + o[k], 0), pct = (o, t) => Object.keys(o).sort((a, b) => o[b] - o[a]).map(k => k + ' ' + Math.round(o[k] / t * 100) + '٪').join(' · ');
    const ts = tot(r.src.s), tc = tot(r.src.c);
    out.push('منبعِ ✨ (۹۰ روز): ' + ts + ' — ' + pct(r.src.s, ts)); out.push('منبعِ 💎 (۹۰ روز): ' + tc + ' — ' + pct(r.src.c, tc));
  });
  console.log(out.join('\n'));
  process.exit(0);
}
