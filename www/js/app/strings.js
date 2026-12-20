/* اوربیگامی — strings.js : متن‌های مشترک رابط (فارسی/انگلیسی) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  ORB.i18n.add({
    'app.name': ['اوربیگامی', 'Orbigami'], 'app.tag': ['جهانی که با دست تا می‌خوره، با مدار می‌چرخه.', 'A universe folded by hand, turning on gravity.'],
    'c.ok': ['باشه', 'OK'], 'nav.label': ['ناوبریِ بازی', 'Game navigation'], 'c.cancel': ['انصراف', 'Cancel'], 'c.close': ['بستن', 'Close'], 'c.back': ['بازگشت', 'Back'], 'c.nofunds': ['موجودی کافی نیست', 'Not enough funds'],
    'c.locked': ['قفل است', 'Locked'], 'c.done': ['انجام شد', 'Done'], 'c.claim': ['دریافت', 'Claim'], 'c.buy': ['خرید', 'Buy'], 'c.use': ['استفاده', 'Use'], 'c.equip': ['انتخاب', 'Equip'],
    'c.equipped': ['انتخاب‌شده', 'Equipped'], 'c.owned': ['دارید', 'Owned'], 'c.new': ['تازه', 'New'], 'c.yes': ['بله', 'Yes'], 'c.no': ['خیر', 'No'], 'c.save': ['ذخیره', 'Save'],
    'c.copy': ['رونوشت', 'Copy'], 'c.paste': ['چسباندن', 'Paste'], 'c.next': ['بعدی', 'Next'], 'c.skip': ['رد کردن', 'Skip'], 'c.start': ['شروع', 'Start'], 'c.play': ['پرواز', 'Fly'],
    'c.stars': ['ستاره', 'Stars'], 'c.coin': ['ستاره‌ریزه', 'Stardust'], 'c.gem': ['بلور', 'Crystal'], 'c.xp': ['تجربه', 'XP'], 'c.rank': ['رتبه', 'Rank'], 'c.max': ['حداکثر', 'Max'],
    'c.exit': ['برای خروج یک بار دیگر بازگشت را بزن', 'Press back again to exit'], 'c.copied': ['رونوشت شد', 'Copied'], 'c.free': ['رایگان', 'Free'],
    'c.reqRank': ['رتبه‌ی {r} لازم است', 'Rank {r} required'], 'c.all': ['همه', 'All'], 'c.day': ['روز', 'day'], 'c.error': ['خطا', 'Error'], 'c.reset': ['بازنشانی', 'Reset'],
    'sp.start': ['شروع', 'Start'], 'sp.continue': ['ادامه', 'Continue'], 'sp.rec': ['پیشرفتت از نسخه‌ی پشتیبان بازیابی شد.', 'Your progress was restored from the backup.'], 'sp.corrupt': ['فایل ذخیره آسیب دیده بود؛ از نو شروع کردیم.', 'The save was damaged, so we started fresh.'],
    'in.1t': ['کیهانِ کاغذی', 'A Paper Cosmos'], 'in.1': ['روزگاری کیهان را از کاغذ دست‌ساز بریدند و تا زدند؛ خورشیدها ورقِ طلایی بودند و سیاره‌ها دیسک‌های لایه‌لایه.', 'Once, the cosmos was cut from handmade paper and folded: suns of gold leaf, planets of layered discs.'],
    'in.2t': ['دفتر بزرگ کیهان', 'The Great Cosmic Book'], 'in.2': ['در رصدخانه‌ی نورِ تاشده دفتری هست که هنوز خالی است. هر پروازِ موفق یک صفحه‌اش را پر می‌کند.', 'In the Folded-Light Observatory lies a book that is still empty. Every successful flight fills a page.'],
    'in.3t': ['شاگردِ «استاد تا»', 'Master Ta’s Apprentice'], 'in.3': ['تو شاگردِ «استاد تا» هستی. هواپیمای کاغذی‌ات را بردار تا گرانش را با هم یاد بگیریم.', 'You are Master Ta’s apprentice. Grab your paper plane and let us learn gravity together.'], 'in.go': ['برویم!', 'Let’s go!'],
    'h.continue': ['ادامه‌ی سفر', 'Continue journey'], 'h.done': ['همه‌ی مأموریت‌ها را تمام کردی! 🎉', 'You finished every mission! 🎉'], 'h.doneSub': ['حالا ساندباکس، چالش روزانه و بی‌پایان منتظرت‌اند.', 'Sandbox, the daily challenge and Endless await.'],
    'h.hello': ['سلام، {n}!', 'Hi, {n}!'], 'h.daily': ['چالش امروز', "Today's challenge"], 'h.dailyGo': ['آماده‌ی پرواز', 'Ready to fly'], 'h.dailyDone': ['انجام شد ✔', 'Done ✔'], 'h.quests': ['وظایف', 'Quests'],
    'h.cal': ['جایزه‌ی روزانه', 'Daily reward'], 'h.calClaim': ['آماده‌ی دریافت!', 'Ready to claim!'], 'h.calDone': ['امروز گرفتی', 'Claimed today'], 'h.work': ['کارگاه', 'Workshop'], 'h.workSub': ['ارتقا و ابزار', 'Upgrades'], 'h.workCan': ['{n} ارتقا قابل خرید', '{n} affordable'],
    'h.endless': ['بی‌پایان', 'Endless'], 'h.endlessSub': ['تا کجا می‌روی؟', 'How far can you go?'], 'h.endlessLock': ['با پایان مأموریت ۱‑۸ باز می‌شود', 'Unlocks after mission 1‑8'], 'h.box': ['جعبه‌ی موزیکال', 'Music Box'], 'h.boxSub': ['کیهان را بنواز', 'Play the cosmos'],
    'h.streak': ['{n} روز پیاپی', '{n}-day streak'], 'h.shield': ['سپر: {n}', 'Shield: {n}'], 'h.next': ['بعدی چیست؟', "What's next?"], 'h.rank': ['رتبه‌ی {r} · {t}', 'Rank {r} · {t}'], 'h.event': ['رویداد امروز', "Today's event"],
    'h.tapLogo': ['«استاد تا» لبخند زد! 🎁', 'Master Ta smiled! 🎁'], 'h.news': ['چه‌خبر؟', "What's new"],
    'j.title': ['سفر', 'Journey'], 'j.world': ['دنیای {n}', 'World {n}'], 'j.progress': ['{c} از {t} · ★ {s}/{m}', '{c} of {t} · ★ {s}/{m}'], 'j.need': ['برای باز شدن {n} ستاره لازم است (داری {h})', 'Needs {n} stars to unlock (you have {h})'],
    'j.prevFirst': ['اول مأموریت قبلی را تمام کن', 'Finish the previous mission first'], 'j.go': ['پرواز', 'Fly'], 'j.shots': ['{n} پرتاب', '{n} launches'], 'j.preview': ['پیش‌نمایش {n} ثانیه', '{n}s preview'], 'j.best': ['بهترین: {n} پرتاب', 'Best: {n} launches'],
    'j.goal1': ['کامل کردن مأموریت', 'Complete the mission'], 'j.goal2d': ['جمع‌کردن همه‌ی ستاره‌ریزه‌ها', 'Collect all the stardust'], 'j.goal2s': ['پایان با حداکثر ۳ پرتاب', 'Finish within 3 launches'], 'j.goal3': ['پایان با حداکثر ۲ پرتاب', 'Finish within 2 launches'],
    'j.hazards': ['در این مأموریت', 'In this mission'], 'j.boss': ['لحظه‌ی اوج: جایزه دوبرابر', 'Showdown: double rewards'], 'j.reward': ['جایزه تا ✨ {n}', 'Up to ✨ {n}']
  });
})(typeof window !== 'undefined' ? window : globalThis);
