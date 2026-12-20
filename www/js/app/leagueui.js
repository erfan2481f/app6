/* اوربیگامی — leagueui.js : صفحه‌ی «چالش روزانه و لیگ» (جدول روزانه/هفتگی با رقبای کاغذی) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, RL = ORB.rules, LG = ORB.league, C = ORB.content, h = ui.h;
  const S = () => ORB.store.state;
  let tab = 'day';

  I.add({
    'c.player': ['بازیکن', 'Player'],
    'lg.title': ['چالش و لیگ', 'Challenge & league'], 'lg.today': ['امروز', 'Today'], 'lg.week': ['هفته', 'This week'], 'lg.go': ['شروع چالش', 'Start challenge'], 'lg.again': ['بازی دوباره (برای امتیاز بهتر)', 'Play again (beat your score)'],
    'lg.locked': ['چالش روزانه پس از تمام کردنِ مأموریت ۱‑۴ باز می‌شود.', 'The daily challenge unlocks after mission 1‑4.'], 'lg.best': ['امتیاز امروزت: {n}', 'Your score today: {n}'], 'lg.none': ['هنوز بازی نکرده‌ای', "You haven't played yet"],
    'lg.shots': ['{n} پرتاب', '{n} launches'], 'lg.dust': ['{n} ستاره‌ریزه', '{n} stardust'], 'lg.reward': ['جایزه‌ی اولین بار: ✨ تا ۱۸۰ و 💎 تا ۲', 'First-time reward: up to ✨180 and 💎2'],
    'lg.you': ['تو', 'You'], 'lg.rank': ['رتبه‌ی تو: {r} از {n}', 'Your rank: {r} of {n}'], 'lg.leftW': ['تا پایانِ هفته: {t}', 'Week ends in {t}'], 'lg.reset': ['چالش تازه تا {t}', 'New challenge in {t}'],
    'lg.cap': ['رقیب‌ها «کاغذی»اند: شبیه‌سازی‌شده روی همین دستگاه. اینترنتی در کار نیست.', 'Rivals are simulated “paper” opponents on this device — no internet involved.'],
    'lg.last': ['نتیجه‌ی هفته‌ی گذشته', 'Last week'], 'lg.lastR': ['رتبه‌ی {r} از {n} · {p} امتیاز', 'Rank {r} of {n} · {p} pts'], 'lg.claim': ['دریافت جایزه‌ی هفته', 'Claim weekly prize'], 'lg.claimed': ['دریافت شد ✔', 'Claimed ✔'],
    'lg.prizes': ['جایزه‌ها: ۱ → ✨۶۰۰ 💎۶ · ۲–۳ → ✨۴۰۰ 💎۴ · ۴–۱۰ → ✨۲۵۰ 💎۲ · بقیه → ✨۱۲۰', 'Prizes: 1st ✨600 💎6 · 2–3 ✨400 💎4 · 4–10 ✨250 💎2 · others ✨120'], 'lg.empty': ['هنوز کسی بازی نکرده؛ اولین باش!', 'Nobody has played yet — be the first!'],
    'lg.pts': ['امتیاز', 'pts'], 'lg.days': ['{n} روز', '{n} days'], 'lg.mission': ['مأموریتِ امروز', "Today's mission"]
  });
  const hms = s => U.pad2(Math.floor(s / 3600)) + ':' + U.pad2(Math.floor(s / 60) % 60) + ':' + U.pad2(s % 60);
  const medal = r => (r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : I.n(r));

  function boardEl(rows, week) {
    const list = h('div', { class: 'list brd', id: 'lg-board' });
    if (!rows.length) { list.appendChild(h('div', { class: 'sub center' }, I.t('lg.empty'))); return list; }
    const me = LG.myRow(rows), top = rows.slice(0, 10), shown = top.slice();
    if (me && me.rank > 10) shown.push(me);
    shown.forEach((r, i) => {
      if (i === 10) list.appendChild(h('div', { class: 'sub center', style: { margin: '-4px 0' } }, '⋯'));
      const name = r.me ? (S().profile.name || I.t('lg.you')) : I.L([r.fa, r.en]), av = r.me ? C.avatarById(S().profile.avatar).ic : r.av;
      list.appendChild(h('div', { class: 'item brow' + (r.me ? ' me' : '') + (r.rank <= 3 ? ' top' : ''), id: 'lg-r-' + r.id }, h('span', { class: 'rk' }, medal(r.rank)), h('span', { class: 'av' }, av),
        h('div', { class: 'meta' }, h('b', {}, name + (r.me ? ' ⭐' : '')), week ? h('span', {}, I.t('lg.days', { n: I.n(r.n) })) : null), h('span', { class: 'num sc' }, I.n(r.score))));
    });
    return list;
  }

  function build() {
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'lg-scroll' }); let tmr = 0;
    el.append(ui.topbar(I.t('lg.title'), { right: ui.curBar() }), body);
    function render() {
      const keep = body.scrollTop; body.innerHTML = '';
      const day = ORB.cal.day(), unlocked = RL.cleared(1, 4) > 0 || RL.totalCleared() >= 4;
      if (!unlocked) { body.appendChild(h('div', { class: 'card stitch center', id: 'lg-locked' }, h('div', { style: { fontSize: '2.4rem' } }, '🔒'), h('div', { class: 'h2' }, I.t('lg.title')), h('div', { class: 'sub mt8' }, I.t('lg.locked')), h('button', { class: 'btn btn-teal mt14', id: 'lg-tojourney', on: { click: () => ui.go('journey') } }, '🗺️ ' + I.t('c.play')))); return; }
      const m = RL.dailyMission(day), my = S().chal.days[day], t = C.types[m.type] || C.types.reach, ev = ORB.cal.event(day);
      const kinds = []; m.bodies.forEach(b => { if (kinds.indexOf(b.kind) < 0 && C.hazards[b.kind]) kinds.push(b.kind); });
      body.appendChild(h('div', { class: 'card dark stitch', id: 'lg-today' }, h('div', { class: 'sub' }, '📅 ' + I.dateStr(day) + ' · ' + I.t('lg.mission')),
        h('div', { class: 'row', style: { margin: '6px 0' } }, h('span', { style: { fontSize: '2rem' } }, t.ic), h('div', { class: 'grow' }, h('b', { style: { fontSize: '1.1rem' } }, I.L(t)), h('div', { class: 'sub' }, I.lang === 'en' ? t.hen : t.hfa))),
        h('div', { class: 'row gap6', style: { flexWrap: 'wrap' } }, h('span', { class: 'chip' }, '🚀 ' + I.t('lg.shots', { n: I.n(RL.shotsFor(m)) })), (m.obj.dust || []).length ? h('span', { class: 'chip' }, '✨ ' + I.t('lg.dust', { n: I.n(m.obj.dust.length) })) : null,
          kinds.slice(0, 4).map(k => h('span', { class: 'chip' }, I.L(C.hazards[k]))), ev && ev.id !== 'none' ? h('span', { class: 'chip gold' }, ev.icon + ' ' + I.L([ev.fa, ev.en])) : null),
        h('div', { class: 'row mt14', style: { justifyContent: 'space-between' } }, h('div', {}, my && my.n ? [ui.starsRow(my.s, 3), h('div', { class: 'sub' }, I.t('lg.best', { n: I.n(my.sc || 0) }))] : h('div', { class: 'sub' }, I.t('lg.none'))),
          h('button', { class: 'btn btn-terra', id: 'dc-play', on: { click: () => { A.sfx('ui_tap'); ORB.play.startDaily(); } } }, '🚀 ' + (my && my.n ? I.t('lg.again') : I.t('lg.go')))),
        my && my.n ? null : h('div', { class: 'sub mt8' }, I.t('lg.reward')), h('div', { class: 'sub mt8', id: 'lg-reset' }, '')));
      body.appendChild(h('div', { style: { margin: '14px 0 10px' } }, ui.seg([{ v: 'day', t: I.t('lg.today') }, { v: 'week', t: I.t('lg.week') }], tab, v => { tab = v; render(); })));
      if (tab === 'day') {
        const rows = LG.board(day), me = LG.myRow(rows);
        if (me) body.appendChild(h('div', { class: 'chip teal', style: { marginBottom: '8px' }, id: 'lg-rank' }, '🏁 ' + I.t('lg.rank', { r: I.n(me.rank), n: I.n(rows.length) })));
        body.appendChild(boardEl(rows, false));
      } else {
        const w = ORB.cal.week(), rows = LG.weekBoard(w), me = LG.myRow(rows), res = LG.lastResult(), canClaim = LG.claimable() > 0;
        if (res) body.appendChild(h('div', { class: 'card hot stitch', id: 'lg-last', style: { marginBottom: '12px' } }, h('b', {}, '🏆 ' + I.t('lg.last')), h('div', { class: 'sub' }, I.t('lg.lastR', { r: I.n(res.rank), n: I.n(res.total), p: I.n(res.pts) })),
          h('div', { class: 'row gap6 mt8' }, h('span', { class: 'chip gold' }, '✨ ' + I.n(res.rew.s)), res.rew.c ? h('span', { class: 'chip sky' }, '💎 ' + I.n(res.rew.c)) : null, h('span', { class: 'grow' }),
            canClaim ? h('button', { class: 'btn btn-terra btn-sm', id: 'lg-claim', on: { click: claim } }, '🎁 ' + I.t('lg.claim')) : h('span', { class: 'chip teal' }, I.t('lg.claimed')))));
        body.appendChild(h('div', { class: 'row', style: { justifyContent: 'space-between', marginBottom: '8px' } }, me ? h('span', { class: 'chip teal' }, '🏁 ' + I.t('lg.rank', { r: I.n(me.rank), n: I.n(rows.length) })) : h('span', {}), h('span', { class: 'sub', id: 'lg-wleft' }, '')));
        body.appendChild(boardEl(rows, true)); body.appendChild(h('div', { class: 'sub mt14' }, I.t('lg.prizes')));
      }
      body.appendChild(h('div', { class: 'sub center mt14' }, '🏁 ' + I.t('lg.cap')));
      body.scrollTop = keep; tick();
    }
    function tick() {
      const r = body.querySelector('#lg-reset'), w = body.querySelector('#lg-wleft');
      if (r) r.textContent = '⏳ ' + I.t('lg.reset', { t: I.d(hms(ORB.cal.secToMidnight())) });
      if (w) { const s = ORB.cal.secToWeekEnd(); w.textContent = I.t('lg.leftW', { t: I.dayHms(s) }); }
    }
    function claim() {
      const b = body.querySelector('#lg-claim'), r = LG.claim(); if (!r.ok) return;
      A.sfx('claim'); U.vib('win'); if (b) { const c = ui.center(b); ui.confetti(c[0], c[1], 30); } ui.toast('✨ ' + I.n(r.res.rew.s) + (r.res.rew.c ? '  💎 ' + I.n(r.res.rew.c) : ''), { icon: '🏆', kind: 'gold' }); if (ORB.dots) ORB.dots.update(); render();
    }
    render(); tmr = setInterval(() => { if (!el.isConnected) { clearInterval(tmr); return; } tick(); }, 1000);
    return el;
  }
  ui.register('daily', { build });
})(typeof window !== 'undefined' ? window : globalThis);
