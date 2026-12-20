/* اوربیگامی — profileui.js : پروفایل و آمار، منوی «بیشتر»، «چه‌خبر؟»، درباره، رازهای نام */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, RL = ORB.rules, C = ORB.content, h = ui.h;
  const S = () => ORB.store.state;

  I.add({
    'pf.title': ['پروفایل', 'Profile'], 'pf.name': ['نام', 'Name'], 'pf.nameP': ['نامت را بنویس', 'Your name'], 'pf.since': ['از {d} همراه ماست', 'With us since {d}'], 'pf.avatar': ['انتخاب آواتار', 'Choose avatar'],
    'pf.stats': ['آمار', 'Stats'], 'pf.share': ['اشتراک‌گذاری پروفایل', 'Share profile'], 'pf.shop': ['در فروشگاه', 'In the shop'], 'pf.rank': ['رتبه‌ی {r} · {t}', 'Rank {r} · {t}'], 'pf.xp': ['{a} تجربه تا رتبه‌ی بعد', '{a} XP to the next rank'], 'pf.maxrank': ['به بالاترین رتبه رسیده‌ای!', 'Top rank reached!'],
    'sx.stars': ['ستاره‌ها', 'Stars'], 'sx.clears': ['مأموریتِ تمام‌شده', 'Missions cleared'], 'sx.launch': ['پرتاب', 'Launches'], 'sx.dust': ['ستاره‌ریزه', 'Stardust collected'], 'sx.dist': ['بخیه‌ی پرواز', 'Flight stitched'],
    'sx.time': ['زمان بازی', 'Play time'], 'sx.daily': ['چالش روزانه', 'Daily challenges'], 'sx.streak': ['بهترین استریک', 'Best streak'], 'sx.endless': ['بهترین موجِ بی‌پایان', 'Best Endless wave'], 'sx.album': ['کارتِ آلبوم', 'Album cards'],
    'sx.ach': ['پله‌ی دستاورد', 'Achievement tiers'], 'sx.work': ['سطحِ کارگاه', 'Workshop levels'], 'sx.nova': ['ابرنواختر', 'Supernovae'], 'sx.notes': ['نتِ نواخته', 'Notes played'], 'sx.life': ['✨ درآمدِ کل', '✨ lifetime earned'],
    'sx.perfect': ['اولین‌پرتابی‌ها', 'First-launch hits'], 'sx.s3': ['سه‌ستاره‌ها', 'Three-star clears'],
    'mo.title': ['بیشتر', 'More'], 'mo.achv': ['دستاوردها', 'Achievements'], 'mo.quests': ['وظایف', 'Quests'], 'mo.league': ['چالش روزانه و لیگ', 'Daily challenge & league'], 'mo.shop': ['فروشگاه', 'Shop'], 'mo.work': ['کارگاه', 'Workshop'],
    'mo.box': ['جعبه‌ی موزیکال', 'Music Box'], 'mo.sand': ['ساندباکسِ گرانش', 'Gravity Sandbox'], 'mo.profile': ['پروفایل و آمار', 'Profile & stats'], 'mo.settings': ['تنظیمات', 'Settings'], 'mo.news': ['چه‌خبر؟', "What's new"],
    'mo.about': ['درباره و حریم خصوصی', 'About & privacy'], 'mo.cal': ['جایزه‌ی روزانه', 'Daily reward'], 'mo.album': ['آلبوم', 'Album'],
    'nw.title': ['چه‌خبر؟', "What's new"], 'nw.ver': ['نسخه‌ی ۱٫۰ — شروعِ ماجرا', 'Version 1.0 — the beginning'], 'nw.ok': ['برویم!', "Let's go!"],
    'ab.title': ['درباره‌ی اوربیگامی', 'About Orbigami'], 'ab.body': ['اوربیگامی بازیِ پرتابِ پروب‌های کاغذی میانِ گرانشِ اجرام است. همه‌چیز کاملاً آفلاین روی دستگاهِ خودت اجرا می‌شود: بدون اینترنت، بدون حساب کاربری، بدون تبلیغ و بدون جمع‌آوریِ هیچ داده‌ای. ستاره‌ریزه‌ها (✨) و بلورها (💎) را فقط با بازی کردن به دست می‌آوری.', 'Orbigami is a game of launching paper probes through gravity. Everything runs fully offline on your device: no internet, no accounts, no ads and no data collection. Stardust (✨) and crystals (💎) are earned only by playing.'],
    'ab.rivals': ['رقیبانِ لیگ «کاغذی» و شبیه‌سازی‌شده‌اند و همه چیز روی خودِ دستگاه می‌گذرد.', 'League rivals are simulated “paper” opponents — everything stays on your device.'],
    'ab.pro': ['بخشِ PRO: ساختارش آماده است ولی هنوز در دسترس نیست؛ بازیِ کامل رایگان است.', 'PRO: the structure is in place but not available yet; the full game is free.'], 'ab.credit': ['ساخته‌شده با ❤️ و کاغذ', 'Made with ❤️ and paper'],
    'egg.newton': ['سیب افتاد! 🍎 گرانش کار می‌کند.', 'An apple falls! 🍎 Gravity works.'], 'egg.kepler': ['قانونِ سوم: T² ∝ a³ — مدارِ دورتر، سالِ بلندتر. 🪐', 'Third law: T² ∝ a³ — wider orbit, longer year. 🪐'],
    'egg.biruni': ['بیرونی با اندازه‌گیریِ ارتفاعِ یک کوه شعاعِ زمین را سنجید. ⛰️', 'Biruni measured Earth by measuring a mountain. ⛰️'], 'egg.ta': ['«استاد تا» می‌گوید: «هر کاغذی که خوب تا شود، پرواز می‌کند.» ✈️', 'Master Ta says: “Any paper folded well will fly.” ✈️']
  });

  /* ---------- رازهای نام ---------- */
  const norm = s => String(s || '').toLowerCase().replace(/[‌\s_\-.]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  const NAME_EGGS = { newton: ['newton', 'نیوتن', 'نیوتون'], kepler: ['kepler', 'کپلر', 'کپلر'], biruni: ['biruni', 'بیرونی', 'ابوریحان', 'ابوریحانبیرونی'], ta: ['استادتا', 'mastercta', 'masterta', 'ostadta'] };
  function nameEgg(name) {
    const n = norm(name), fl = S().flags; fl.egg = fl.egg || {};
    for (const id in NAME_EGGS) {
      if (NAME_EGGS[id].indexOf(n) < 0) continue;
      const first = !fl.egg[id]; ui.toast(I.t('egg.' + (id === 'ta' ? 'ta' : id)), { icon: '🥚', kind: 'gold', ms: 3200 }); A.sfx('unlock');
      if (first) {
        fl.egg[id] = 1; const st = ORB.store;
        if (id === 'newton') st.addStardust(25, 'egg'); else if (id === 'kepler') S().inv.hint += 1; else if (id === 'biruni') st.addCrystals(1, 'egg'); else st.addStardust(50, 'egg');
        st.touch(); if (ORB.achievements) ORB.achievements.check();
      }
      return id;
    }
    return null;
  }
  ORB.nameEgg = nameEgg;

  /* ---------- پروفایل ---------- */
  function fmtTime(sec) { const m = Math.floor(sec / 60); return m < 60 ? I.n(m) + (I.lang === 'en' ? ' min' : ' دقیقه') : I.n(Math.floor(m / 60)) + (I.lang === 'en' ? ' h ' : ' ساعت ') + I.n(m % 60) + (I.lang === 'en' ? ' m' : ' دقیقه'); }
  function statsList() {
    const st = S().stats, E = I.lang === 'en';
    return [
      ['⭐', I.n(RL.totalStars()) + ' / ' + I.n(240), 'sx.stars'], ['🎯', I.n(RL.totalCleared()) + ' / ' + I.n(80), 'sx.clears'], ['🚀', I.n(st.launches), 'sx.launch'], ['✨', I.n(st.dust), 'sx.dust'],
      ['🧵', I.n(st.dist), 'sx.dist'], ['⏳', fmtTime(st.playSec), 'sx.time'], ['🌟', I.n(st.stars3), 'sx.s3'], ['🏹', I.n(st.perfects), 'sx.perfect'],
      ['🏆', I.n(st.daily), 'sx.daily'], ['🔥', I.n(S().cal.best || 0), 'sx.streak'], ['🌠', I.n(S().endless.best || 0), 'sx.endless'], ['🃏', I.n(ORB.album.unique()) + ' / ' + I.n(ORB.album.total()), 'sx.album'],
      ['🏅', I.n(ORB.achievements.unlocked()) + ' / ' + I.n(ORB.achievements.total()), 'sx.ach'], ['🛠️', I.n(ORB.workshop.owned()) + ' / ' + I.n(ORB.workshop.totalLevels()), 'sx.work'], ['🎆', I.n(st.supernovas), 'sx.nova'], ['🎶', I.n(st.notes), 'sx.notes'],
      ['💰', I.n(S().life.stardust), 'sx.life']
    ].map(x => ({ ic: x[0], v: x[1], l: x[2] })).concat(E ? [] : []);
  }
  function avatarPicker(after) {
    const cur = S().profile.avatar; let modal;
    const grid = h('div', { class: 'grid4', id: 'av-grid' });
    C.avatars.forEach(a => {
      const owned = S().owned.avatar.indexOf(a.id) >= 0, locked = !owned;
      const b = h('button', { class: 'avatar-opt' + (a.id === cur ? ' on' : '') + (locked ? ' lock' : ''), id: 'av-' + a.id, 'aria-label': I.L(a), on: { click: () => {
        if (owned) { S().profile.avatar = a.id; ORB.store.touch(); A.sfx('unlock'); modal.close(true); after(); return; }
        modal.close(true); A.sfx('ui_tap'); if (a.pro) ui.alert('🦋 ' + I.t('sh.proT'), I.t('sh.proB')); else ui.go('shop', { tab: 'look' });
      } } }, h('span', { class: 'e' }, a.ic), locked ? h('i', { class: 'lk' }, a.pro ? 'PRO' : '🔒') : null);
      grid.appendChild(b);
    });
    modal = ui.modal({ el: h('div', {}, h('div', { class: 'h2 center' }, I.t('pf.avatar')), grid, h('div', { class: 'sub center mt8' }, I.t('pf.shop') + ' ✨')) });
  }
  function buildProfile() {
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'pf-scroll' });
    el.append(ui.topbar(I.t('pf.title'), { right: ui.curBar() }), body);
    function render() {
      body.innerHTML = ''; const pr = S().profile, rk = RL.rankNow(), av = C.avatarById(pr.avatar);
      const input = h('input', { class: 'field', id: 'pf-name', maxlength: 16, placeholder: I.t('pf.nameP'), value: pr.name || '', 'aria-label': I.t('pf.name'), on: { change: e => {
        pr.name = e.target.value.trim().slice(0, 16); ORB.store.touch(); nameEgg(pr.name); } } });
      body.appendChild(h('div', { class: 'card stitch center' }, h('button', { class: 'avatar xl', id: 'pf-avatar', 'aria-label': I.t('pf.avatar'), on: { click: () => avatarPicker(render) } }, av.ic), h('div', { class: 'sub', style: { margin: '4px 0 8px' } }, '✏️ ' + I.t('pf.avatar')), input,
        h('div', { class: 'mt14', style: { fontWeight: 900 } }, I.t('pf.rank', { r: I.n(rk.r), t: I.L(RL.title(rk.r)) })), ui.bar(rk.p, 'teal'), h('div', { class: 'sub' }, rk.hi ? I.t('pf.xp', { a: I.n(rk.hi - S().xp) }) : I.t('pf.maxrank')),
        h('div', { class: 'sub', style: { marginTop: '6px' } }, I.t('pf.since', { d: I.dateStr(U.dayIndex(S().created || ORB.cal.now())) }))));
      body.appendChild(h('div', { class: 'sect-title' }, '📊 ' + I.t('pf.stats')));
      body.appendChild(h('div', { class: 'grid2 statgrid', id: 'pf-stats' }, statsList().map(s => h('div', { class: 'card stat' }, h('span', { class: 'ic' }, s.ic), h('b', { class: 'num' }, s.v), h('span', { class: 's' }, I.t(s.l))))));
      if (ORB.share) body.appendChild(h('div', { class: 'actions' }, h('button', { class: 'btn btn-sky', id: 'pf-share', on: { click: () => ORB.share.profile() } }, '📤 ' + I.t('pf.share'))));
    }
    render();
    return el;
  }
  ui.register('profile', { build: buildProfile });

  /* ---------- چه‌خبر؟ ---------- */
  const NEWS_VER = 1;
  const NEWS = [
    ['🗺️', 'پنج دنیا، هشتاد مأموریت', '80 missions across 5 worlds'], ['🪟', '«پنجره‌ی پرتاب»: اجرام قبل از پرتاب هم می‌چرخند؛ زمان‌بندی کن!', 'The “launch window”: bodies move before you launch — time it!'],
    ['🔭', 'ساندباکسِ گرانش با ۹ سناریو و ۱۰ آزمایش', 'Gravity Sandbox with 9 presets and 10 experiments'], ['🎶', 'جعبه‌ی موزیکالِ مداری با ۵ مقام؛ ضبط و اشتراک‌گذاری', 'Orbital Music Box with 5 scales, recording and sharing'],
    ['🃏', 'آلبومِ ۴۸ کارتی از کیهان و ستاره‌شناسانِ ما', 'A 48-card album of the cosmos and our stargazers'], ['🏆', 'دستاوردها، وظایفِ روزانه/هفتگی و لیگِ کاغذی', 'Achievements, daily/weekly quests and the paper league'],
    ['📅', 'جایزه‌ی ۷روزه، استریک با سپر و رصدخانه‌ی آفلاین', '7-day rewards, streak shields and the offline observatory'], ['🥚', 'چند رازِ پنهان هم هست… نام‌ها را امتحان کن!', 'A few secrets are hidden… try some names!']
  ];
  const news = ORB.news = { unseen: () => S().news < NEWS_VER, mark: () => { S().news = NEWS_VER; ORB.store.touch(); if (ORB.dots) ORB.dots.update(); },
    open() {
      news.mark(); let modal;
      modal = ui.modal({ el: h('div', {}, h('div', { class: 'h2 center' }, '📣 ' + I.t('nw.title')), h('div', { class: 'sub center' }, I.t('nw.ver')), h('div', { class: 'list mt14', id: 'nw-list' }, NEWS.map(n => h('div', { class: 'item' }, h('div', { class: 'ic' }, n[0]), h('div', { class: 'meta' }, h('span', { style: { color: 'var(--ink)', fontWeight: 800 } }, I.L([n[1], n[2]]))))) ),
        h('div', { class: 'actions' }, h('button', { class: 'btn btn-teal', id: 'nw-ok', on: { click: () => modal.close() } }, I.t('nw.ok')))) });
    } };

  function openAbout() {
    ui.modal({ el: h('div', {}, h('div', { class: 'h2 center' }, 'ℹ️ ' + I.t('ab.title')), h('div', { class: 'logo-art', style: { margin: '10px auto', transform: 'scale(.7)' } }, ORB.logoArt ? ORB.logoArt().firstChild : null),
      h('div', { style: { lineHeight: 1.9, fontWeight: 700, marginTop: '6px' } }, I.t('ab.body')), h('div', { class: 'sub mt8' }, '🏁 ' + I.t('ab.rivals')), h('div', { class: 'sub mt8' }, '🦋 ' + I.t('ab.pro')), h('div', { class: 'sub center mt14' }, I.t('ab.credit'))) });
  }

  /* ---------- منوی بیشتر ---------- */
  function buildMore() {
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'mo-scroll' });
    el.append(ui.topbar(I.t('mo.title'), { back: false, right: ui.curBar() }), body);
    const pr = S().profile, rk = RL.rankNow(), av = C.avatarById(pr.avatar);
    body.appendChild(h('button', { class: 'card link stitch row', id: 'mo-profile', style: { width: '100%', textAlign: 'start' }, on: { click: () => ui.go('profile') } }, h('span', { class: 'avatar' }, av.ic),
      h('div', { class: 'grow' }, h('b', {}, pr.name || I.t('c.player')), h('div', { class: 'sub' }, I.t('pf.rank', { r: I.n(rk.r), t: I.L(RL.title(rk.r)) }))), h('span', {}, '›')));
    const badge = n => (n > 0 ? h('span', { class: 'badge' }, I.n(n)) : null);
    const q = ORB.quests ? ORB.quests.claimable() : 0, ac = ORB.achievements ? ORB.achievements.claimable() : 0, lg = ORB.league ? ORB.league.claimable() : 0, cal = ORB.daily && ORB.daily.canClaim() ? 1 : 0, alb = ORB.album ? ORB.album.claimable() + ORB.album.freshCount() : 0;
    const rows = [
      ['mo-cal', '📅', 'mo.cal', cal, () => ORB.daily.openCalendar()], ['mo-quests', '📜', 'mo.quests', q, () => ui.go('quests')], ['mo-achv', '🏆', 'mo.achv', ac, () => ui.go('achievements')], ['mo-league', '🥇', 'mo.league', lg, () => ui.go('daily')],
      ['mo-shop', '🛍️', 'mo.shop', 0, () => ui.go('shop')], ['mo-work', '🛠️', 'mo.work', 0, () => ui.go('workshop')], ['mo-album', '📖', 'mo.album', alb, () => ui.go('album')], ['mo-sand', '🔭', 'mo.sand', 0, () => ui.go('sandbox')], ['mo-box', '🎶', 'mo.box', 0, () => ui.go('musicbox')],
      ['mo-settings', '⚙️', 'mo.settings', 0, () => ui.go('settings')], ['mo-news', '📣', 'mo.news', news.unseen() ? 1 : 0, () => news.open()], ['mo-about', 'ℹ️', 'mo.about', 0, openAbout]
    ];
    body.appendChild(h('div', { class: 'list mt14', id: 'mo-list' }, rows.map(r => h('button', { class: 'item link', id: r[0], on: { click: () => { A.sfx('ui_tap'); r[4](); } } }, h('div', { class: 'ic' }, r[1]), h('div', { class: 'meta' }, h('b', {}, I.t(r[2]))), badge(r[3]), h('span', { class: 'chev' }, I.rtl ? '‹' : '›')))));
    return el;
  }
  ui.register('more', { nav: 'more', build: buildMore });
  ORB.profileUI = { openAbout, nameEgg };
})(typeof window !== 'undefined' ? window : globalThis);
