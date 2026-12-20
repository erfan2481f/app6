/* اوربیگامی — home.js : صفحه‌ی خانه (ادامه‌ی سفر، رویداد، میانبرها، پیشنهاد بعدی، ایستراگ) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, RL = ORB.rules, C = ORB.content, h = ui.h, bus = ORB.bus;

  I.add({
    'h.guest': ['خلبانِ کاغذی', 'Paper pilot'], 'h.lockedNext': ['دنیای {w} قفل است', 'World {w} is locked'], 'h.lockedHow': ['{n} ستاره‌ی دیگر لازم داری؛ مأموریت‌های قبلی را با ستاره‌ی بیشتر تکرار کن.', 'You need {n} more stars — replay earlier missions for extra stars.'],
    'h.openJourney': ['نقشه‌ی سفر', 'Open the map'], 'sg.cal': ['جایزه‌ی روزانه‌ات را بگیر', 'Claim your daily reward'], 'sg.daily': ['چالش امروز را امتحان کن', "Try today's challenge"], 'sg.quest': ['یک وظیفه آماده‌ی دریافت است', 'A quest is ready to claim'],
    'sg.work': ['می‌توانی «{n}» را ارتقا بدهی', 'You can upgrade “{n}”'], 'sg.next': ['مأموریت بعدی: دنیای {w} · شماره‌ی {i}', 'Next: World {w} · Mission {i}'], 'sg.stars': ['برای باز کردن دنیای {w} ({n} ستاره‌ی دیگر لازم داری)', 'Unlock World {w} ({n} more stars needed)'],
    'sg.pack': ['یک بسته‌ی کاغذی بخر و آلبوم را پر کن', 'Open a paper pack to fill your album'], 'sg.sandbox': ['در ساندباکس منظومه‌ی خودت را بساز', 'Build your own system in the sandbox'], 'sg.ach': ['یک دستاورد آماده‌ی دریافت است', 'An achievement is ready to claim'],
    'h.dailyLock': ['پس از مأموریت ۱‑۴ باز می‌شود', 'Unlocks after mission 1‑4'],
    'h.missionN': ['مأموریت {n}', 'Mission {n}'],
    'egg.logo': ['«استاد تا» لبخند زد! +۳۰ ✨', 'Master Ta smiled! +30 ✨'], 'egg.sun': ['خورشید برایت چشمک زد! +۱ 💎', 'The sun winked at you! +1 💎'], 'egg.again': ['«استاد تا» باز هم لبخند زد 🙂', 'Master Ta smiled again 🙂']
  });

  /* ---------- لوگوی متحرک (مشترک با صفحه‌ی آغاز) ---------- */
  ORB.logoArt = function () {
    return h('div', { class: 'logo-art' }, h('div', { class: 'orb-ring' }), h('div', { class: 'sun' }, '☀️'), h('div', { class: 'spin' }, h('div', { class: 'plane' }, '✈️')));
  };

  function egg(id, give) {
    const fl = ORB.store.state.flags;
    if (!fl.egg[id]) {
      fl.egg[id] = 1; give(); ORB.store.touch(); A.sfx('unlock'); U.vib('win');
      const c = ui.center(ui.$('.hero') || document.body); ui.confetti(c[0], c[1], 26);
    } else ui.toast(I.t('egg.again'), { icon: '🙂' });
  }

  /** چالش روزانه پس از مأموریت ۱‑۴ باز می‌شود (هم‌راستا با leagueui) */
  function dailyOpen() { return RL.cleared(1, 4) > 0 || RL.totalCleared() >= 4; }

  /* ---------- پیشنهادها ---------- */
  function suggestions() {
    const st = ORB.store.state, out = [], nx = RL.nextMission();
    if (ORB.daily && ORB.daily.canClaim()) out.push({ ic: '📅', t: I.t('sg.cal'), go: () => ORB.daily.openCalendar() });
    if (ORB.quests && ORB.quests.claimable() > 0) out.push({ ic: '📜', t: I.t('sg.quest'), go: () => ui.go('quests') });
    if (ORB.achievements && ORB.achievements.claimable() > 0) out.push({ ic: '🏆', t: I.t('sg.ach'), go: () => ui.go('achievements') });
    if (ORB.league && dailyOpen() && !(st.chal.days[ORB.cal.day()])) out.push({ ic: '🏆', t: I.t('sg.daily'), go: () => ui.go('daily') });
    if (nx && !nx.locked) out.push({ ic: '🗺️', t: I.t('sg.next', { w: I.n(nx.w), i: I.n(nx.i) }), go: () => ORB.play.startCamp(nx.w, nx.i) });
    else if (nx) out.push({ ic: '🔒', t: I.t('sg.stars', { w: I.n(nx.w), n: I.n(nx.need - nx.have) }), go: () => ui.go('journey') });
    const WK = ORB.workshop; let best = null;
    WK.NODES.forEach(n => { const c = WK.nextCost(n.id); if (c != null && c <= st.wallet.stardust && (!best || c < best.c)) best = { n, c }; });
    if (best) out.push({ ic: '🛠️', t: I.t('sg.work', { n: I.L(best.n) }), go: () => ui.go('workshop') });
    if (st.wallet.stardust >= 120 && st.stats.packs === 0) out.push({ ic: '📦', t: I.t('sg.pack'), go: () => ui.go('shop') });
    if (st.stats.sandSec === 0 && RL.totalCleared() >= 4) out.push({ ic: '🔭', t: I.t('sg.sandbox'), go: () => ui.go('sandbox') });
    return out.slice(0, 3);
  }

  /* ---------- ساخت صفحه ---------- */
  function tile(ic, title, sub, go, o) {
    o = o || {};
    const t = h('div', { class: 'card stitch link tile' + (o.lock ? ' lock' : ''), id: o.id, on: { click: go } }, h('span', { class: 'ic' }, ic), h('b', {}, title), h('span', { class: 's' }, sub));
    if (o.badge) t.appendChild(h('span', { class: 'badge' }, o.badge === true ? '!' : I.n(o.badge)));
    return t;
  }

  function build() {
    const st = ORB.store.state, rk = RL.rankNow(), av = C.avatarById(st.profile.avatar);
    const sc = h('div', { class: 'scroll', id: 'hm-scroll' });
    sc.appendChild(h('div', { class: 'row', style: { padding: '4px 0 6px' } },
      h('button', { class: 'avatar tap', id: 'hm-avatar', 'aria-label': I.t('mo.profile'), on: { click: () => ui.go('profile') } }, av.ic),
      h('div', { class: 'grow', style: { lineHeight: 1.4, minWidth: 0 } }, h('div', { class: 'ellipsis', style: { fontWeight: 900 } }, st.profile.name || I.t('h.guest')), h('div', { class: 'sub ellipsis' }, I.t('h.rank', { r: I.n(rk.r), t: I.L(RL.title(rk.r)) }))),
      ui.curBar()));
    /* قهرمان: لوگو با ایستراگ‌ها */
    const art = ORB.logoArt();
    const hero = h('div', { class: 'hero' }, art, h('div', { class: 'h1 logo-title' }, I.t('app.name')));
    let taps = 0, tapT = 0, holdT = 0;
    hero.addEventListener('pointerdown', e => {
      const now = Date.now(); if (now - tapT > 900) taps = 0; tapT = now; taps++; ORB.store.stat('logoTaps');
      if (taps >= 7) { taps = 0; egg('logo', () => { ORB.store.addStardust(30, 'egg'); ui.toast(I.t('egg.logo'), { icon: '🎁', kind: 'gold' }); }); }
      const sun = e.target.closest && e.target.closest('.sun');
      if (sun) holdT = setTimeout(() => egg('sun', () => { ORB.store.addCrystals(1, 'egg'); ui.toast(I.t('egg.sun'), { icon: '☀️', kind: 'gold' }); }), 1200);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hero.addEventListener(ev, () => clearTimeout(holdT)));
    sc.appendChild(hero);

    /* ادامه‌ی سفر */
    const nx = RL.nextMission();
    if (nx && !nx.locked) {
      const m = RL.campMission(nx.w, nx.i), wd = C.worlds[nx.w - 1], ty = C.types[m.type];
      sc.appendChild(h('div', { class: 'card next-card stitch link', id: 'hm-next', on: { click: () => ORB.play.startCamp(nx.w, nx.i) } },
        h('div', { class: 'wi' }, wd.ic), h('div', { class: 'meta' }, h('b', {}, I.t('h.continue')), h('span', {}, I.t('j.world', { n: I.n(nx.w) }) + ' · ' + I.t('h.missionN', { n: I.n(nx.i) })), h('span', {}, ty.ic + ' ' + I.L(ty))),
        h('button', { class: 'btn btn-terra' }, I.t('c.play') + ' ' + (I.rtl ? '◀' : '▶'))));
    } else if (nx) {
      sc.appendChild(h('div', { class: 'card next-card stitch link', id: 'hm-next', on: { click: () => ui.go('journey') } },
        h('div', { class: 'wi' }, '🔒'), h('div', { class: 'meta' }, h('b', {}, I.t('h.lockedNext', { w: I.n(nx.w) })), h('span', {}, I.t('h.lockedHow', { n: I.n(nx.need - nx.have) }))), h('button', { class: 'btn btn-sm btn-terra' }, I.t('h.openJourney'))));
    } else {
      sc.appendChild(h('div', { class: 'card next-card stitch', id: 'hm-next' }, h('div', { class: 'wi' }, '🎉'), h('div', { class: 'meta' }, h('b', {}, I.t('h.done')), h('span', {}, I.t('h.doneSub')))));
    }

    /* رویداد روز */
    const ev = ORB.cal.event();
    sc.appendChild(h('div', { class: 'card event mt14', id: 'hm-event' }, h('span', { class: 'ic' }, ev.icon), h('div', { class: 'grow', style: { lineHeight: 1.5 } }, h('b', {}, I.L({ fa: ev.fa, en: ev.en })), h('div', { class: 'sub' }, I.L({ fa: ev.dfa, en: ev.den })))));

    /* پیشنهادهای بعدی */
    const sg = suggestions();
    if (sg.length) {
      sc.appendChild(h('div', { class: 'sect-title' }, '🧭 ' + I.t('h.next')));
      sc.appendChild(h('div', { class: 'list', id: 'hm-sug' }, sg.map(s => h('div', { class: 'item link tap', style: { cursor: 'pointer' }, on: { click: s.go } }, h('div', { class: 'ic' }, s.ic), h('div', { class: 'meta' }, h('b', {}, s.t)), h('span', { style: { fontSize: '1.3rem' } }, I.rtl ? '◀' : '▶')))));
    }

    /* میانبرها */
    const dOpen = dailyOpen(), endUnlocked = RL.cleared(1, 8), dayDone = st.chal.days[ORB.cal.day()], qn = ORB.quests ? ORB.quests.summary() : null;
    const WK = ORB.workshop; let afford = 0; WK.NODES.forEach(n => { const c = WK.nextCost(n.id); if (c != null && c <= st.wallet.stardust) afford++; });
    const calReady = ORB.daily && ORB.daily.canClaim();
    sc.appendChild(h('div', { class: 'sect-title' }, '⚡ ' + I.t('h.daily')));
    sc.appendChild(h('div', { class: 'grid2', id: 'hm-tiles' },
      tile('🏆', I.t('h.daily'), !dOpen ? I.t('h.dailyLock') : dayDone ? I.t('h.dailyDone') : I.t('h.dailyGo'), () => ui.go('daily'), { id: 'hm-daily', badge: dOpen && !dayDone, lock: !dOpen }),
      tile('📜', I.t('h.quests'), qn ? I.n(qn.done) + '/' + I.n(qn.total) : '', () => ui.go('quests'), { id: 'hm-quests', badge: qn && qn.claim > 0 ? qn.claim : false }),
      tile('📅', I.t('h.cal'), calReady ? I.t('h.calClaim') : I.t('h.calDone'), () => ORB.daily.openCalendar(), { id: 'hm-cal', badge: calReady }),
      tile('🛠️', I.t('h.work'), afford ? I.t('h.workCan', { n: I.n(afford) }) : I.t('h.workSub'), () => ui.go('workshop'), { id: 'hm-work', badge: afford > 0 }),
      tile('🌠', I.t('h.endless'), endUnlocked ? (st.endless.best ? I.t('e.rec', { n: I.n(st.endless.best) }) : I.t('h.endlessSub')) : I.t('h.endlessLock'), () => { if (endUnlocked) ORB.play.startEndless(); else ui.toast(I.t('h.endlessLock'), { icon: '🔒' }); }, { id: 'hm-endless', lock: !endUnlocked }),
      tile('🎶', I.t('h.box'), I.t('h.boxSub'), () => ui.go('musicbox'), { id: 'hm-box' })));

    /* رصدخانه‌ی آفلاین (پس از آموزش) */
    if (st.flags.tutorial && ORB.dailyUI) sc.appendChild(ORB.dailyUI.obsCard());

    /* استریک و رتبه */
    const cs = st.cal;
    sc.appendChild(h('div', { class: 'card dark stitch mt14 streak', id: 'hm-streak' }, h('span', { class: 'flame' }, '🔥'), h('div', { class: 'grow' }, h('div', {}, I.t('h.streak', { n: I.n(cs.streak || 0) })), h('div', { class: 'sub' }, '🛡️ ' + I.t('h.shield', { n: I.n(st.inv.shield) })))));
    sc.appendChild(h('div', { class: 'card dark mt14' }, h('div', { class: 'rankrow' }, h('span', {}, I.t('h.rank', { r: I.n(rk.r), t: I.L(RL.title(rk.r)) })), h('span', { class: 'num' }, rk.hi ? I.n(rk.into) + '/' + I.n(rk.span) : '✓')), ui.bar(rk.p, 'teal')));
    sc.appendChild(h('div', { class: 'center mt14' }, h('button', { class: 'btn btn-ghost btn-sm', id: 'hm-news', on: { click: () => ORB.news && ORB.news.open() } }, '📣 ' + I.t('h.news'))));
    return h('div', {}, sc);
  }

  function enter() { if (ORB.audio.ready) ORB.audio.musicMode('menu'); ORB.audio.setTempo(84); }
  function leave() { /* subs به‌صورت خودکار حذف می‌شوند */ }
  ui.register('home', { nav: 'home', build, enter, leave });
})(typeof window !== 'undefined' ? window : globalThis);
