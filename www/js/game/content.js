/* اوربیگامی — content.js : داده‌های ظاهری و روایی (دنیاها، انواع مأموریت، تم‌ها، پوسته‌ها، ردها، آواتارها) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const C = {};

  /* قیمت: s = ستاره‌ریزه، c = بلور (فقط درون‌بازی). req: شرط بازشدن. rar: ۰ عادی … ۳ افسانه‌ای */
  C.worlds = [
    { id: 1, ic: '☀️', c: ['#f2b33d', '#d9694a'], fa: 'حیاط خلوتِ خورشید', en: "The Sun's Backyard", dfa: 'یک ستاره، چند سیاره. جایی که هر شاگردِ «استاد تا» سفرش را از آن شروع می‌کند.', den: 'One star, a few planets. Where every apprentice folder begins.' },
    { id: 2, ic: '☄️', c: ['#c9a27a', '#7fb2e0'], fa: 'کمربندِ خرده‌کاغذ', en: 'The Scrap Belt', dfa: 'سیارک‌های ریز، ابرهای غبار و جاده‌ای که باید لابه‌لایشان تا بخورد.', den: 'Tiny asteroids, dust clouds, and a road you must fold through.' },
    { id: 3, ic: '💫', c: ['#e58f9e', '#f2b33d'], fa: 'دوقلوهای رقصان', en: 'The Dancing Twins', dfa: 'دو ستاره دور هم می‌چرخند و مسیر پروب را آشوبناک می‌کنند.', den: 'Two stars waltz around each other and make every path restless.' },
    { id: 4, ic: '🕳️', c: ['#8a78d0', '#2b3a6b'], fa: 'دهانِ تاریکی', en: 'The Mouth of Dark', dfa: 'سیاه‌چاله‌ای که همه‌چیز را می‌بلعد و تپ‌اختری که پرتو می‌پاشد.', den: 'A black hole that eats everything and a pulsar that sweeps its beam.' },
    { id: 5, ic: '🌀', c: ['#3fa796', '#e58f9e'], fa: 'باغچه‌ی کرم‌چاله‌ها', en: 'Garden of Wormholes', dfa: 'میان‌برهای عجیب، دافعه‌ها و همه‌ی خطرها در یک باغچه‌ی کاغذی.', den: 'Strange shortcuts, repulsors, and every danger in one paper garden.' }
  ];
  C.types = {
    reach: { ic: '🎯', fa: 'برسان', en: 'Reach', hfa: 'پروب را به سیاره‌ی هدف برسان.', hen: 'Land the probe on the target planet.' },
    collect: { ic: '✨', fa: 'ستاره‌ریزه‌چین', en: 'Dust Collector', hfa: 'همه‌ی ستاره‌ریزه‌ها را جمع کن و بعد به هدف برس.', hen: 'Collect all stardust, then reach the target.' },
    gates: { ic: '🚪', fa: 'دروازه‌ها', en: 'Gates', hfa: 'از دروازه‌ها به‌ترتیب عبور کن و به هدف برس.', hen: 'Pass the gates in order, then reach the target.' },
    catch: { ic: '☄️', fa: 'شکار دنباله‌دار', en: 'Comet Catch', hfa: 'دنباله‌دار می‌گردد؛ زمان‌بندی را درست کن!', hen: 'The comet is moving. Time it right!' },
    orbit: { ic: '🪐', fa: 'مدار بگیر', en: 'Take Orbit', hfa: 'چند ثانیه در نوار مداری بمان. نکته: تقریباً مماس با سرعت درست.', hen: 'Stay in the orbit band for a few seconds. Hint: nearly tangent, just the right speed.' },
    combo: { ic: '🧩', fa: 'ترکیبی', en: 'Combo', hfa: 'دروازه، ستاره‌ریزه و هدف؛ همه در یک مسیر.', hen: 'Gates, dust and a target in one route.' },
    boss: { ic: '👑', fa: 'لحظه‌ی اوج', en: 'Showdown', hfa: 'سخت‌ترین چینش این دنیا؛ جایزه‌ی دوبرابر!', hen: "This world's hardest layout. Double rewards!" }
  };
  C.hazards = {
    star: { fa: 'ستاره', en: 'Star', hfa: 'می‌سوزاند! دورش بچرخ، نزدیکش نشو.', hen: 'It burns! Swing by, never touch.' },
    planet: { fa: 'سیاره', en: 'Planet', hfa: 'گرانش دارد، ولی برخورد = سقوط.', hen: 'Has gravity, but touching it crashes you.' },
    blackhole: { fa: 'سیاه‌چاله', en: 'Black Hole', hfa: 'گرانشِ بی‌رحم؛ افق رویدادش بی‌بازگشت است.', hen: 'Merciless gravity; its horizon is a point of no return.' },
    wormhole: { fa: 'کرم‌چاله', en: 'Wormhole', hfa: 'وارد یکی شو، از دیگری بیرون بیا — با همان جهت!', hen: 'Enter one, exit the other — same heading!' },
    repulsor: { fa: 'دافعه', en: 'Repulsor', hfa: 'هل می‌دهد به عقب. ازش به‌عنوان سپر استفاده کن.', hen: 'It pushes you away. Use it as a bumper.' },
    pulsar: { fa: 'تپ‌اختر', en: 'Pulsar', hfa: 'پرتوی چرخانش می‌سوزاند. زمان‌بندی کن.', hen: 'Its spinning beam burns. Time your pass.' },
    dust: { fa: 'ابر غبار', en: 'Dust Cloud', hfa: 'سرعت را کم می‌کند.', hen: 'It slows you down.' },
    asteroid: { fa: 'سیارک', en: 'Asteroid', hfa: 'کوچک ولی سخت.', hen: 'Small but solid.' }
  };

  /* ---------- تم‌های صفحه/میدان ---------- */
  /** قیمتِ ✨ی ظاهرها دو برابر می‌شود تا هدف‌های بلندمدت بمانند (بالانس: docs/ECONOMY.md)؛ قیمتِ 💎 دست‌نخورده */
  const PX = p => (p && p.s ? Object.assign({}, p, { s: Math.round(p.s * 2 / 10) * 10 }) : p);
  const th = (id, fa, en, price, req, rar, bg1, bg2, top, bot, hole, ink, orbit, star) => ({ id, fa, en, price: PX(price), req, rar, css: { '--bg1': bg1, '--bg2': bg2 }, arena: { top, bot, hole, ink, orbit }, bg: { star } });
  C.themes = [
    th('t_night', 'شبِ نیلی', 'Indigo Night', null, null, 0, '#1f2a4d', '#141b36', '#2e3d72', '#1b2547', '#f4e9d4', '#f4e9d4', 'rgba(244,233,212,.2)', '#f4e9d4'),
    th('t_kraft', 'کرافتِ روز', 'Kraft Day', { s: 400 }, null, 0, '#553d2c', '#3e2d1f', '#d6b48a', '#bd966a', '#6b4f36', '#2b2118', 'rgba(43,33,24,.28)', '#f4e9d4'),
    th('t_dusk', 'غروبِ بنفش', 'Violet Dusk', { s: 600 }, null, 1, '#3a2a5e', '#1d1536', '#5a4390', '#33265b', '#f2d7ff', '#f8eaff', 'rgba(248,234,255,.22)', '#f2d7ff'),
    th('t_mint', 'نعنای جنگلی', 'Forest Mint', { s: 700 }, null, 1, '#1f4a3f', '#10241f', '#2f7a66', '#1d5446', '#e6fff3', '#e6fff3', 'rgba(230,255,243,.22)', '#bff5de'),
    th('t_rose', 'گلبرگ', 'Petal', { s: 900 }, { rank: 4 }, 1, '#5a2b3c', '#2d141e', '#8c4660', '#5e2d41', '#ffe3ea', '#fff0f3', 'rgba(255,227,234,.24)', '#ffd1dc'),
    th('t_ink', 'مرکبِ زرین', 'Gilded Ink', { s: 1100 }, { rank: 7 }, 2, '#15151c', '#08080c', '#26262f', '#101016', '#f2b33d', '#f2d58a', 'rgba(242,179,61,.28)', '#f2b33d'),
    th('t_sunset', 'غروبِ آتشین', 'Ember Sunset', { s: 1300 }, { rank: 10 }, 2, '#6a2a1f', '#2a0f0a', '#a8472f', '#6a281c', '#ffe0b5', '#ffecd0', 'rgba(255,224,181,.26)', '#ffc27a'),
    th('t_ocean', 'اقیانوسِ ژرف', 'Deep Ocean', { s: 1500 }, { rank: 13 }, 3, '#0f3a56', '#071c2b', '#1b6a94', '#0f4363', '#d7f3ff', '#e5f8ff', 'rgba(215,243,255,.26)', '#9fe0ff')
  ];

  /* ---------- پوسته‌های هواپیما: c1 بال چپ، c2 بال راست، c3 کیل ---------- */
  const sk = (id, fa, en, price, req, rar, c1, c2, c3, fx) => ({ id, fa, en, price: PX(price), req, rar, c1, c2, c3, fx: fx || null });
  C.skins = [
    sk('p_classic', 'کلاسیک کرم', 'Classic Cream', null, null, 0, '#f4e9d4', '#d9c7a4', '#b9a483'),
    sk('p_sun', 'خورشیدی', 'Sunny', { s: 250 }, null, 0, '#ffe08a', '#f2b33d', '#cf8f1a'),
    sk('p_terra', 'سفالی', 'Terracotta', { s: 400 }, null, 0, '#f2a182', '#d9694a', '#b04a2c'),
    sk('p_teal', 'فیروزه‌ای', 'Teal', { s: 400 }, null, 0, '#8be0cf', '#3fa796', '#2a7f72'),
    sk('p_rose', 'گل‌بهی', 'Blush', { s: 600 }, { rank: 3 }, 1, '#ffd0da', '#e58f9e', '#c26b7c'),
    sk('p_night', 'شب‌پرواز', 'Nightflyer', { s: 900 }, { rank: 6 }, 1, '#5a6bb0', '#2b3a6b', '#f2b33d'),
    sk('p_ink', 'جوهرِ شب', 'Inkwing', { s: 1200 }, { rank: 8 }, 2, '#4a4a58', '#22222c', '#f4e9d4'),
    sk('p_ice', 'یخ‌بال', 'Frostwing', { c: 12 }, null, 2, '#e6f6ff', '#9fd2f0', '#5aa3cf'),
    sk('p_gold', 'زرین', 'Gilded', { s: 1800 }, { rank: 12 }, 3, '#fff0b8', '#f2c84a', '#b9871a', 'shine'),
    sk('p_aurora', 'شفق', 'Aurora', { c: 40 }, null, 3, '#9ef0d0', '#b59bff', '#ff9ec7', 'hue')
  ];
  C.skins.push(Object.assign(sk('p_pro', 'پروانه‌ی PRO', 'PRO Butterfly', null, null, 3, '#ffd6f2', '#9be7ff', '#fff4a3', 'hue'), { pro: true }));
  /* ---------- سبک‌های ردِ بخیه ---------- */
  const tr = (id, fa, en, price, req, rar, style) => ({ id, fa, en, price: PX(price), req, rar, style });
  C.trails = [
    tr('tr_stitch', 'بخیه‌ی ساده', 'Plain Stitch', null, null, 0, 'stitch'),
    tr('tr_dots', 'نقطه‌چین', 'Dotted', { s: 150 }, null, 0, 'dots'),
    tr('tr_ink', 'خط جوهری', 'Ink Line', { s: 250 }, null, 0, 'ink'),
    tr('tr_stars', 'ستاره‌باران', 'Starfall', { s: 400 }, { rank: 5 }, 1, 'stars'),
    tr('tr_gold', 'ریسمان زرین', 'Golden Thread', { s: 600 }, { rank: 9 }, 2, 'gold'),
    tr('tr_rainbow', 'کمان‌رنگی', 'Rainbow', { c: 8 }, null, 2, 'rainbow')
  ];
  /* ---------- آواتارها (۱۴) ---------- */
  const av = (id, ic, fa, en, price, req) => ({ id, ic, fa, en, price: PX(price), req });
  C.avatars = [
    av('a_plane', '✈️', 'هواپیما', 'Plane', null), av('a_sun', '☀️', 'خورشید', 'Sun', null), av('a_moon', '🌙', 'ماه', 'Moon', null), av('a_star', '⭐', 'ستاره', 'Star', null),
    av('a_comet', '☄️', 'دنباله‌دار', 'Comet', { s: 60 }), av('a_saturn', '🪐', 'کیوان', 'Saturn', { s: 90 }), av('a_rocket', '🚀', 'موشک', 'Rocket', { s: 120 }), av('a_astro', '👨‍🚀', 'فضانورد', 'Astronaut', { s: 160 }),
    av('a_telescope', '🔭', 'تلسکوپ', 'Telescope', { s: 200 }), av('a_alien', '👽', 'مهمان', 'Visitor', { s: 220 }, { rank: 5 }), av('a_fox', '🦊', 'روباه', 'Fox', { s: 250 }), av('a_owl', '🦉', 'جغد', 'Owl', { s: 280 }),
    av('a_whale', '🐋', 'نهنگ', 'Whale', { s: 320 }, { rank: 8 }), av('a_crown', '👑', 'تاج', 'Crown', { c: 15 })
  ];
  C.avatars.push(Object.assign(av('a_pro', '🦋', 'پروانه‌ی PRO', 'PRO Butterfly', null), { pro: true }));

  const idx = (arr) => { const m = {}; arr.forEach(x => { m[x.id] = x; }); return m; };
  const TH = idx(C.themes), SK = idx(C.skins), TR = idx(C.trails), AV = idx(C.avatars);
  C.themeById = id => C.item('theme', id) || C.themes[0];
  C.skinById = id => C.item('skin', id) || C.skins[0];
  C.trailById = id => C.item('trail', id) || C.trails[0];
  C.avatarById = id => C.item('avatar', id) || C.avatars[0];
  C.kinds = { skin: C.skins, theme: C.themes, trail: C.trails, avatar: C.avatars };
  const MAPS = { skin: SK, theme: TH, trail: TR, avatar: AV }, hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  C.item = (kind, id) => { const m = typeof kind === 'string' && hasOwn(MAPS, kind) ? MAPS[kind] : null; return m && typeof id === 'string' && hasOwn(m, id) ? m[id] : undefined; };
  C.RARITY = [{ fa: 'معمولی', en: 'Common', c: '#c9a27a' }, { fa: 'نادر', en: 'Rare', c: '#7fb2e0' }, { fa: 'حماسی', en: 'Epic', c: '#b59bff' }, { fa: 'افسانه‌ای', en: 'Legendary', c: '#f2b33d' }];

  ORB.content = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
