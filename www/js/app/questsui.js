/* اوربیگامی — questsui.js : صفحه‌ی ماموریت‌ها (روزانه/هفتگی) و دستاوردها */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, Q = ORB.quests, AC = ORB.achievements, h = ui.h;

  I.add({
    'q.title': ['وظایف', 'Quests'], 'q.daily': ['روزانه', 'Daily'], 'q.weekly': ['هفتگی', 'Weekly'], 'q.reset': ['بازنشانی تا {t}', 'Resets in {t}'], 'q.claim': ['دریافت', 'Claim'],
    'q.reroll': ['تعویض · {n} ✨', 'Swap · {n} ✨'], 'q.bonus': ['پاداشِ تکمیل', 'Completion bonus'], 'q.bonusSub': ['همه‌ی وظایف را بگیر', 'Claim every quest first'], 'q.got': ['وظیفه انجام شد!', 'Quest complete!'],
    'q.swapped': ['وظیفه عوض شد', 'Quest swapped'], 'q.empty': ['فعلاً وظیفه‌ای نیست', 'No quests right now'], 'q.left': ['{a} از {b}', '{a} of {b}'], 'q.days': ['{n} روز', '{n}d'],
    'ac.title': ['دستاوردها', 'Achievements'], 'ac.all': ['همه', 'All'], 'ac.ready': ['آماده', 'Ready'], 'ac.todo': ['در راه', 'In progress'], 'ac.claim': ['دریافت', 'Claim'], 'ac.claimAll': ['دریافتِ همه ({n})', 'Claim all ({n})'],
    'ac.sum': ['{a} از {b} پله', '{a} of {b} tiers'], 'ac.done': ['کامل ✔', 'Done ✔'], 'ac.got': ['دستاورد: {n}', 'Achievement: {n}'], 'ac.tier1': ['برنز', 'Bronze'], 'ac.tier2': ['نقره', 'Silver'], 'ac.tier3': ['طلا', 'Gold'],
    'ac.ready2': ['«{n}» آماده‌ی دریافت است', '“{n}” is ready to claim']
  });
  const hms = s => U.pad2(Math.floor(s / 3600)) + ':' + U.pad2(Math.floor(s / 60) % 60) + ':' + U.pad2(s % 60);
  const rewChips = r => h('span', { class: 'row gap6', style: { flexWrap: 'wrap' } }, r.s ? h('span', { class: 'chip gold' }, '✨ ' + I.n(r.s)) : null, r.c ? h('span', { class: 'chip sky' }, '💎 ' + I.n(r.c)) : null, r.xp ? h('span', { class: 'chip teal' }, I.t('c.xp') + ' ' + I.n(r.xp)) : null, r.pack ? h('span', { class: 'chip rose' }, '🎁') : null);

  /* ---------- ماموریت‌ها ---------- */
  function buildQuests() {
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'q-scroll' }); let tmr = 0;
    el.append(ui.topbar(I.t('q.title'), { right: ui.curBar() }), body);
    function section(kind) {
      const L = Q.list(kind), title = kind === 'd' ? '🌅 ' + I.t('q.daily') : '📅 ' + I.t('q.weekly');
      const left = h('span', { class: 'sub q-left', 'data-k': kind }, '');
      const wrap = h('div', { class: 'col' });
      wrap.appendChild(h('div', { class: 'sect-title' }, title, h('span', { class: 'grow' }), left));
      L.forEach((q, idx) => {
        const t = Q.tpl(q.id), pr = Q.progress(q), ready = Q.ready(q), done = Q.done(q);
        const act = q.claimed ? h('span', { class: 'chip teal' }, '✔')
          : ready ? h('button', { class: 'btn btn-teal btn-sm', id: 'q-' + kind + '-' + idx + '-go', on: { click: () => claim(kind, idx) } }, I.t('q.claim'))
          : (kind === 'd' ? h('button', { class: 'btn btn-ghost btn-sm', style: { color: 'var(--ink)' }, id: 'q-d-' + idx + '-rr', 'aria-label': I.t('q.reroll', { n: I.n(Q.REROLL) }), on: { click: () => reroll(idx) } }, '🎲 ' + I.n(Q.REROLL) + '✨') : null);
        wrap.appendChild(h('div', { class: 'item qrow' + (q.claimed ? ' done' : ''), id: 'q-' + kind + '-' + idx }, h('div', { class: 'ic' }, t.ic),
          h('div', { class: 'meta' }, h('b', {}, Q.text(q, I.lang)), ui.bar(pr / q.target, done ? 'teal' : ''), h('span', { class: 'row', style: { justifyContent: 'space-between', marginTop: '3px' } }, rewChips(q.rew), h('span', { class: 'num' }, I.t('q.left', { a: I.n(Math.round(pr / t.disp)), b: I.n(Math.round(q.target / t.disp)) })))), act));
      });
      const b = Q.BONUS[kind], rdy = Q.bonusReady(kind), got = ORB.store.state.quests[kind].bonus;
      wrap.appendChild(h('div', { class: 'item qrow bonus' + (got ? ' done' : ''), id: 'q-' + kind + '-bonus' }, h('div', { class: 'ic' }, '🎁'), h('div', { class: 'meta' }, h('b', {}, I.t('q.bonus')), h('span', {}, got ? '✔' : I.t('q.bonusSub')), rewChips(b)),
        got ? h('span', { class: 'chip teal' }, '✔') : h('button', { class: 'btn btn-sm ' + (rdy ? 'btn-terra' : 'off'), id: 'q-' + kind + '-bonus-go', on: { click: () => bonus(kind) } }, I.t('q.claim'))));
      return wrap;
    }
    function render() {
      const keep = body.scrollTop; body.innerHTML = ''; body.append(section('d'), section('w')); body.scrollTop = keep; tick();
    }
    function tick() {
      const d = body.querySelector('.q-left[data-k=d]'), w = body.querySelector('.q-left[data-k=w]');
      if (d) d.textContent = I.t('q.reset', { t: I.d(hms(ORB.cal.secToMidnight())) });
      if (w) { const s = ORB.cal.secToWeekEnd(); w.textContent = I.t('q.reset', { t: I.dayHms(s) }); }
    }
    function fx(btn) { A.sfx('claim'); U.vib('ok'); if (btn) { const c = ui.center(btn); ui.confetti(c[0], c[1], 18); } if (ORB.dots) ORB.dots.update(); }
    function claim(kind, idx) {
      const b = body.querySelector('#q-' + kind + '-' + idx + '-go'), r = Q.claim(kind, idx); if (!r.ok) return;
      fx(b); ui.toast('✨ +' + I.n(r.rew.s) + '   ' + I.t('c.xp') + ' +' + I.n(r.rew.xp), { icon: '📜', kind: 'gold' }); if (r.rankups && r.rankups.length) A.sfx('rankup'); render();
    }
    function bonus(kind) {
      const b = body.querySelector('#q-' + kind + '-bonus-go'), r = Q.claimBonus(kind); if (!r.ok) { A.sfx('error'); return; }
      fx(b); A.sfx('gem'); ui.toast('🎁 ✨ +' + I.n(r.rew.s) + '  💎 +' + I.n(r.rew.c), { icon: '🎁', kind: 'gold' }); render();
      if (r.cards && ORB.albumUI) setTimeout(() => ORB.albumUI.showPack(r.cards, 'rich', () => ORB.dots && ORB.dots.update()), 500);
    }
    function reroll(idx) {
      const r = Q.reroll(idx);
      if (!r.ok) { A.sfx('error'); ui.toast(r.err === 'funds' ? I.t('c.nofunds') : I.t('q.empty'), { kind: 'bad' }); return; }
      A.sfx('swoosh'); ui.toast(I.t('q.swapped'), { icon: '🎲' }); render();
    }
    render(); tmr = setInterval(() => { if (!el.isConnected) { clearInterval(tmr); return; } tick(); }, 1000);
    ui.on('stat', () => { /* پیشرفت در پس‌زمینه عوض نمی‌شود؛ برای احتیاط */ });
    return el;
  }
  ui.register('quests', { build: buildQuests, enter() { if (A.ready) A.musicMode('calm'); }, leave() { if (A.ready) A.musicMode('menu'); } });

  /* ---------- دستاوردها ---------- */
  function buildAch() {
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'ac-scroll' }); let filter = 'all';
    const all = h('button', { class: 'btn btn-teal btn-sm', id: 'ac-all', on: { click: claimAll } });
    el.append(ui.topbar(I.t('ac.title'), { right: all }), body);
    function claimAll() {
      const r = AC.claimAll(); if (!r.n) { A.sfx('error'); return; }
      A.sfx('ach'); U.vib('win'); const c = ui.center(all); ui.confetti(c[0], c[1], 30); ui.toast('✨ +' + I.n(r.s) + (r.c ? '  💎 +' + I.n(r.c) : ''), { icon: '🏆', kind: 'gold' }); if (ORB.dots) ORB.dots.update(); render();
    }
    function row(a) {
      const r = AC.reached(a), cl = AC.claimed(a), v = a.get(), nextT = Math.min(r, 2) + (r < 3 ? 0 : 0), tgt = a.tiers[Math.min(r, 2)], prevT = r > 0 ? a.tiers[r - 1] : 0, ready = r > cl, done = r >= 3 && cl >= 3;
      const pr = done ? 1 : U.clamp((v - prevT) / Math.max(1, tgt - prevT), 0, 1);
      let rs = 0, rc = 0; for (let k = cl; k < r; k++) { rs += AC.REW[k].s; rc += AC.REW[k].c; }
      const act = ready ? h('button', { class: 'btn btn-teal btn-sm', id: 'ac-' + a.id, on: { click: () => one(a) } }, I.t('ac.claim')) : done ? h('span', { class: 'chip teal' }, '✔') : null;
      return h('div', { class: 'item arow' + (done ? ' done' : '') + (ready ? ' ready' : ''), id: 'ac-r-' + a.id }, h('div', { class: 'ic' }, a.ic),
        h('div', { class: 'meta' }, h('b', {}, I.L([a.fa, a.en])), h('span', {}, AC.text(a, Math.min(r, 2), I.lang)),
          ui.bar(pr, ready || done ? 'teal' : ''),
          h('span', { class: 'row', style: { justifyContent: 'space-between', marginTop: '3px' } }, h('span', { class: 'tiers' }, [0, 1, 2].map(k => h('i', { class: k < r ? 'on' : '' }, AC.TIER_IC[k]))),
            ready ? h('span', { class: 'chip gold' }, '✨ ' + I.n(rs) + (rc ? ' 💎 ' + I.n(rc) : '')) : h('span', { class: 'num sub' }, done ? I.t('ac.done') : I.n(Math.round(Math.min(v, tgt) / a.disp)) + ' / ' + I.n(Math.round(tgt / a.disp))))), act);
    }
    function one(a) { const b = body.querySelector('#ac-' + a.id), r = AC.claim(a.id); if (!r.ok) return; A.sfx('ach'); U.vib('ok'); if (b) { const c = ui.center(b); ui.confetti(c[0], c[1], 20); } ui.toast(I.t('ac.got', { n: I.L([a.fa, a.en]) }) + '  ✨ +' + I.n(r.s) + (r.c ? ' 💎 +' + I.n(r.c) : ''), { icon: a.ic, kind: 'gold' }); if (ORB.dots) ORB.dots.update(); render(); }
    function render() {
      const keep = body.scrollTop; body.innerHTML = '';
      const n = AC.claimable(); all.textContent = I.t('ac.claimAll', { n: I.n(n) }); all.classList.toggle('off', n === 0);
      body.appendChild(h('div', { class: 'card dark stitch' }, h('div', { style: { fontWeight: 900 } }, '🏆 ' + I.t('ac.sum', { a: I.n(AC.unlocked()), b: I.n(AC.total()) })), ui.bar(AC.unlocked() / AC.total(), '')));
      body.appendChild(h('div', { style: { margin: '12px 0 8px' } }, ui.seg([{ v: 'all', t: I.t('ac.all') }, { v: 'ready', t: I.t('ac.ready') }, { v: 'todo', t: I.t('ac.todo') }], filter, v => { filter = v; render(); })));
      const list = h('div', { class: 'list', id: 'ac-list' });
      let L = AC.LIST.slice();
      if (filter === 'ready') L = L.filter(a => AC.reached(a) > AC.claimed(a)); else if (filter === 'todo') L = L.filter(a => AC.reached(a) < 3);
      L.sort((a, b) => (AC.reached(b) > AC.claimed(b)) - (AC.reached(a) > AC.claimed(a)));
      L.forEach(a => list.appendChild(row(a)));
      if (!L.length) list.appendChild(h('div', { class: 'sub center' }, I.t('q.empty')));
      body.appendChild(list); body.scrollTop = keep;
    }
    render();
    return el;
  }
  ui.register('achievements', { build: buildAch });

  /* اعلانِ پلهٔ تازه — چند پله‌ی هم‌زمان در یک توست جمع می‌شوند تا بالای صفحه شلوغ نشود */
  I.add({ 'ac.readyN': ['{n} دستاورد آماده‌ی دریافت است', '{n} achievements ready to claim'] });
  let pend = [], pendT = 0;
  ORB.bus.on('ach:ready', (a, tier) => {
    pend.push([a, tier]); clearTimeout(pendT);
    pendT = setTimeout(() => {
      const L = pend; pend = [];
      if (L.length === 1) ui.toast(I.t('ac.ready2', { n: I.L([L[0][0].fa, L[0][0].en]) }), { icon: AC.TIER_IC[L[0][1] - 1], kind: 'gold', ms: 2600 });
      else ui.toast(I.t('ac.readyN', { n: I.n(L.length) }), { icon: '🏆', kind: 'gold', ms: 2600 });
      if (ORB.audio.ready) ORB.audio.sfx('ach'); if (ORB.dots) ORB.dots.update();
    }, 350);
  });
})(typeof window !== 'undefined' ? window : globalThis);
