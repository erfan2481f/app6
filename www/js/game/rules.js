/* اوربیگامی — rules.js : قواعد پیشرفت (رتبه/XP، قفل دنیاها، جایزه‌ی مأموریت، چالش روزانه، بی‌پایان). منطق خالص و قابل تست در node. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('../core/util.js');
  const R = {};
  const S = () => ORB.store.state;
  const bus = () => ORB.bus;

  /* ---------- رتبه ---------- */
  R.XP_TH = [0, 60, 150, 280, 450, 680, 960, 1300, 1700, 2200, 2800, 3500, 4300, 5200, 6200, 7400, 8800, 10400, 12200, 14200];
  R.MAX_RANK = 20;
  R.TITLES = [['کاغذبازِ تازه‌کار', 'Paper Novice'], ['تاکننده‌ی نو', 'New Folder'], ['هواپیماساز', 'Plane Maker'], ['رصدگرِ حیاط', 'Backyard Watcher'], ['خلبانِ کاغذی', 'Paper Pilot'],
    ['مدارساز', 'Orbit Maker'], ['کاشفِ کمربند', 'Belt Explorer'], ['شکارچیِ دنباله‌دار', 'Comet Hunter'], ['ناوبرِ ستاره‌ها', 'Star Navigator'], ['استادیارِ رصدخانه', 'Observatory Fellow'],
    ['نقشه‌کشِ کیهان', 'Cosmos Cartographer'], ['رقصنده‌ی دوقلوها', 'Twin Dancer'], ['تیرکمانِ گرانش', 'Gravity Slinger'], ['همسفرِ تاریکی', 'Dark Companion'], ['مهندسِ کرم‌چاله', 'Wormhole Engineer'],
    ['استادِ تا', 'Master Folder'], ['معمارِ مدار', 'Orbit Architect'], ['دانای رصدخانه', 'Observatory Sage'], ['بزرگِ نورِ تاشده', 'Grand Folder of Light'], ['اسطوره‌ی کاغذی', 'Paper Legend']];
  R.title = r => R.TITLES[Math.min(Math.max(r, 1), 20) - 1];
  R.rank = xp => {
    let r = 1; for (let i = 0; i < R.XP_TH.length; i++) if (xp >= R.XP_TH[i]) r = i + 1;
    const lo = R.XP_TH[r - 1], hi = r < R.MAX_RANK ? R.XP_TH[r] : null;
    return { r, lo, hi, into: xp - lo, span: hi == null ? 0 : hi - lo, p: hi == null ? 1 : (xp - lo) / (hi - lo) };
  };
  R.rankNow = () => R.rank(S().xp);
  R.rankReward = r => ({ s: 20 + 15 * r, c: (r === 5 || r === 10 || r === 15 || r === 20) ? 3 : 1 });

  /** افزودن XP؛ لیست رتبه‌های تازه‌گرفته را برمی‌گرداند و جایزه‌شان را می‌دهد */
  R.addXp = (n, why) => {
    n = Math.round(n); if (!(n > 0)) return [];
    const s = S(), before = R.rank(s.xp).r; s.xp += n;
    const after = R.rank(s.xp).r, ups = [];
    for (let r = before + 1; r <= after; r++) {
      const rw = R.rankReward(r); ORB.store.addStardust(rw.s, 'rank'); ORB.store.addCrystals(rw.c, 'rank'); ORB.store.stat('rankups');
      ups.push({ rank: r, s: rw.s, c: rw.c });
    }
    ORB.store.touch(); bus().emit('xp', n, why, ups);
    if (ups.length) bus().emit('rankup', ups);
    return ups;
  };

  /* ---------- کمپین ---------- */
  R.WORLD_REQ = [0, 18, 45, 78, 114];
  R.PER_WORLD = 16;
  R.mkey = (w, i) => w + '-' + i;
  R.rec = (w, i) => S().camp.m[w + '-' + i] || null;
  R.starsOf = (w, i) => { const r = R.rec(w, i); return r ? r.s || 0 : 0; };
  R.cleared = (w, i) => R.starsOf(w, i) > 0;
  R.worldStars = w => { let n = 0; for (let i = 1; i <= R.PER_WORLD; i++) n += R.starsOf(w, i); return n; };
  R.worldCleared = w => { let n = 0; for (let i = 1; i <= R.PER_WORLD; i++) if (R.cleared(w, i)) n++; return n; };
  R.totalStars = () => { let n = 0; for (let w = 1; w <= 5; w++) n += R.worldStars(w); return n; };
  R.totalCleared = () => { let n = 0; for (let w = 1; w <= 5; w++) n += R.worldCleared(w); return n; };
  R.worldUnlocked = w => R.totalStars() >= R.WORLD_REQ[w - 1];
  R.missionUnlocked = (w, i) => R.worldUnlocked(w) && (i === 1 || R.cleared(w, i - 1));
  R.campMission = (w, i) => { const c = ORB.missionCache; return c && c.camp[w - 1] ? c.camp[w - 1][i - 1] : null; };
  /** نخستین مأموریتِ بازشده و حل‌نشده؛ null اگر همه تمام شده باشند */
  R.nextMission = () => {
    for (let w = 1; w <= 5; w++) for (let i = 1; i <= R.PER_WORLD; i++) if (!R.cleared(w, i)) return R.worldUnlocked(w) ? { w, i, locked: false } : { w, i, locked: true, need: R.WORLD_REQ[w - 1], have: R.totalStars() };
    return null;
  };
  /** مأموریتِ بعدی پس از (w,i) در همان یا دنیای بعد؛ فقط اگر باز باشد */
  R.followUp = (w, i) => {
    if (i < R.PER_WORLD) return R.missionUnlocked(w, i + 1) ? { w, i: i + 1 } : null;
    if (w < 5 && R.missionUnlocked(w + 1, 1)) return { w: w + 1, i: 1 };
    return null;
  };

  /* ---------- پارامترهای مأموریت با اثر ارتقاها ---------- */
  const WK = () => ORB.workshop;
  R.shotsFor = m => m.probe.shots + (WK() ? WK().perk('shots') : 0);
  R.prevLen = m => m.probe.prev + (WK() ? WK().perk('prev') : 0);
  R.clockSpeed = () => (WK() ? WK().perk('slow') : 1);
  R.fineStep = () => (WK() ? WK().perk('fine') : 1);
  R.nudgeCharges = () => (WK() ? WK().perk('nudge') : 0);
  R.magnet = () => (WK() ? WK().perk('magnet') : 1);

  /** سرنخ‌های رایگانِ روزانه (ارتقای «دفترچه‌ی استاد») */
  R.refillHints = () => {
    const s = S(), di = ORB.cal ? ORB.cal.day() : 0, lv = WK() ? WK().perk('hints') : 0;
    if (s.flags.hintDay !== di) { s.flags.hintDay = di; if (lv > 0 && s.inv.hint < lv) { s.inv.hint = lv; ORB.store.touch(); return true; } ORB.store.touch(); }
    return false;
  };

  /* ---------- جایزه‌ی مأموریت ---------- */
  const STAR_MULT = [1, 1.25, 1.5];
  R.baseReward = (w, i, stars) => Math.floor((16 + 6 * (w - 1) + 1 * (i - 1)) * STAR_MULT[Math.max(1, Math.min(3, stars)) - 1]);
  const evMult = () => (ORB.cal ? ORB.cal.event().mult : { stardust: 1, xp: 1, crystal: 1 });

  /** اعمال جایزه‌ها روی کیف پول. rew: {s,c,xp} */
  R.grant = (rew, why) => {
    const ups = [];
    if (rew.s) ORB.store.addStardust(rew.s, why);
    if (rew.c) ORB.store.addCrystals(rew.c, why);
    if (rew.xp) ups.push.apply(ups, R.addXp(rew.xp, why));
    return ups;
  };

  function recordStats(m, info) {
    const st = ORB.store;
    st.stat('clears'); st.stat('dust', info.dust || 0);
    if (info.stars === 3 && !info.hinted) st.stat('stars3');
    if (info.launches === 1 && !info.hinted) st.stat('perfects');
    const ng = (m.obj.gates || []).length; if (ng) st.stat('gates', ng);
    if (m.type === 'catch') st.stat('catches'); else if (m.type === 'orbit') st.stat('orbits'); else if (m.type === 'reach' || m.type === 'boss') st.stat('deliveries');
    if (info.portals) st.stat('wormholes', info.portals);
    if (m.bodies.some(b => b.kind === 'blackhole') && info.mode === 'camp') st.stat('crashBH', 0);
  }

  /** پایانِ موفقِ مأموریت در حالت‌های camp | daily | endless. info: {mode,w,i,stars,dust,launches,hinted,portals,time,n,score} */
  R.complete = (m, info) => {
    const s = S(), perk = WK() ? WK().perk : () => 0, ev = evMult(), evx = ORB.cal ? ORB.cal.event() : {};
    info = Object.assign({ mode: 'camp', dust: 0, launches: 1, hinted: false, portals: 0 }, info);
    const out = { mode: info.mode, stars: info.stars, prevStars: 0, newStars: 0, repeat: false, parts: [], rew: { s: 0, c: 0, xp: 0 }, rankups: [], card: null, unlockedWorld: 0, next: null, hinted: info.hinted };
    if (info.mode === 'camp') {
      const id = R.mkey(info.w, info.i), rec = s.camp.m[id] || { s: 0, n: 0, l: 0, d: 0 };
      out.prevStars = rec.s; out.newStars = Math.max(0, info.stars - rec.s); out.repeat = rec.s > 0 && out.newStars === 0;
      const before = R.totalStars();
      const boss = m.type === 'boss';
      let base = R.baseReward(info.w, info.i, info.stars), dustC = Math.round(info.dust * 3 * (1 + perk('goldust') / 100));
      if (boss) { base *= 2; }
      const rep = out.repeat ? R.repeatRate(true) : 1; out.lowRep = out.repeat && rep < .35;
      let sd = (base + dustC) * rep, bonus = out.newStars * 10 * (info.hinted ? 0 : 1);
      let mult = ev.stardust * (1 + perk('loot') / 100) * (evx.type && evx.type === m.type ? 2 : 1);
      sd = Math.round(sd * mult + bonus);
      let cr = 0;
      if (info.stars === 3 && rec.s < 3 && !info.hinted) { cr = boss ? 3 : 1; const g = perk('gem'); if (g >= 1) cr += 1; if (g >= 2 && boss) cr += 2; cr = Math.round(cr * ev.crystal); }
      let xp = (25 + 8 * info.stars + 3 * info.w) * (out.repeat ? 0.4 : 1) * ev.xp * (1 + perk('xp') / 100) * (info.hinted ? 0.5 : 1);
      if (boss) xp *= 1.5;
      out.rew = { s: sd, c: cr, xp: Math.round(xp) };
      out.parts = [{ k: 'base', v: Math.round(base * rep) }, { k: 'dust', v: Math.round(dustC * rep) }, { k: 'stars', v: bonus }, { k: 'mult', v: mult }];
      rec.s = Math.max(rec.s, info.stars); rec.n = (rec.n || 0) + 1; rec.l = rec.l ? Math.min(rec.l, info.launches) : info.launches; rec.d = Math.max(rec.d || 0, info.dust);
      s.camp.m[id] = rec;
      recordStats(m, info);
      out.rankups = R.grant(out.rew, 'mission');
      const after = R.totalStars();
      for (let w = 2; w <= 5; w++) if (before < R.WORLD_REQ[w - 1] && after >= R.WORLD_REQ[w - 1]) out.unlockedWorld = w;
      out.next = R.followUp(info.w, info.i);
      if (info.w === 5 && info.i === 16 && !s.flags.finale) { s.flags.finale = true; out.finale = true; }
    } else if (info.mode === 'daily') {
      const day = info.day, rec = s.chal.days[day] || { s: 0, sc: 0, n: 0 }, first = rec.n === 0;
      out.prevStars = rec.s; out.newStars = Math.max(0, info.stars - rec.s); out.repeat = !first;
      const sd = first ? Math.round((60 + 20 * info.stars) * ev.stardust * (1 + perk('loot') / 100) + info.dust * 2) : 0;
      const cr = info.stars === 3 && rec.s < 3 ? 1 : 0;           // 💎 فقط برای اولین ★★★ِ هر روز
      const xp = first ? Math.round(50 * ev.xp * (1 + perk('xp') / 100)) : 0;
      out.rew = { s: sd, c: cr, xp }; out.parts = [{ k: 'base', v: sd }];
      rec.s = Math.max(rec.s, info.stars); rec.n++; if (info.score > (rec.sc || 0)) rec.sc = info.score; s.chal.days[day] = rec; if (first) { s.chal.total++; ORB.store.stat('daily'); }
      recordStats(m, Object.assign({}, info, { mode: 'daily' }));
      out.rankups = R.grant(out.rew, 'daily'); out.score = rec.sc;
    } else {
      const n = info.n || 0, perfect = info.launches === 1;
      const nominal = Math.round((6 + .5 * Math.min(n, 30) + info.dust * 1.5) * (perfect ? 1.4 : 1) * ev.stardust * (1 + perk('loot') / 100));
      const capped = R.endlessCapLeft() <= 0, sd = R.endlessPay(nominal);
      out.rew = { s: sd, c: 0, xp: Math.round((capped ? 1 : 5) * ev.xp * (1 + perk('xp') / 100)) }; out.parts = [{ k: 'base', v: sd }]; out.capped = capped;
      recordStats(m, Object.assign({}, info, { mode: 'endless' }));
      out.rankups = R.grant(out.rew, 'endless');
    }
    if (ORB.album && ORB.album.onClear) out.card = ORB.album.onClear(out, info, m);
    ORB.store.touch(); bus().emit('mission:done', out, info);
    return out;
  };

  /** نرخِ جایزه‌ی تکرارِ بدونِ ستاره‌ی تازه: ۳۵٪ برای ۱۲ تکرارِ اولِ هر روز، بعدش ۸٪ (ضد گرایند) */
  R.REPEAT_FULL = 12;
  R.repeatRate = consume => {
    const f = S().flags, di = ORB.cal ? ORB.cal.day() : 0; if (!f.rep || f.rep.d !== di) f.rep = { d: di, n: 0 };
    const r = f.rep.n < R.REPEAT_FULL ? .35 : .08; if (consume) f.rep.n++; return r;
  };

  /* ---------- بی‌پایان ---------- */
  R.ENDLESS_MILESTONES = [[10, 1], [20, 1], [30, 2], [45, 2], [60, 3], [80, 3], [100, 5], [130, 5], [160, 8]];   // 💎 فقط یک‌بار برای هر پله
  R.ENDLESS_CAP = 150;                                  // سقفِ نرمِ ✨ی روزانه از بی‌پایان؛ بالاتر از آن فقط ۱۰٪
  const endlessLedger = () => { const e = S().endless, di = ORB.cal ? ORB.cal.day() : 0; if (e.day !== di) { e.day = di; e.earned = 0; } if (!e.ms) e.ms = {}; return e; };
  R.endlessCapLeft = () => Math.max(0, R.ENDLESS_CAP - endlessLedger().earned);
  /** مبلغِ اسمی را با سقفِ نرمِ روزانه به مبلغِ واقعی تبدیل و دفتر را به‌روز می‌کند */
  R.endlessPay = nominal => { const e = endlessLedger(), full = Math.min(nominal, Math.max(0, R.ENDLESS_CAP - e.earned)); e.earned += nominal; return Math.round(full + (nominal - full) * .1); };
  R.endlessIndex = n => (n < 120 ? n : 60 + ((n * 7) % 60));
  R.endlessMission = n => { const c = ORB.missionCache.endless, m = c[R.endlessIndex(n)]; return n >= 120 && (n & 1) ? R.mirror(m) : m; };
  R.endlessShots = (prev, launches) => U.clamp(prev + (launches >= 3 ? 1 : launches === 1 ? -1 : 0), 3, 6);
  R.endlessEnd = n => {
    const s = S(), led = endlessLedger(); let c = 0;
    R.ENDLESS_MILESTONES.forEach(mi => { if (n >= mi[0] && !led.ms[mi[0]]) { led.ms[mi[0]] = 1; c += mi[1]; } });
    const sd = R.endlessPay(n * 3); s.endless.runs++; const best = n > s.endless.best; if (best) s.endless.best = n;
    ORB.store.statMax('endlessBest', n); ORB.store.addStardust(sd, 'endless'); if (c) ORB.store.addCrystals(c, 'endless');
    return { n, s: sd, c, best };
  };

  /* ---------- چالش روزانه ---------- */
  R.DAILY_N = 90;
  R.dailyIndex = day => ((day % R.DAILY_N) + R.DAILY_N) % R.DAILY_N;
  R.dailyMission = day => { const c = ORB.missionCache.daily, k = R.dailyIndex(day), m = c[k]; return Math.floor(day / R.DAILY_N) % 2 ? R.mirror(m) : m; };
  R.dailyScore = (stars, launches, dust, shots, secs) => Math.max(0, Math.round(stars * 1000 + Math.max(0, shots - launches) * 150 + dust * 40 - Math.min(secs, 90) * 2));

  /* ---------- آینه‌کردنِ مأموریت (دو برابر کردن بانک) ---------- */
  const memoMirror = new WeakMap();
  R.mirror = m => {
    if (memoMirror.has(m)) return memoMirror.get(m);
    const W = ORB.phys.ARENA.w, c = JSON.parse(JSON.stringify(m)), PI = Math.PI;
    c.id = (m.id || 'm') + 'm';
    c.bodies.forEach(b => {
      b.x = W - b.x;
      if (b.rail) { b.rail.cx = W - b.rail.cx; b.rail.w = -b.rail.w; b.rail.ph = PI - b.rail.ph; }
      if (b.beam) { b.beam.ph = PI - b.beam.ph; b.beam.w = -b.beam.w; }
    });
    (c.obj.dust || []).forEach(d => { d.x = W - d.x; });
    (c.obj.gates || []).forEach(g => { g.x = W - g.x; g.nx = -g.nx; });
    c.sol.a = -PI - c.sol.a;
    ORB.phys.invalidate(c); memoMirror.set(m, c); return c;
  };

  ORB.rules = R;
  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
