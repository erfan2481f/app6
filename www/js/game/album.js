/* اوربیگامی — album.js : آلبومِ «دفتر بزرگ کیهان» (۴۸ کارت، ۶ مجموعه، ۴ نادری، بسته‌ها، برش‌کاغذ و ساخت کارت). منطق خالص و قابل تست. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('../core/util.js');
  const A = {};
  const S = () => ORB.store.state;

  /* ---------- مجموعه‌ها ---------- */
  A.SETS = [
    { id: 's1', ic: '☀️', c: ['#f2b33d', '#d9694a'], fa: 'خانواده‌ی خورشید', en: "The Sun's Family", reward: { s: 200, c: 2 } },
    { id: 's2', ic: '☄️', c: ['#c9a27a', '#7fb2e0'], fa: 'سرگردان‌های کوچک', en: 'Little Wanderers', reward: { s: 260, c: 2 } },
    { id: 's3', ic: '⭐', c: ['#7fb2e0', '#9b8ad9'], fa: 'ستاره‌های کتابِ صوفی', en: "Stars of al-Sufi's Book", reward: { s: 320, c: 3 } },
    { id: 's4', ic: '🕳️', c: ['#8a78d0', '#2b3a6b'], fa: 'خاکسترِ ستاره‌ها', en: 'Stellar Remnants', reward: { s: 380, c: 3 } },
    { id: 's5', ic: '🌀', c: ['#3fa796', '#e58f9e'], fa: 'قانون‌های کیهان', en: 'Laws of the Cosmos', reward: { s: 440, c: 4 } },
    { id: 's6', ic: '🔭', c: ['#e58f9e', '#f2b33d'], fa: 'ستاره‌شناسانِ بزرگ', en: 'Great Stargazers', reward: { s: 520, c: 5 } }
  ];
  A.GRAND = { s: 1000, c: 10 };

  /* هر مجموعه: ۴ معمولی، ۲ نادر، ۱ حماسی، ۱ افسانه‌ای.  [id, مجموعه، نادری، نماد، فارسی، انگلیسی، شرحِ فارسی، شرحِ انگلیسی] */
  const RAW = [
    ['mercury', 's1', 0, '🌑', 'عطارد', 'Mercury', 'کوچک‌ترین سیاره است و سالش تنها ۸۸ روزِ زمینی طول می‌کشد.', 'The smallest planet; its year lasts only 88 Earth days.'],
    ['venus', 's1', 0, '🌕', 'زهره', 'Venus', 'داغ‌ترین سیاره است؛ روزش از سالش هم بلندتر است.', 'The hottest planet; its day is longer than its year.'],
    ['earth', 's1', 0, '🌍', 'زمین', 'Earth', 'تنها جهانی که می‌دانیم در آن زندگی هست.', 'The only world known to host life.'],
    ['uranus', 's1', 0, '🧊', 'اورانوس', 'Uranus', 'روی پهلو می‌چرخد؛ محورش حدود ۹۸ درجه کج است.', 'It rolls on its side, tilted about 98°.'],
    ['mars', 's1', 1, '🔴', 'مریخ', 'Mars', 'میزبانِ المپوس مونس، بلندترین کوه‌آتشفشانِ منظومه‌ی شمسی.', "Home of Olympus Mons, the Solar System's tallest volcano."],
    ['jupiter', 's1', 1, '🟠', 'مشتری', 'Jupiter', 'جرمش از مجموعِ همه‌ی سیاره‌های دیگر بیشتر است.', 'Its mass exceeds all the other planets combined.'],
    ['saturn', 's1', 2, '🪐', 'کیوان', 'Saturn', 'چگالی‌اش از آب کمتر است؛ در اقیانوسی به‌اندازه‌ی خودش شناور می‌ماند.', 'Less dense than water — it would float in a big enough ocean.'],
    ['sun', 's1', 3, '☀️', 'خورشید', 'The Sun', 'حدود ۹۹٫۸٪ جرمِ کلِ منظومه‌ی شمسی در خورشید است.', "About 99.8% of the Solar System's mass sits in the Sun."],

    ['meteor', 's2', 0, '🌠', 'شهاب', 'Meteor', 'بیشترِ شهاب‌ها اندازه‌ی یک دانه‌ی شن‌اند.', 'Most meteors are about the size of a grain of sand.'],
    ['moon', 's2', 0, '🌙', 'ماه', 'The Moon', 'هر سال حدود ۳٫۸ سانتی‌متر از زمین دورتر می‌شود.', 'It drifts about 3.8 cm farther from Earth every year.'],
    ['phobos', 's2', 0, '🥔', 'فوبوس', 'Phobos', 'ماهِ مریخ است و آرام‌آرام به آن نزدیک‌تر می‌شود.', 'A Martian moon slowly spiraling closer to its planet.'],
    ['vesta', 's2', 0, '🪨', 'وستا', 'Vesta', 'پُرجرم‌ترین سیارکِ پرنور؛ گاهی با چشمِ غیرمسلح هم دیده می‌شود.', 'The brightest asteroid — sometimes visible to the naked eye.'],
    ['ceres', 's2', 1, '🌰', 'سرس', 'Ceres', 'سیاره‌ی کوتوله‌ی کمربند سیارکی؛ حدود یک‌سوم جرمِ آن را دارد.', "A dwarf planet holding about a third of the asteroid belt's mass."],
    ['pluto', 's2', 1, '🤍', 'پلوتو', 'Pluto', 'از ۲۰۰۶ «سیاره‌ی کوتوله» نام گرفت و روی سطحش دشتی قلبی‌شکل دارد.', 'A dwarf planet since 2006, with a giant heart-shaped plain.'],
    ['comet', 's2', 2, '☄️', 'دنباله‌دار', 'Comet', 'دُمِ دنباله‌دار همیشه از خورشید دور می‌شود، حتی وقتی خودش به آن نزدیک می‌شود.', "A comet's tail always points away from the Sun, even as it falls toward it."],
    ['halley', 's2', 3, '💫', 'هالی', 'Halley', 'تقریباً هر ۷۶ سال برمی‌گردد؛ بازگشتِ بعدی‌اش حدود سالِ ۲۰۶۱ است.', 'Returns about every 76 years — next around 2061.'],

    ['polaris', 's3', 0, '🧭', 'ستاره‌ی قطبی', 'Polaris', 'تقریباً بالای قطبِ شمالِ آسمان ایستاده؛ مسافران قرن‌ها با آن راه می‌یافتند.', 'It sits almost above the north celestial pole; travelers steered by it for centuries.'],
    ['aldebaran', 's3', 0, '🐂', 'دبران', 'Aldebaran', 'چشمِ گاوِ آسمان در صورت فلکی ثور؛ حدود ۶۵ سالِ نوری دور است.', "The Bull's eye, about 65 light-years away."],
    ['vega', 's3', 0, '🦅', 'نسر واقع', 'Vega', 'حدود ۱۲ هزار سال پیش ستاره‌ی قطبی بود و دوباره هم می‌شود.', 'It was the pole star ~12,000 years ago and will be again.'],
    ['canopus', 's3', 0, '🌟', 'سهیل', 'Canopus', 'دومین ستاره‌ی پرنورِ آسمانِ شب است.', 'The second-brightest star in the night sky.'],
    ['antares', 's3', 1, '🦂', 'قلب‌العقرب', 'Antares', 'نامش یعنی «رقیبِ مریخ»؛ سرخی‌اش با مریخ برابری می‌کند.', 'Its name means "rival of Mars", for its red glow.'],
    ['algol', 's3', 1, '👹', 'رأس‌الغول', 'Algol', 'ستاره‌ی دوتایی‌ای که هر ۲٫۸۷ روز کم‌نور می‌شود؛ قدیمی‌ها «سرِ دیو» صدایش می‌زدند.', 'A binary that dims every ~2.87 days — the "Demon\'s Head".'],
    ['betelgeuse', 's3', 2, '🔴', 'ابط‌الجوزا', 'Betelgeuse', 'ابرغولِ سرخ؛ اگر جای خورشید بود تا آن‌سوی مدارِ مریخ را می‌بلعید.', 'A red supergiant that would swallow the orbit of Mars if it replaced the Sun.'],
    ['sirius', 's3', 3, '💎', 'شعرای یمانی', 'Sirius', 'پرنورترین ستاره‌ی آسمانِ شب.', 'The brightest star in the night sky.'],

    ['whitedwarf', 's4', 0, '🔆', 'کوتوله‌ی سفید', 'White Dwarf', 'سرنوشتِ خورشید: هم‌اندازه‌ی زمین ولی به‌سنگینیِ یک ستاره.', "The Sun's fate: Earth-sized but as heavy as a star."],
    ['supernova', 's4', 0, '💥', 'ابرنواختر', 'Supernova', 'انفجاری که چند هفته می‌تواند از یک کهکشانِ کامل درخشان‌تر باشد.', 'An explosion that can outshine a whole galaxy for weeks.'],
    ['horizon', 's4', 0, '⭕', 'افق رویداد', 'Event Horizon', 'مرزِ بی‌بازگشت؛ نور هم از آن‌سو برنمی‌گردد.', 'The point of no return — not even light comes back.'],
    ['quasar', 's4', 0, '🌌', 'کوازار', 'Quasar', 'هسته‌ی درخشانِ یک کهکشان که سیاه‌چاله‌ای عظیم تغذیه‌اش می‌کند.', 'A blazing galactic core fed by a supermassive black hole.'],
    ['neutron', 's4', 1, '⚛️', 'ستاره‌ی نوترونی', 'Neutron Star', 'یک قاشق‌چای‌خوری از آن میلیاردها تُن وزن دارد.', 'A teaspoon of it weighs billions of tons.'],
    ['pulsar', 's4', 1, '📡', 'تپ‌اختر', 'Pulsar', 'ستاره‌ی نوترونیِ چرخان که مثل فانوس‌دریایی پرتو می‌پاشد.', 'A spinning neutron star sweeping beams like a lighthouse.'],
    ['magnetar', 's4', 2, '🧲', 'مگنتار', 'Magnetar', 'قوی‌ترین میدان‌های مغناطیسیِ شناخته‌شده را دارد.', 'Home to the strongest magnetic fields known.'],
    ['blackhole', 's4', 3, '🕳️', 'سیاه‌چاله', 'Black Hole', 'گرانشی چنان بی‌رحم که حتی نور هم نمی‌گریزد.', "Gravity so fierce that even light can't escape."],

    ['gravity', 's5', 0, '🍎', 'گرانش', 'Gravity', 'ضعیف‌ترین نیروی بنیادی است، ولی تنها نیرویی که همیشه می‌کشد.', 'The weakest fundamental force — yet it only ever pulls.'],
    ['orbit', 's5', 0, '⚪', 'مدار', 'Orbit', 'مدار یعنی همیشه در حالِ افتادن و هرگز نرسیدن به زمین.', 'An orbit is endlessly falling and always missing.'],
    ['escape', 's5', 0, '🚀', 'سرعت گریز', 'Escape Speed', 'برای رها شدن از زمین باید به حدود ۱۱٫۲ کیلومتر بر ثانیه رسید.', 'Leaving Earth takes about 11.2 km/s.'],
    ['tides', 's5', 0, '🌊', 'جزر و مد', 'Tides', 'گرانشِ ماه یک سوی زمین را بیشتر از سوی دیگر می‌کشد.', 'The Moon pulls one side of Earth harder than the other.'],
    ['slingshot', 's5', 1, '🏹', 'تیرکمان گرانشی', 'Gravity Slingshot', 'کاوشگرهای وویجر با کمکِ سیاره‌ها شتاب گرفتند.', 'The Voyager probes gained speed by swinging past planets.'],
    ['lagrange', 's5', 1, '⚖️', 'نقطه‌های لاگرانژ', 'Lagrange Points', 'پنج نقطه‌ی تعادل در دلِ گرانش؛ تلسکوپ جیمز وب نزدیکِ یکی‌شان ایستاده.', 'Five balance points in a gravity field; the James Webb telescope parks near one.'],
    ['relativity', 's5', 2, '🕰️', 'نسبیت', 'Relativity', 'ساعتِ ماهواره‌های جی‌پی‌اس را باید به‌خاطرِ نسبیت اصلاح کرد.', 'GPS satellite clocks need relativity corrections.'],
    ['wormhole', 's5', 3, '🌀', 'کرم‌چاله', 'Wormhole', 'میان‌بُری نظری در فضا-زمان؛ هنوز هیچ شاهدی برایش پیدا نشده.', 'A theoretical shortcut through spacetime — none has ever been observed.'],

    ['copernicus', 's6', 0, '🌞', 'کوپرنیک', 'Copernicus', 'خورشید را مرکزِ منظومه دانست و کیهان را جابه‌جا کرد.', 'Put the Sun at the center and rearranged the cosmos.'],
    ['galileo', 's6', 0, '🔭', 'گالیله', 'Galileo', 'با تلسکوپ چهار ماهِ بزرگِ مشتری را دید (۱۶۱۰).', "Spotted Jupiter's four big moons through a telescope (1610)."],
    ['ulugh', 's6', 0, '🏛️', 'الغ‌بیگ', 'Ulugh Beg', 'در سمرقند رصدخانه ساخت و فهرستِ ستاره‌ها را از نو اندازه گرفت.', 'Built the Samarkand observatory and re-measured the stars.'],
    ['tusi', 's6', 0, '📜', 'خواجه نصیرالدین طوسی', 'Nasir al-Din al-Tusi', 'رصدخانه‌ی مراغه را ساخت و «زیجِ ایلخانی» را نوشت.', 'Built the Maragha observatory and wrote the Zij-i Ilkhani.'],
    ['kepler', 's6', 1, '📐', 'کپلر', 'Kepler', 'نشان داد مدارِ سیاره‌ها بیضی است، نه دایره.', 'Showed that planetary orbits are ellipses, not circles.'],
    ['sufi', 's6', 1, '📖', 'عبدالرحمان صوفی', 'al-Sufi', 'در «صورالکواکب» کهکشانِ آندرومدا را «ابرِ کوچک» نامید.', 'In his Book of Fixed Stars he noted Andromeda as a "little cloud".'],
    ['biruni', 's6', 2, '⛰️', 'ابوریحان بیرونی', 'al-Biruni', 'شعاعِ زمین را با اندازه‌گیریِ ارتفاعِ یک کوه تقریباً درست به‌دست آورد.', "Estimated Earth's radius quite accurately by measuring a mountain's height."],
    ['newton', 's6', 3, '🌳', 'نیوتن', 'Newton', 'قانونِ گرانش را نوشت؛ همان قانونی که بر هر مأموریتِ تو فرمان می‌راند.', 'Wrote the law of gravity — the one that rules every mission of yours.']
  ];
  A.CARDS = RAW.map((r, i) => ({ id: r[0], idx: i, set: r[1], rar: r[2], ic: r[3], fa: r[4], en: r[5], lfa: r[6], len: r[7] }));
  const BY = {}; A.CARDS.forEach(c => { BY[c.id] = c; });
  A.byId = id => BY[id];
  A.setById = id => A.SETS.filter(s => s.id === id)[0];
  A.cardsOf = sid => A.CARDS.filter(c => c.set === sid);

  /* ---------- سازوکار ---------- */
  A.WEIGHTS = [62, 27, 9, 2];
  A.SCRAP = [3, 8, 20, 50];            // برشِ کاغذِ حاصل از کارتِ تکراری
  A.CRAFT = [30, 80, 200, 500];         // هزینه‌ی ساختِ کارتِ گمشده
  A.PACKS = {
    basic: { ic: '📦', n: 3, min: 0, cost: { s: 200 }, fa: 'بسته‌ی کاغذی', en: 'Paper Pack', dfa: '۳ کارت', den: '3 cards' },
    rich: { ic: '🎁', n: 5, min: 1, cost: { s: 560 }, fa: 'بسته‌ی ابریشمی', en: 'Silk Pack', dfa: '۵ کارت · دست‌کم یک نادر', den: '5 cards · at least one Rare' },
    crystal: { ic: '💠', n: 5, min: 2, cost: { c: 9 }, fa: 'بسته‌ی بلورین', en: 'Crystal Pack', dfa: '۵ کارت · دست‌کم یک حماسی', den: '5 cards · at least one Epic' }
  };
  A.EPIC_PITY = 5; A.LEG_PITY = 18;

  const al = () => S().album;
  A.count = id => (al().c[id] | 0);
  A.has = id => A.count(id) > 0;
  A.level = id => { const n = A.count(id); return n >= 6 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0; };
  A.unique = () => A.CARDS.reduce((a, c) => a + (A.has(c.id) ? 1 : 0), 0);
  A.total = () => A.CARDS.length;
  A.setOwned = sid => A.cardsOf(sid).reduce((a, c) => a + (A.has(c.id) ? 1 : 0), 0);
  A.setDone = sid => A.setOwned(sid) === A.cardsOf(sid).length;
  A.setsDone = () => A.SETS.reduce((a, s) => a + (A.setDone(s.id) ? 1 : 0), 0);
  A.setClaimed = sid => !!al().sets[sid];
  A.claimable = () => A.SETS.reduce((a, s) => a + (A.setDone(s.id) && !A.setClaimed(s.id) ? 1 : 0), 0) + (A.unique() === A.total() && !al().sets.grand ? 1 : 0);
  A.freshCount = () => (al().fresh || []).length;
  A.scrap = () => al().scrap | 0;

  const pickRar = (r, min) => { let w = A.WEIGHTS.slice(); for (let i = 0; i < min; i++) w[i] = 0; return r.weighted([0, 1, 2, 3], w); };
  /** یک کارت می‌کشد؛ rar را برای کارتِ این نادری، ترجیحاً از کارت‌های ناقص می‌آورد (۷۰٪) */
  A.roll = (r, minRar, forceRar) => {
    const rar = forceRar != null ? forceRar : pickRar(r, minRar || 0);
    let pool = A.CARDS.filter(c => c.rar === rar);
    const missing = pool.filter(c => !A.has(c.id));
    if (missing.length && r.chance(.5)) pool = missing;
    return r.pick(pool);
  };

  /** افزودن کارت به آلبوم؛ جزئیات را برمی‌گرداند */
  A.give = (card, why) => {
    const s = al(), before = A.count(card.id), lvBefore = A.level(card.id);
    s.c[card.id] = before + 1; const isNew = before === 0;
    let scrap = 0; if (!isNew) { scrap = A.SCRAP[card.rar]; s.scrap = (s.scrap | 0) + scrap; }
    if (isNew && s.fresh.indexOf(card.id) < 0) s.fresh.push(card.id);
    ORB.store.stat('cards'); ORB.store.touch();
    const res = { card, isNew, scrap, level: A.level(card.id), levelUp: A.level(card.id) > lvBefore && !isNew, setDone: isNew && A.setDone(card.set) };
    if (ORB.bus) ORB.bus.emit('card', res, why);
    return res;
  };

  /** بازکردنِ بسته. opts: {free, rng} */
  A.openPack = (kind, opts) => {
    opts = opts || {}; const p = A.PACKS[kind]; if (!p) return { ok: false, err: 'none' };
    const st = ORB.store, s = al();
    if (!opts.free) {
      if (p.cost.s && st.state.wallet.stardust < p.cost.s) return { ok: false, err: 'funds' };
      if (p.cost.c && st.state.wallet.crystals < p.cost.c) return { ok: false, err: 'funds' };
      if (p.cost.s) st.spendStardust(p.cost.s); if (p.cost.c) st.spendCrystals(p.cost.c);
    }
    const r = opts.rng || ORB.rng.make('pack' + Date.now() + ':' + (st.state.stats.packs | 0));
    s.pity = s.pity | 0; s.lpity = s.lpity | 0;
    const out = [];
    for (let i = 0; i < p.n; i++) {
      const last = i === p.n - 1;
      let min = 0, force = null;
      if (last) { min = p.min; if (s.lpity >= A.LEG_PITY - 1) force = 3; else if (s.pity >= A.EPIC_PITY - 1) min = Math.max(min, 2); }
      const c = A.roll(r, min, force);
      out.push(A.give(c, 'pack'));
    }
    // ماندگی (pity): اگر در این بسته حماسی/افسانه‌ای آمد صفر شود
    const best = out.reduce((m, o) => Math.max(m, o.card.rar), 0);
    s.pity = best >= 2 ? 0 : s.pity + 1; s.lpity = best >= 3 ? 0 : s.lpity + 1;
    st.stat('packs'); st.touch();
    return { ok: true, cards: out, kind };
  };

  /** ساختِ یک کارتِ گمشده با برشِ کاغذ */
  A.craft = id => {
    const c = BY[id]; if (!c || A.has(id)) return { ok: false, err: 'have' };
    const cost = A.CRAFT[c.rar]; if (A.scrap() < cost) return { ok: false, err: 'scrap', need: cost };
    al().scrap -= cost; const res = A.give(c, 'craft'); res.scrap = 0; return { ok: true, res, cost };
  };

  /** جایزه‌ی مجموعه */
  A.claimSet = sid => {
    const s = al();
    if (sid === 'grand') { if (A.unique() !== A.total() || s.sets.grand) return { ok: false }; s.sets.grand = 1; ORB.store.addStardust(A.GRAND.s, 'album'); ORB.store.addCrystals(A.GRAND.c, 'album'); ORB.store.touch(); return { ok: true, rew: A.GRAND }; }
    const set = A.setById(sid); if (!set || !A.setDone(sid) || s.sets[sid]) return { ok: false };
    s.sets[sid] = 1; ORB.store.addStardust(set.reward.s, 'album'); ORB.store.addCrystals(set.reward.c, 'album'); ORB.store.touch();
    if (ORB.bus) ORB.bus.emit('setclaim', sid);
    return { ok: true, rew: set.reward };
  };

  A.markSeen = id => { const s = al(), i = s.fresh.indexOf(id); if (i >= 0) { s.fresh.splice(i, 1); ORB.store.touch(); } };
  A.markAllSeen = () => { const s = al(); if (s.fresh.length) { s.fresh.length = 0; ORB.store.touch(); } };

  /* ---------- افتادنِ کارت پس از مأموریت ---------- */
  A.dropChance = (out, info, m) => {
    if (out.mode === 'daily') return !out.repeat ? 1 : 0;
    if (out.mode === 'endless') return 0;
    const boss = m && m.type === 'boss';
    if (boss) return out.newStars > 0 ? 1 : .15;
    if (out.newStars > 0) return out.prevStars === 0 ? .2 : .12;
    return .04;
  };
  A.onClear = (out, info, m, rng) => {
    const p = A.dropChance(out, info, m); if (p <= 0) return null;
    const r = rng || ORB.rng.make('drop' + Date.now() + ':' + (ORB.store.state.stats.clears | 0));
    if (!r.chance(p)) return null;
    const boss = m && m.type === 'boss';
    const card = A.roll(r, boss ? 1 : 0);
    return A.give(card, 'drop');
  };

  ORB.album = A;
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
