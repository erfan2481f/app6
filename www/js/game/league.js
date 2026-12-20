/* اوربیگامی — league.js : لیگِ آفلاین با ۲۴ رقیبِ «کاغذی» (شبیه‌سازی قطعی بر پایه‌ی روز)، جدولِ روزانه و هفتگی، جایزه‌ی هفته. منطق خالص. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('../core/util.js');
  const L = {};
  const S = () => ORB.store.state;

  const NAMES = [['نیلوفر', 'Niloofar'], ['آرمین', 'Armin'], ['سپیده', 'Sepideh'], ['کیارش', 'Kiarash'], ['مهسا', 'Mahsa'], ['بهزاد', 'Behzad'], ['ترانه', 'Taraneh'], ['پارسا', 'Parsa'],
    ['هلیا', 'Helia'], ['امیرعلی', 'Amirali'], ['سارا', 'Sara'], ['آرش', 'Arash'], ['نگین', 'Negin'], ['رها', 'Raha'], ['کسری', 'Kasra'], ['مینا', 'Mina'],
    ['سینا', 'Sina'], ['یلدا', 'Yalda'], ['پویا', 'Pouya'], ['نازنین', 'Nazanin'], ['رادمان', 'Radman'], ['شیما', 'Shima'], ['فرهاد', 'Farhad'], ['آیدا', 'Aida']];
  const TAGS = ['', '', '_۷', '۹۹', '_پرواز', '', '_گرانش', '', '۳', '_کاغذی', '', '_مدار'];
  const TAGS_EN = ['', '', '_7', '99', '_fly', '', '_gravity', '', '3', '_paper', '', '_orbit'];
  const AVS = ['✈️', '☀️', '🌙', '⭐', '☄️', '🪐', '🚀', '👨‍🚀', '🔭', '👽', '🦊', '🦉', '🐋', '🌍'];

  /** فهرستِ ثابتِ رقبا */
  L.rivals = (() => {
    const r = ORB.rng.make('orb-rivals-v1'), out = [];
    for (let i = 0; i < NAMES.length; i++) {
      const tg = r.int(0, TAGS.length - 1);
      out.push({ id: 'r' + i, fa: NAMES[i][0] + TAGS[tg], en: NAMES[i][1] + TAGS_EN[tg], av: r.pick(AVS), skill: .3 + .67 * Math.pow(r.next(), .8), act: .55 + .43 * r.next() });
    }
    return out;
  })();
  L.N = L.rivals.length;
  L.weekStart = w => 7 * w - 5;                   // روزِ اولِ هفته (شنبه)
  L.days = w => { const a = L.weekStart(w), o = []; for (let i = 0; i < 7; i++) o.push(a + i); return o; };

  /** امتیازِ رقیب در مأموریتِ روز (یا null اگر امروز بازی نکرده) */
  L.rivalScore = (rv, day) => {
    const m = ORB.rules.dailyMission(day), shots = (m.probe && m.probe.shots) || 3, dust = (m.obj.dust || []).length;
    const r = ORB.rng.make(rv.id + '|' + day);
    if (!r.chance(rv.act)) return null;
    const luck = r.next(), sk = U.clamp(rv.skill + (luck - .5) * .3, .05, 1);
    const stars = r.chance(Math.pow(sk, 1.6)) ? 3 : r.chance(.7 + .25 * sk) ? 2 : 1;
    let launches = 1; while (launches < shots && r.chance(.62 - .45 * sk)) launches++;
    if (stars === 3) launches = Math.min(launches, 2);
    const got = stars >= 2 || r.chance(.5) ? dust : Math.floor(dust * r.next());
    const secs = Math.round(14 + (1 - sk) * 40 + r.next() * 25);
    return ORB.rules.dailyScore(stars, launches, got, shots, secs);
  };
  L.myScore = day => { const rec = S().chal.days[day]; return rec && rec.n > 0 ? rec.sc || 0 : null; };

  /** جدولِ روزانه: همه‌ی کسانی که امتیاز دارند، مرتب شده؛ {rank,...} */
  L.board = day => {
    const rows = [];
    L.rivals.forEach(rv => { const sc = L.rivalScore(rv, day); if (sc != null) rows.push({ id: rv.id, fa: rv.fa, en: rv.en, av: rv.av, score: sc }); });
    const my = L.myScore(day); if (my != null) rows.push({ id: 'me', me: true, score: my });
    rows.sort((a, b) => b.score - a.score || (a.me ? -1 : 1)); rows.forEach((r, i) => { r.rank = i + 1; });
    return rows;
  };
  /** جدولِ هفتگی: مجموعِ امتیازِ روزهای هفته تا «امروز» */
  L.weekBoard = (w, today) => {
    const ds = L.days(w).filter(d => d <= (today == null ? ORB.cal.day() : today)), rows = [];
    L.rivals.forEach(rv => { let sum = 0, n = 0; ds.forEach(d => { const s = L.rivalScore(rv, d); if (s != null) { sum += s; n++; } }); if (n) rows.push({ id: rv.id, fa: rv.fa, en: rv.en, av: rv.av, score: sum, n }); });
    let me = 0, mn = 0; ds.forEach(d => { const s = L.myScore(d); if (s != null) { me += s; mn++; } });
    if (mn) rows.push({ id: 'me', me: true, score: me, n: mn });
    rows.sort((a, b) => b.score - a.score || (a.me ? -1 : 1)); rows.forEach((r, i) => { r.rank = i + 1; });
    return rows;
  };
  L.myRow = rows => rows.filter(r => r.me)[0] || null;

  /* ---------- جایزه‌ی هفته‌ی گذشته ---------- */
  L.REWARDS = [{ max: 1, s: 400, c: 5 }, { max: 3, s: 280, c: 3 }, { max: 10, s: 180, c: 1 }, { max: 99, s: 90, c: 0 }];
  L.rewardFor = rank => L.REWARDS.filter(r => rank <= r.max)[0];
  L.lastWeek = () => ORB.cal.week() - 1;
  L.lastResult = () => {
    const w = L.lastWeek(), rows = L.weekBoard(w, L.weekStart(w) + 6), me = L.myRow(rows);
    return me ? { week: w, rank: me.rank, pts: me.score, rew: L.rewardFor(me.rank), total: rows.length } : null;
  };
  L.claimable = () => { const w = L.lastWeek(); if (S().league.claimed >= w) return 0; return L.lastResult() ? 1 : 0; };
  L.claim = () => {
    const w = L.lastWeek(), lg = S().league; if (lg.claimed >= w) return { ok: false };
    const res = L.lastResult(); lg.claimed = w; if (!res) { ORB.store.touch(); return { ok: false }; }
    ORB.store.addStardust(res.rew.s, 'league'); if (res.rew.c) ORB.store.addCrystals(res.rew.c, 'league');
    lg.hist.push({ w, rank: res.rank, pts: res.pts }); if (lg.hist.length > 12) lg.hist.shift(); ORB.store.touch();
    if (ORB.bus) ORB.bus.emit('league:claim', res); return { ok: true, res };
  };

  ORB.league = L;
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
