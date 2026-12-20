/* اوربیگامی — journey.js : نقشه‌ی سفر (۵ دنیا × ۱۶ مأموریت)، برگه‌ی معرفی مأموریت */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, RL = ORB.rules, C = ORB.content, h = ui.h;

  const HZ_IC = { star: '☀️', planet: '🪐', moon: '🌙', asteroid: '🪨', blackhole: '🕳️', wormhole: '🌀', repulsor: '💢', pulsar: '📡', dust: '☁️' };
  let lastWorld = 0;

  function stars3(n) { return h('span', { class: 'st' }, [0, 1, 2].map(k => h('span', { class: k < n ? '' : 'off' }, '★'))); }

  /* ---------- برگه‌ی معرفی ---------- */
  function brief(w, i) {
    const m = RL.campMission(w, i), rec = RL.rec(w, i), ty = C.types[m.type], boss = m.type === 'boss', stars = rec ? rec.s : 0;
    if (!RL.worldUnlocked(w)) { A.sfx('error'); ui.toast(I.t('j.need', { n: I.n(RL.WORLD_REQ[w - 1]), h: I.n(RL.totalStars()) }), { icon: '🔒', kind: 'bad' }); return; }
    if (!RL.missionUnlocked(w, i)) { A.sfx('error'); ui.toast(I.t('j.prevFirst'), { icon: '🔒', kind: 'bad' }); return; }
    const kinds = []; m.bodies.forEach(b => { if (HZ_IC[b.kind] && b.kind !== 'planet' && kinds.indexOf(b.kind) < 0) kinds.push(b.kind); });
    const hasDust = !!(m.obj.dust && m.obj.dust.length);
    const goal = (ok, t) => h('div', { class: ok ? 'ok' : '' }, ok ? '★ ' : '☆ ', t);
    let modal;
    modal = ui.modal({ el: h('div', {},
      h('div', { class: 'row' }, h('div', { class: 'item', style: { padding: 0, background: 'none', boxShadow: 'none' } }, h('div', { class: 'ic', style: { fontSize: '2rem' } }, boss ? '👑' : ty.ic)),
        h('div', { class: 'grow' }, h('div', { class: 'h2' }, I.t('j.world', { n: I.n(w) }) + ' · ' + I.n(i)), h('div', { class: 'sub' }, I.L(ty) + (boss ? ' · ' + I.t('j.boss') : '')))),
      h('div', { class: 'sub', style: { margin: '8px 0 4px' } }, I.lang === 'en' ? ty.hen : ty.hfa),
      h('div', { class: 'row gap6', style: { flexWrap: 'wrap', margin: '6px 0' } }, h('span', { class: 'chip' }, '✈️ ' + I.t('j.shots', { n: I.n(RL.shotsFor(m)) })), h('span', { class: 'chip' }, '🧵 ' + I.t('j.preview', { n: I.n(RL.prevLen(m).toFixed(1)) })), h('span', { class: 'chip gold' }, '✨ ' + I.t('j.reward', { n: I.n(RL.baseReward(w, i, 3) * (boss ? 2 : 1)) })), rec && rec.l ? h('span', { class: 'chip teal' }, I.t('j.best', { n: I.n(rec.l) })) : null),
      h('div', { class: 'brief-goals' }, goal(stars >= 1, I.t('j.goal1')), goal(stars >= 2, hasDust ? I.t('j.goal2d') : I.t('j.goal2s')), goal(stars >= 3, I.t('j.goal3'))),
      kinds.length ? h('div', {}, h('div', { class: 'sub' }, I.t('j.hazards')), h('div', { style: { marginTop: '4px' } }, kinds.map(k => h('span', { class: 'chip haz' }, HZ_IC[k] + ' ' + I.L(C.hazards[k]))))) : null,
      h('div', { class: 'actions' }, h('button', { class: 'btn btn-terra btn-lg', id: 'br-go', on: { click: () => { modal.close(true); ORB.play.startCamp(w, i); } } }, '🚀 ' + I.t('j.go')))) });
  }

  /* ---------- نقشه ---------- */
  function build(p) {
    const nx = RL.nextMission();
    let w = (p && p.w) || lastWorld || (nx ? nx.w : 5); w = U.clamp(w, 1, 5);
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'jr-scroll' }), tabs = h('div', { class: 'tabs', id: 'jr-tabs' });
    const top = ui.topbar(I.t('j.title'), { back: false, right: ui.curBar() });
    el.append(top, tabs, body);
    function render(wn) {
      w = wn; lastWorld = wn; const wd = C.worlds[wn - 1], unlocked = RL.worldUnlocked(wn); tabs.innerHTML = '';
      C.worlds.forEach(x => { const lk = !RL.worldUnlocked(x.id); tabs.appendChild(h('button', { class: x.id === wn ? 'on' : '', id: 'jr-w' + x.id, on: { click: () => { A.sfx('swoosh'); render(x.id); } } }, (lk ? '🔒 ' : x.ic + ' ') + I.n(x.id))); });
      const keep = body.scrollTop; body.innerHTML = '';
      const cleared = RL.worldCleared(wn), starsN = RL.worldStars(wn);
      body.appendChild(h('div', { class: 'card worldhead stitch', style: { background: 'linear-gradient(135deg,' + wd.c[0] + ',' + wd.c[1] + ')', color: U.textOn(wd.c) } },
        h('div', { class: 'wi' }, wd.ic), h('div', { class: 'meta' }, h('b', {}, I.t('j.world', { n: I.n(wn) }) + ' · ' + I.L(wd)), h('span', {}, unlocked ? I.t('j.progress', { c: I.n(cleared), t: I.n(16), s: I.n(starsN), m: I.n(48) }) : I.t('j.need', { n: I.n(RL.WORLD_REQ[wn - 1]), h: I.n(RL.totalStars()) })))));
      body.appendChild(h('div', { class: 'sub center', style: { marginTop: '8px', color: 'var(--muted)' } }, I.lang === 'en' ? wd.den : wd.dfa));
      const grid = h('div', { class: 'mgrid', id: 'jr-grid' });
      for (let i = 1; i <= 16; i++) {
        const m = RL.campMission(wn, i), s = RL.starsOf(wn, i), open = RL.missionUnlocked(wn, i), cur = open && s === 0, boss = i === 16;
        grid.appendChild(h('button', { class: 'mnode' + (s ? ' done' : '') + (cur ? ' now' : '') + (!open ? ' lock' : '') + (boss ? ' boss' : ''), id: 'jr-m' + wn + '-' + i, on: { click: () => brief(wn, i) } },
          h('div', { class: 'c' }, h('span', {}, open ? I.n(i) : '🔒')), h('span', { class: 'ty' }, boss ? '👑' : (m ? C.types[m.type].ic : '')), stars3(s)));
      }
      body.appendChild(grid); body.scrollTop = keep;
    }
    render(w);
    ui.on('wallet', () => { /* برای به‌روزرسانی قفل‌ها لازم نیست */ });
    return el;
  }
  ui.register('journey', { nav: 'journey', build, enter() { if (A.ready) A.musicMode('menu'); } });
  ORB.journey = { brief };
})(typeof window !== 'undefined' ? window : globalThis);
