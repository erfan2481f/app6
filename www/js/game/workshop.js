/* اوربیگامی — workshop.js : درخت کارگاه (۲۰ گره، ۴۴ سطح، ۴ شاخه). منطق خالص؛ اثرها از perk(key) خوانده می‌شوند. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const W = {};

  W.BRANCHES = [
    { id: 'eye', ic: '👁️', c: '#7fb2e0', fa: 'چشم', en: 'Vision' },
    { id: 'launch', ic: '🚀', c: '#d9694a', fa: 'پرتاب', en: 'Launch' },
    { id: 'gather', ic: '✨', c: '#f2b33d', fa: 'گردآوری', en: 'Gathering' },
    { id: 'lab', ic: '🔭', c: '#3fa796', fa: 'آزمایشگاه', en: 'Lab' }
  ];

  /* vals: اثرِ هر سطح (آرایه‌ی تجمعی؛ اندیس ۰ = سطح صفر). */
  const n = (id, br, ic, fa, en, dfa, den, cost, vals) => ({ id, br, ic, fa, en, dfa, den, max: cost.length, cost, vals });
  W.NODES = [
    n('prev', 'eye', '🔭', 'دوربین بلند', 'Long Lens', 'نقطه‌چینِ پیش‌نمایش {v} ثانیه بلندتر می‌شود.', 'The preview stitch is {v}s longer.', [60, 110, 180, 280], [0, .8, 1.6, 2.4, 3.2]),
    n('ghost', 'eye', '👻', 'سایه‌ی هدف', 'Target Ghost', 'جایی را که هدف در پایانِ پیش‌نمایش می‌رسد با حلقه‌ی خط‌چین نشان می‌دهد.', 'Marks where the target will be at the end of the preview.', [200], [0, 1]),
    n('slow', 'eye', '🐌', 'زمانِ آرام', 'Gentle Time', 'ساعتِ پنجره‌ی پرتاب آهسته‌تر می‌چرخد؛ زمان‌بندی راحت‌تر می‌شود.', 'The launch-window clock ticks slower; timing gets easier.', [150, 320], [1, .75, .55]),
    n('fine', 'eye', '🪡', 'دستِ ظریف', 'Fine Hand', 'دکمه‌های تنظیم دقیق‌تر حرکت می‌کنند.', 'Fine-tune buttons move in smaller steps.', [90, 220], [1, .5, .25]),
    n('shots', 'launch', '🧴', 'کیفِ سوخت', 'Fuel Bag', 'هر سطح یک پرتابِ بیشتر در هر مأموریت.', 'One extra launch per mission, per level.', [200, 450, 900], [0, 1, 2, 3]),
    n('nudge', 'launch', '💨', 'ضربه‌ی کمکی', 'Nudge', 'وسط پرواز می‌توانی شتاب بدهی یا ترمز کنی؛ {v} بار در هر پرتاب.', 'Boost or brake mid-flight, {v} per launch.', [300, 700], [0, 1, 2]),
    n('hints', 'launch', '📒', 'دفترچه‌ی استاد', 'Master’s Notebook', 'هر روز {v} سرنخِ رایگان (تا سقف) به کیفت اضافه می‌شود.', 'Up to {v} free hint(s) refill every day.', [120, 260, 500], [0, 1, 2, 3]),
    n('second', 'launch', '🍀', 'شانسِ دوباره', 'Second Chance', 'اولین پرتابِ ناموفقِ هر مأموریت برای ستاره‌ی ★★★ حساب نمی‌شود.', 'Your first failed launch does not count against ★★★.', [400], [0, 1]),
    n('echo', 'launch', '〰️', 'پژواکِ مسیر', 'Path Echo', 'مسیرِ پرتابِ قبلی کمرنگ می‌ماند تا اصلاحش کنی.', 'The previous flight stays as a faint echo to refine from.', [220], [0, 1]),
    n('magnet', 'gather', '🧲', 'آهنربای غبار', 'Dust Magnet', 'ستاره‌ریزه‌ها از دورتر جذب می‌شوند (×{v}).', 'Stardust is picked up from farther away (×{v}).', [100, 220, 450], [1, 1.15, 1.3, 1.5]),
    n('goldust', 'gather', '🪙', 'غبارِ زرین', 'Gilded Dust', 'هر ستاره‌ریزه {v}٪ ✨ بیشتر می‌دهد.', 'Each dust grain gives {v}% more ✨.', [140, 300, 600], [0, 15, 30, 50]),
    n('loot', 'gather', '👜', 'کیسه‌ی ستاره‌ریزه', 'Dust Pouch', 'جایزه‌ی ✨ هر مأموریت {v}٪ بیشتر می‌شود.', 'Mission ✨ rewards are {v}% bigger.', [160, 340, 700], [0, 5, 10, 15]),
    n('xp', 'gather', '📚', 'شاگردِ کوشا', 'Eager Pupil', 'تجربه‌ی دریافتی {v}٪ بیشتر.', 'Gain {v}% more XP.', [200, 500], [0, 10, 20]),
    n('gem', 'gather', '💎', 'بلورتراش', 'Gem Cutter', 'اولین ★★★ هر مأموریت یک 💎 بیشتر می‌دهد (سطح ۲: لحظه‌ی اوج هم ۲ بیشتر).', 'First ★★★ gives +1 💎 (level 2: +2 more on showdowns).', [300, 800], [0, 1, 2]),
    n('sbBodies', 'lab', '🪐', 'بومِ بزرگ‌تر', 'Bigger Canvas', 'ساندباکس تا {v} جرم را نگه می‌دارد.', 'The sandbox holds up to {v} bodies.', [150, 300, 600], [12, 16, 20, 24]),
    n('sbSpeed', 'lab', '⏩', 'زمانِ تندرو', 'Fast Forward', 'سرعت‌های بالاتر در ساندباکس (تا ×{v}).', 'Higher sandbox speeds (up to ×{v}).', [120, 300], [8, 16, 64]),
    n('sbRewind', 'lab', '⏪', 'پرتوی بازگشت', 'Rewind Beam', 'بافر بازگشتِ زمان {v} ثانیه.', 'Time-rewind buffer of {v} seconds.', [100, 260], [20, 40, 60]),
    n('sbTools', 'lab', '⚫', 'جعبه‌ابزارِ نو', 'New Toolbox', 'جرم‌های ویژه: کوتوله‌ی سفید و ستاره‌ی نوترونی (۱)، ابرغول آبی و سیاه‌چاله (۲).', 'Exotic bodies: white dwarf & neutron star (1), blue supergiant & black hole (2).', [200, 500], [0, 1, 2]),
    n('box', 'lab', '🎶', 'جعبه‌ی بزرگ‌تر', 'Bigger Music Box', 'جعبه‌ی موزیکال تا {v} جرم را می‌نوازد.', 'The music box plays up to {v} bodies.', [120, 300], [4, 6, 8]),
    n('expx', 'lab', '🧪', 'دفترِ آزمایش', 'Lab Notebook', 'جایزه‌ی آزمایش‌های ساندباکس ۵۰٪ بیشتر.', 'Sandbox experiment rewards +50%.', [350], [1, 1.5])
  ];
  /** مقیاسِ هزینه: سطح‌های اول ارزان (ورودِ نرم)، سطح‌های بالا گران (هدفِ بلندمدت). بالانس: docs/ECONOMY.md */
  const COST_SCALE = [1.2, 1.9, 2.8, 3.4];
  W.NODES.forEach(x => { x.cost = x.cost.map((c, i) => Math.round(c * COST_SCALE[Math.min(i, 3)] / 10) * 10); });
  const BY = {}; W.NODES.forEach(x => { BY[x.id] = x; });
  W.node = id => BY[id];
  W.totalLevels = () => W.NODES.reduce((a, x) => a + x.max, 0);
  W.totalCost = () => W.NODES.reduce((a, x) => a + x.cost.reduce((p, c) => p + c, 0), 0);

  const st = () => ORB.store.state;
  W.level = id => Math.min((BY[id] && BY[id].max) || 0, (st().skills && st().skills[id]) || 0);
  W.value = id => { const x = BY[id]; return x ? x.vals[W.level(id)] : 0; };
  /** perk(key) = مقدارِ فعلی اثر (برای گره‌هایی که id = key) */
  W.perk = id => W.value(id);
  W.nextCost = id => { const x = BY[id], l = W.level(id); return l >= x.max ? null : x.cost[l]; };
  W.owned = () => W.NODES.reduce((a, x) => a + W.level(x.id), 0);
  W.describe = (id, lang, lv) => {
    const x = BY[id], l = lv != null ? lv : Math.max(1, W.level(id)), v = x.vals[Math.min(l, x.max)];
    const t = lang === 'en' ? x.den : x.dfa;
    return t.replace('{v}', lang === 'en' ? String(v) : ORB.i18n ? ORB.i18n.n(v) : String(v));
  };
  W.buy = id => {
    const x = BY[id]; if (!x) return { ok: false, err: 'none' };
    const l = W.level(id); if (l >= x.max) return { ok: false, err: 'max' };
    const c = x.cost[l]; if (!ORB.store.spendStardust(c)) return { ok: false, err: 'funds', need: c };
    st().skills[id] = l + 1; ORB.store.touch(); ORB.bus.emit('skill', id, l + 1);
    return { ok: true, level: l + 1, cost: c };
  };

  ORB.workshop = W;
  if (typeof module !== 'undefined' && module.exports) module.exports = W;
})(typeof window !== 'undefined' ? window : globalThis);
