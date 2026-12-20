/* اوربیگامی — playui.js : برگه‌های نتیجه، پایان پرتاب‌ها، مکث و حالت بی‌پایان */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, RL = ORB.rules, h = ui.h, C = ORB.content;
  const PU = {};

  I.add({
    'r.t1': ['مأموریت کامل شد!', 'Mission complete!'], 'r.t2': ['عالی پرواز کردی!', 'Great flying!'], 'r.t3': ['بی‌نقص!', 'Flawless!'], 'r.boss': ['لحظه‌ی اوج را شکستی!', 'You cracked the showdown!'],
    'r.g1': ['به هدف رسیدی', 'Reached the target'], 'r.g2d': ['همه‌ی ستاره‌ریزه‌ها را جمع کردی', 'Collected all the stardust'], 'r.g2s': ['با حداکثر ۳ پرتاب', 'Within 3 launches'], 'r.g3': ['با حداکثر ۲ پرتاب', 'Within 2 launches'],
    'r.repeat': ['تکرار بدون ستاره‌ی تازه: جایزه ۳۵٪', 'Repeat without a new star: 35% reward'], 'r.repeatLow': ['تکرارِ زیاد در یک روز: جایزه فقط ۸٪ (ستاره‌ی تازه همچنان کامل است)', 'Many repeats today: only 8% reward (new stars still pay in full)'], 'r.hinted': ['سرنخ استفاده شد؛ پاداش بلور و ستاره‌ی تازه کم می‌شود.', 'Hint used — crystal and new-star bonuses are reduced.'],
    'r.next': ['مأموریت بعدی', 'Next mission'], 'r.retry': ['دوباره', 'Retry'], 'r.journey': ['سفر', 'Journey'], 'r.share': ['اشتراک', 'Share'], 'r.home': ['خانه', 'Home'], 'r.board': ['جدول امتیاز', 'Leaderboard'],
    'r.world': ['دنیای تازه باز شد: {n}', 'New world unlocked: {n}'], 'r.rank': ['رتبه‌ی {r}: {t}', 'Rank {r}: {t}'], 'r.score': ['امتیاز: {s}', 'Score: {s}'], 'r.best': ['بهترین امروزت: {s}', 'Your best today: {s}'],
    'r.finale': ['«دفتر بزرگ کیهان» کامل شد! «استاد تا» لبخند می‌زند. هنوز ساندباکس و بی‌پایان مانده.', 'The Great Cosmic Book is complete! Master Ta smiles. Sandbox and Endless await.'],
    'o.title': ['پرتاب‌هایت تمام شد', 'Out of launches'], 'o.body': ['هر پروازِ ناموفق یک مسیرِ بلدشده است. دوباره امتحان کن!', 'Every miss teaches a route. Try again!'],
    'o.extra': ['پرتاب اضافه ({n})', 'Extra launch ({n})'], 'o.buy': ['پرتاب اضافه · {n} ✨', 'Extra launch · {n} ✨'], 'o.hint': ['سرنخ و شروع دوباره', 'Hint & restart'],
    'p.title': ['مکث', 'Paused'], 'p.resume': ['ادامه', 'Resume'], 'p.restart': ['شروع دوباره', 'Restart'], 'p.quit': ['خروج از مأموریت', 'Quit mission'], 'p.sfx': ['افکت‌ها', 'Effects'], 'p.music': ['موسیقی', 'Music'],
    'p.quitq': ['از این مأموریت بیرون بروی؟', 'Leave this mission?'], 'p.quitb': ['پیشرفتِ همین مأموریت ذخیره نمی‌شود.', 'Progress in this mission is not saved.'], 'p.vib': ['لرزش', 'Vibration'],
    'e.wave': ['موج {n} ✔', 'Wave {n} ✔'], 'e.cap': ['سقفِ درآمدِ امروزِ بی‌پایان پر شد؛ جایزه‌ها تا فردا ۱۰٪ است.', "Today's Endless earnings cap is reached; rewards are 10% until tomorrow."], 'e.end': ['پایان پرواز', 'Flight over'], 'e.waves': ['{n} موج', '{n} waves'], 'e.best': ['رکورد تازه!', 'New record!'], 'e.again': ['دوباره پرواز', 'Fly again'], 'e.rec': ['رکورد: {n}', 'Best: {n}']
  });

  const campParams = (w, i) => ({ mode: 'camp', w, i, m: RL.campMission(w, i) });
  const modalOf = ps => { ps.modal = null; };

  function chip(cls, txt, delay) { return h('span', { class: 'chip ' + cls, style: { animationDelay: delay + 'ms' } }, txt); }

  /* ---------- نتیجه ---------- */
  PU.showResult = function (ps, out, info) {
    if (ps.mode === 'endless') return endlessWin(ps, out, info);
    const m = ps.m, play = ORB.play, stars = out.stars, boss = m.type === 'boss', st = ps.st;
    const rankBefore = RL.rank(ORB.store.state.xp - out.rew.xp), rankAfter = RL.rankNow();
    const starsEl = ui.starsRow(0, 3, true);
    const goals = h('div', { class: 'goalsl' },
      h('div', { class: 'ok' }, '✔ ', I.t('r.g1')),
      h('div', { class: ps.dustTotal ? (st.nd >= ps.dustTotal ? 'ok' : '') : (ps.starLaunches <= 3 ? 'ok' : '') }, (ps.dustTotal ? (st.nd >= ps.dustTotal ? '✔ ' : '✖ ') : (ps.starLaunches <= 3 ? '✔ ' : '✖ ')), ps.dustTotal ? I.t('r.g2d') : I.t('r.g2s')),
      h('div', { class: ps.starLaunches <= 2 ? 'ok' : '' }, (ps.starLaunches <= 2 ? '✔ ' : '✖ '), I.t('r.g3')));
    const rew = h('div', { class: 'rew' });
    let d = 700;
    if (out.rew.s) rew.appendChild(chip('gold', '✨ +' + I.n(out.rew.s), d)), d += 160;
    if (out.rew.c) rew.appendChild(chip('sky', '💎 +' + I.n(out.rew.c), d)), d += 160;
    if (out.rew.xp) rew.appendChild(chip('teal', I.t('c.xp') + ' +' + I.n(out.rew.xp), d));
    const bar = ui.bar(rankBefore.p, 'teal');
    const rtitle = I.L(RL.title(rankAfter.r));
    const xpRow = h('div', { class: 'xpbar' }, h('div', { class: 'row', style: { justifyContent: 'space-between', fontSize: '.82rem', fontWeight: 800 } }, h('span', {}, I.t('r.rank', { r: I.n(rankAfter.r), t: rtitle })), h('span', { class: 'num' }, rankAfter.hi ? I.n(rankAfter.into) + '/' + I.n(rankAfter.span) : '✓')), bar);
    const notes = h('div', { class: 'col gap6' });
    if (out.repeat) notes.appendChild(h('div', { class: 'sub center' }, I.t(out.lowRep ? 'r.repeatLow' : 'r.repeat')));
    if (out.hinted) notes.appendChild(h('div', { class: 'sub center' }, I.t('r.hinted')));
    if (ps.mode === 'daily') notes.appendChild(h('div', { class: 'center', style: { fontWeight: 900 } }, I.t('r.score', { s: I.n(info.score) }) + (out.score && out.score > info.score ? '  ·  ' + I.t('r.best', { s: I.n(out.score) }) : '')));
    if (out.unlockedWorld) notes.appendChild(h('div', { class: 'chip gold center', style: { justifyContent: 'center', fontSize: '.95rem', padding: '6px 14px' } }, '🔓 ' + I.t('r.world', { n: I.L(C.worlds[out.unlockedWorld - 1]) })));
    if (out.finale) notes.appendChild(h('div', { class: 'card hot stitch center', style: { fontWeight: 800, fontSize: '.9rem' } }, I.t('r.finale')));
    if (out.rankups && out.rankups.length) out.rankups.forEach(u => notes.appendChild(h('div', { class: 'chip rose center', style: { justifyContent: 'center', fontSize: '.92rem', padding: '6px 14px' } }, '🎖️ ' + I.t('r.rank', { r: I.n(u.rank), t: I.L(RL.title(u.rank)) }) + '  +' + I.n(u.s) + '✨ +' + I.n(u.c) + '💎')));
    if (out.card && ORB.albumUI) notes.appendChild(ORB.albumUI.rewardCard(out.card));

    const btns = h('div', { class: 'actions', style: { flexWrap: 'wrap' } });
    let modal;
    const closeThen = fn => () => { modal.close(true); fn(); };
    if (ps.mode === 'camp') {
      if (out.next) btns.appendChild(h('button', { class: 'btn btn-teal btn-lg', style: { flex: '1 1 100%' }, id: 'r-next', on: { click: closeThen(() => play.loadNext(campParams(out.next.w, out.next.i))) } }, I.t('r.next') + ' ', I.rtl ? '◀' : '▶'));
      btns.appendChild(h('button', { class: 'btn btn-paper', id: 'r-retry', on: { click: closeThen(() => play.restart()) } }, '↻ ', I.t('r.retry')));
      if (ORB.share) btns.appendChild(h('button', { class: 'btn btn-sky', id: 'r-share', on: { click: () => ORB.share.mission(ps, out, info) } }, '📤 ', I.t('r.share')));
      btns.appendChild(h('button', { class: 'btn btn-paper', id: 'r-journey', on: { click: closeThen(() => ui.go('journey', { w: ps.w })) } }, '🗺️ ', I.t('r.journey')));
    } else {
      btns.appendChild(h('button', { class: 'btn btn-teal', id: 'r-retry', on: { click: closeThen(() => play.restart()) } }, '↻ ', I.t('r.retry')));
      if (ORB.share) btns.appendChild(h('button', { class: 'btn btn-sky', id: 'r-share', on: { click: () => ORB.share.mission(ps, out, info) } }, '📤 ', I.t('r.share')));
      btns.appendChild(h('button', { class: 'btn btn-paper', id: 'r-home', on: { click: closeThen(() => ui.go(ps.mode === 'daily' && ORB.league ? 'daily' : 'home')) } }, ps.mode === 'daily' && ORB.league ? '🏆 ' + I.t('r.board') : '🏠 ' + I.t('r.home')));
    }
    const head = h('div', { class: 'banner' }, h('div', { class: 'h1' }, boss ? I.t('r.boss') : I.t('r.t' + stars)));
    modal = ui.modal({ cls: 'result', x: false, dismiss: false, el: h('div', {}, head, starsEl, goals, rew, notes, xpRow, btns) });
    ps.modal = modal;
    /* پویانمایی ستاره‌ها و جایزه‌ها */
    const kids = starsEl.querySelectorAll('.star');
    for (let k = 0; k < stars; k++) setTimeout(() => { if (!kids[k] || !kids[k].isConnected) return; kids[k].classList.add('on', 'pop'); A.sfx('star', { n: k + 1 }); U.vib('ok'); const c = ui.center(kids[k]); ui.confetti(c[0], c[1], 10); }, 350 + k * 300);
    setTimeout(() => { if (out.rew.s) A.sfx('coin'); }, 760);
    if (out.rew.c) setTimeout(() => A.sfx('gem'), 920);
    setTimeout(() => { const i = bar.querySelector('i'); if (i) i.style.width = Math.round((out.rankups && out.rankups.length ? 1 : rankAfter.p) * 100) + '%'; if (out.rankups && out.rankups.length) A.sfx('rankup'); }, 900);
    if (out.unlockedWorld) setTimeout(() => A.sfx('unlock'), 1500);
    if (out.card) setTimeout(() => A.sfx('card_flip'), 1300);
  };

  /* ---------- پایانِ پرتاب‌ها ---------- */
  PU.showOver = function (ps) {
    if (ps.mode === 'endless') return endlessOver(ps);
    const play = ORB.play, inv = ORB.store.state.inv, price = 80;
    let modal; const closeThen = fn => () => { modal.close(true); fn(); };
    const btns = h('div', { class: 'col', style: { marginTop: '14px' } });
    if (inv.extra > 0) btns.appendChild(h('button', { class: 'btn btn-teal btn-block', id: 'o-extra', on: { click: closeThen(() => play.extraShot()) } }, '➕ ' + I.t('o.extra', { n: I.n(inv.extra) })));
    else btns.appendChild(h('button', { class: 'btn btn-teal btn-block', id: 'o-buy', on: { click: () => { if (ORB.store.spendStardust(price)) { inv.extra++; ORB.store.touch(); modal.close(true); play.extraShot(); } else { A.sfx('error'); ui.toast(I.t('c.nofunds'), { kind: 'bad' }); } } } }, '➕ ' + I.t('o.buy', { n: I.n(price) })));
    btns.appendChild(h('button', { class: 'btn btn-block', id: 'o-hint', on: { click: closeThen(() => { play.restart(); setTimeout(() => play.hint(), 60); }) } }, '💡 ' + I.t('o.hint')));
    btns.appendChild(h('button', { class: 'btn btn-paper btn-block', id: 'o-retry', on: { click: closeThen(() => play.restart()) } }, '↻ ' + I.t('p.restart')));
    btns.appendChild(h('button', { class: 'btn btn-ghost btn-block', id: 'o-quit', style: { color: 'var(--ink)' }, on: { click: closeThen(() => quit(ps)) } }, I.rtl ? '➜ ' : '⬅ ', ps.mode === 'camp' ? I.t('r.journey') : I.t('r.home')));
    modal = ui.modal({ center: true, x: false, dismiss: false, el: h('div', {}, h('div', { class: 'h2 center' }, '🍂 ' + I.t('o.title')), h('div', { class: 'sub center mt8' }, I.t('o.body')), btns) });
    ps.modal = modal; A.sfx('fail');
  };

  /* ---------- مکث ---------- */
  PU.showPause = function (ps) {
    const play = ORB.play, st = ORB.store.state.settings;
    const sl = (key, label) => h('div', { class: 'row', style: { marginTop: '6px' } }, h('span', { style: { width: '76px', fontWeight: 800, fontSize: '.9rem' } }, label),
      h('input', { type: 'range', class: 'slider', min: 0, max: 100, value: Math.round(st[key] * 100), 'aria-label': label, on: { input: e => { st[key] = +e.target.value / 100; A.setVolumes(); ORB.store.touch(); }, change: () => A.sfx('ui_tap') } }));
    let modal; const closeThen = fn => () => { modal.close(true); fn(); };
    const body = h('div', {},
      h('div', { class: 'h2 center' }, '⏸ ' + I.t('p.title')),
      h('div', { class: 'card dark', style: { marginTop: '10px', background: 'rgba(43,33,24,.08)', color: 'var(--ink)' } }, sl('sfx', I.t('p.sfx')), sl('music', I.t('p.music')),
        h('div', { class: 'row', style: { marginTop: '8px', justifyContent: 'space-between' } }, h('span', { style: { fontWeight: 800, fontSize: '.9rem' } }, I.t('p.vib')), ui.switchEl(st.vibrate, v => { st.vibrate = v; ORB.store.touch(); }, I.t('p.vib')))),
      h('div', { class: 'col', style: { marginTop: '14px' } },
        h('button', { class: 'btn btn-teal btn-lg btn-block', id: 'pa-resume', on: { click: () => modal.close() } }, '▶ ' + I.t('p.resume')),
        h('button', { class: 'btn btn-paper btn-block', id: 'pa-restart', on: { click: closeThen(() => play.restart()) } }, '↻ ' + I.t('p.restart')),
        h('button', { class: 'btn btn-ghost btn-block', id: 'pa-quit', style: { color: 'var(--ink)' }, on: { click: () => { ui.confirm({ title: I.t('p.quitq'), body: I.t('p.quitb'), danger: true, ok: I.t('p.quit') }).then(ok => { if (ok) { modal.close(true); quit(ps); } }); } } }, '🏠 ' + I.t('p.quit'))));
    modal = ui.modal({ center: true, x: false, dismiss: true, el: body, onClose: () => play.resume() });
    ps.modal = modal;
  };

  function quit(ps) {
    if (ps.mode === 'endless') { if (ps.n > 0 && !ps.runEnded) { ps.runEnded = true; RL.endlessEnd(ps.n); } ui.go('home'); } else if (ps.mode === 'camp') ui.go('journey', { w: ps.w }); else ui.go('home');
  }
  PU.quit = quit;

  /* ---------- بی‌پایان ---------- */
  function endlessWin(ps, out, info) {
    const play = ORB.play, n = ps.n + 1;
    ORB.store.statMax('endlessBest', n); ps.runBest = n;
    ui.toast(I.t('e.wave', { n: I.n(n) }) + '  +' + I.n(out.rew.s) + ' ✨' + (out.capped ? ' ⏳' : ''), { icon: '🌠', kind: 'good', ms: 1600 });
    if (out.rankups && out.rankups.length) A.sfx('rankup');
    const shots = RL.endlessShots(ps.shotsMax, info.launches);
    setTimeout(() => { if (ORB.play.session() !== ps) return; play.loadNext({ mode: 'endless', m: RL.endlessMission(n), n, shots }); }, 650);
  }
  function endlessOver(ps) {
    const play = ORB.play; let res = { n: ps.n, s: 0, c: 0, best: false };
    if (!ps.runEnded) { ps.runEnded = true; res = RL.endlessEnd(ps.n); ps.runRes = res; } else res = ps.runRes || res;
    let modal; const closeThen = fn => () => { modal.close(true); fn(); };
    const st = ORB.store.state;
    modal = ui.modal({ center: true, x: false, dismiss: false, el: h('div', {},
      h('div', { class: 'h2 center' }, '🌠 ' + I.t('e.end')),
      h('div', { class: 'center', style: { fontSize: '2.2rem', fontWeight: 900, margin: '6px 0' } }, I.t('e.waves', { n: I.n(res.n) })),
      res.best ? h('div', { class: 'chip gold', style: { margin: '0 auto', display: 'flex', width: 'fit-content' } }, '🏅 ' + I.t('e.best')) : h('div', { class: 'sub center' }, I.t('e.rec', { n: I.n(st.endless.best) })),
      h('div', { class: 'rew', style: { display: 'flex', justifyContent: 'center', gap: '10px', margin: '12px 0' } }, res.s ? chip('gold', '✨ +' + I.n(res.s), 0) : null, res.c ? chip('sky', '💎 +' + I.n(res.c), 120) : null),
      RL.endlessCapLeft() <= 0 ? h('div', { class: 'sub center', id: 'e-cap', style: { marginBottom: '8px' } }, '⏳ ' + I.t('e.cap')) : null,
      h('div', { class: 'actions' }, h('button', { class: 'btn btn-teal', id: 'e-again', on: { click: closeThen(() => play.loadNext({ mode: 'endless', m: RL.endlessMission(0), n: 0, shots: 5, fresh: true })) } }, '↻ ' + I.t('e.again')),
        h('button', { class: 'btn btn-paper', id: 'e-home', on: { click: closeThen(() => ui.go('home')) } }, '🏠 ' + I.t('r.home')))) });
    ps.modal = modal; A.sfx('fail');
  }

  /* ---------- نقطه‌ی ورود از بیرون ---------- */
  ORB.play.startCamp = (w, i) => { const m = RL.campMission(w, i); if (!m) return; ui.go('play', campParams(w, i)); };
  ORB.play.startDaily = () => { const day = ORB.cal.day(); ui.go('play', { mode: 'daily', m: RL.dailyMission(day), day }); };
  ORB.play.startEndless = () => ui.go('play', { mode: 'endless', m: RL.endlessMission(0), n: 0, shots: 5 });

  ORB.playUI = PU;
})(typeof window !== 'undefined' ? window : globalThis);
