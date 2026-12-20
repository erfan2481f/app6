/* اوربیگامی — dailyui.js : تقویم جایزه‌ی ۷ روزه، اعلانِ استریک، کارتِ رصدخانه */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, D = ORB.daily, h = ui.h;
  const UI = {};

  I.add({
    'cal.title': ['جایزه‌ی روزانه', 'Daily reward'], 'cal.day': ['روز {n}', 'Day {n}'], 'cal.streak': ['{n} روز پیاپی', '{n}-day streak'], 'cal.best': ['بهترین: {n}', 'Best: {n}'],
    'cal.shield': ['سپر: {n}', 'Shield: {n}'], 'cal.shieldTip': ['اگر یک روز را از دست بدهی، سپر استریکت را نگه می‌دارد.', 'If you miss a day, a shield keeps your streak alive.'],
    'cal.claim': ['دریافت جایزه‌ی امروز', "Claim today's reward"], 'cal.later': ['فردا برگرد؛ بعدی تا {t}', 'Come back tomorrow — next in {t}'], 'cal.loyal': ['ضریب وفاداری: ✨ ×{n}', 'Loyalty bonus: ✨ ×{n}'],
    'cal.got': ['جایزه‌ی روز {n}', 'Day {n} reward'], 'cal.saved': ['🛡️ سپر {n} روزِ ازدست‌رفته را جبران کرد و استریکت سالم ماند.', '🛡️ A shield covered {n} missed day(s) — your streak is safe.'],
    'cal.lost': ['استریکِ {n} روزه‌ات از بین رفت؛ از نو شروع می‌کنیم. با سپر می‌توانی دفعه‌ی بعد جلوی این را بگیری.', 'Your {n}-day streak ended. Shields can prevent that next time.'],
    'cal.hint': ['سرنخ', 'Hint'], 'cal.extra': ['پرتاب اضافه', 'Extra launch'], 'cal.pack': ['بسته‌ی ابریشمی', 'Silk pack'],
    'obs.title': ['رصدخانه‌ی تو', 'Your observatory'], 'obs.sub': ['{n} ✨ در غیابت جمع شد', '{n} ✨ gathered while you were away'], 'obs.get': ['برداشت', 'Collect'], 'obs.full': ['پر است!', 'Full!'], 'obs.wait': ['هر ساعت ✨ {n} · سقف {h} ساعت', '✨ {n}/hour · {h}h cap'],
    'obs.got': ['رصدخانه ✨ {n} برایت جمع کرده بود', 'The observatory had gathered ✨ {n} for you']
  });

  function rewIcons(r) {
    const out = [];
    if (r.s) out.push(['✨', I.n(r.s)]); if (r.c) out.push(['💎', I.n(r.c)]); if (r.hint) out.push(['💡', '×' + I.n(r.hint)]); if (r.extra) out.push(['➕', '×' + I.n(r.extra)]); if (r.shield) out.push(['🛡️', '×' + I.n(r.shield)]); if (r.pack) out.push(['🎁', '']);
    return out;
  }
  function fmtT(sec) { return U.pad2(Math.floor(sec / 3600)) + ':' + U.pad2(Math.floor(sec / 60) % 60) + ':' + U.pad2(sec % 60); }

  UI.openCalendar = function (auto) {
    if (auto && !D.canClaim()) return;
    const cs = ORB.store.state.cal, claimed = D.claimedToday(); let modal, tmr = 0;
    const pos = cs.streak % 7, doneCount = claimed && pos === 0 && cs.streak > 0 ? 7 : pos, todayIdx = claimed ? -1 : pos;
    const grid = h('div', { class: 'calgrid', id: 'cal-grid' });
    for (let k = 0; k < 7; k++) {
      const r = D.rewardFor(k, k < doneCount || k === todayIdx ? cs.streak : cs.streak);
      const state = k < doneCount ? 'done' : k === todayIdx ? 'today' : '';
      grid.appendChild(h('div', { class: 'calday ' + state + (k === 6 ? ' big' : ''), id: 'cal-d' + (k + 1) }, h('div', { class: 'dn' }, I.t('cal.day', { n: I.n(k + 1) })),
        h('div', { class: 'ri' }, rewIcons(r).map(x => h('span', {}, x[0] + (x[1] ? ' ' + x[1] : '')))), state === 'done' ? h('div', { class: 'ck' }, '✔') : null));
    }
    const info = h('div', { class: 'row gap6', style: { justifyContent: 'center', flexWrap: 'wrap', margin: '4px 0 10px' } }, h('span', { class: 'chip rose' }, '🔥 ' + I.t('cal.streak', { n: I.n(cs.streak) })), h('span', { class: 'chip' }, '🏅 ' + I.t('cal.best', { n: I.n(cs.best || 0) })), h('span', { class: 'chip sky' }, '🛡️ ' + I.t('cal.shield', { n: I.n(ORB.store.state.inv.shield) })));
    const loyal = D.loyalty(cs.streak);
    const foot = h('div', { class: 'actions' });
    const claimBtn = h('button', { class: 'btn btn-terra btn-lg', id: 'cal-claim', on: { click: doClaim } }, '🎁 ' + I.t('cal.claim'));
    const waitTxt = h('div', { class: 'sub center', id: 'cal-wait', style: { fontWeight: 800 } });
    function tick() { waitTxt.textContent = I.t('cal.later', { t: I.d(fmtT(ORB.cal.secToMidnight())) }); }
    if (claimed) { foot.appendChild(waitTxt); tick(); tmr = setInterval(() => { if (!waitTxt.isConnected) clearInterval(tmr); else tick(); }, 1000); } else foot.appendChild(claimBtn);
    function doClaim() {
      const r = D.claim(); if (!r.ok) return;
      A.sfx('claim'); U.vib('win'); const c = ui.center(claimBtn); ui.confetti(c[0], c[1], 32);
      ui.toast(I.t('cal.got', { n: I.n(r.idx + 1) }) + ': ' + rewIcons(r.rew).map(x => x[0] + (x[1] ? ' ' + x[1] : '')).join('  '), { icon: '🎁', kind: 'gold', ms: 2600 });
      if (r.rew.c) setTimeout(() => A.sfx('gem'), 260);
      modal.close(true); clearInterval(tmr); if (ORB.dots) ORB.dots.update();
      if (r.cards && ORB.albumUI) setTimeout(() => ORB.albumUI.showPack(r.cards, 'rich', () => { if (ORB.dots) ORB.dots.update(); }), 450);
    }
    modal = ui.modal({ onClose: () => clearInterval(tmr), el: h('div', {}, h('div', { class: 'h2 center' }, '📅 ' + I.t('cal.title')), info, grid,
      h('div', { class: 'sub center mt8' }, loyal > 1 ? I.t('cal.loyal', { n: I.n(loyal.toFixed(1)) }) + ' · ' : '', I.t('cal.shieldTip')), foot) });
  };
  D.openCalendar = UI.openCalendar;

  /** اعلانِ نتیجه‌ی استریک (سپر/از دست رفتن) در شروع؛ وعده‌ی بسته‌شدنِ پنجره یا false */
  UI.notice = function () {
    const n = D.takeNotice(); if (!n) return false;
    return ui.alert(n.state === 'saved' ? '🛡️' : '🍂', I.t(n.state === 'saved' ? 'cal.saved' : 'cal.lost', { n: I.n(n.state === 'saved' ? n.n : n.was) }));
  };

  /* ---------- کارتِ رصدخانه (خانه) ---------- */
  UI.obsCard = function () {
    D.obsStart();
    const pend = D.obsPending(), full = D.obsFull(), rate = Math.round(D.obsRate());
    const btn = h('button', { class: 'btn btn-sm ' + (pend >= 1 ? 'btn-teal' : 'off'), id: 'hm-obs-go', on: { click: () => {
      const n = D.obsCollect(); if (!n) return; A.sfx('claim'); U.vib('coin'); const c = ui.center(btn); ui.confetti(c[0], c[1], 16);
      ui.toast(I.t('obs.got', { n: I.n(n) }), { icon: '🔭', kind: 'gold' }); const card = btn.closest('.obscard'); if (card) { card.replaceWith(UI.obsCard()); }
    } } }, '🔭 ' + I.t('obs.get'));
    return h('div', { class: 'card dark stitch mt14 obscard', id: 'hm-obs' }, h('div', { class: 'row' }, h('span', { style: { fontSize: '1.9rem' } }, '🔭'),
      h('div', { class: 'grow' }, h('b', {}, I.t('obs.title') + (full ? ' · ' + I.t('obs.full') : '')), h('div', { class: 'sub' }, pend >= 1 ? I.t('obs.sub', { n: I.n(pend) }) : I.t('obs.wait', { n: I.n(rate), h: I.n(D.OBS_CAP_H) })), ui.bar(D.obsHours() / D.OBS_CAP_H, 'sky')), btn));
  };

  ORB.dailyUI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
