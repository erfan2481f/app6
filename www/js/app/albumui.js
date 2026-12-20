/* اوربیگامی — albumui.js : صفحه‌ی آلبوم، جزئیات کارت، مراسم بازکردن بسته، کارتِ جایزه */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, AL = ORB.album, C = ORB.content, h = ui.h;
  const UI = {};
  let lastSet = 's1';

  I.add({
    'al.title': ['آلبوم', 'Album'], 'al.prog': ['{a} از {b} کارت', '{a} of {b} cards'], 'al.packs': ['بسته‌های کارت', 'Card packs'], 'al.scrap': ['برش کاغذ', 'Paper scraps'],
    'al.new': ['تازه!', 'NEW!'], 'al.dupe': ['تکراری · +{n} برش', 'Duplicate · +{n} scraps'], 'al.lvup': ['ارتقای کارت!', 'Card level up!'], 'al.miss': ['هنوز پیدا نشده', 'Not found yet'], 'al.unknown': ['؟؟؟', '???'],
    'al.craft': ['بساز · {n} برش', 'Craft · {n} scraps'], 'al.need': ['{n} برش کم داری', 'You need {n} more scraps'], 'al.copies': ['{n} نسخه', '{n} copies'], 'al.level': ['سطح {n}', 'Level {n}'],
    'al.nextLv': ['تا سطح بعد: {n} نسخه‌ی دیگر', '{n} more copies to the next level'], 'al.maxLv': ['سطح کامل ★★★', 'Max level ★★★'], 'al.claimSet': ['جایزه‌ی مجموعه', 'Set reward'],
    'al.setOk': ['مجموعه کامل شد! 🎉', 'Set complete! 🎉'], 'al.grand': ['استادِ دفتر بزرگ', 'Master of the Great Book'], 'al.grandd': ['هر ۴۸ کارت را جمع کن', 'Collect all 48 cards'],
    'al.tap': ['برای باز کردن بزن', 'Tap to open'], 'al.tapFlip': ['برای دیدن کارت بزن', 'Tap to reveal'], 'al.skip': ['نمایش همه', 'Reveal all'], 'al.done': ['باشه، به آلبوم', 'To the album'],
    'al.sum': ['برداشت', 'You got'], 'al.rar': ['نادری', 'Rarity'], 'al.pity': ['در بسته‌ی بعدی حماسی یا بهتر تضمینی است!', 'Next pack guarantees an Epic or better!'], 'al.pityN': ['{n} بسته‌ی دیگر تا حماسیِ تضمینی', '{n} more packs to a guaranteed Epic'],
    'al.sheet': ['از مجموعه‌ی «{s}»', 'From the “{s}” set'], 'al.ok': ['{n} کارت جدید', '{n} new cards'], 'al.buyq': ['«{p}» را به {c} می‌خری؟', 'Buy “{p}” for {c}?'], 'al.crafted': ['کارت ساخته شد!', 'Card crafted!'], 'al.rewardSet': ['جایزه‌ی مجموعه: {r}', 'Set reward: {r}']
  });

  const RAR_FA = ['معمولی', 'نادر', 'حماسی', 'افسانه‌ای'], RAR_EN = ['Common', 'Rare', 'Epic', 'Legendary'];
  UI.rarName = r => (I.lang === 'en' ? RAR_EN : RAR_FA)[r];
  const priceTxt = p => (p.s ? '✨ ' + I.n(p.s) : '💎 ' + I.n(p.c));

  /* ---------- کارت (عنصر) ---------- */
  function cardEl(c, o) {
    o = o || {}; const n = AL.count(c.id), miss = o.miss != null ? o.miss : n === 0, lv = AL.level(c.id);
    const el = h('div', { class: 'ccard r' + c.rar + (miss ? ' miss' : '') + (o.big ? ' big' : '') + (o.mini ? ' mini' : '') },
      h('div', { class: 'art' }, miss ? '❔' : c.ic), h('div', { class: 'nm' }, miss ? I.t('al.unknown') : I.L([c.fa, c.en])),
      miss ? null : h('div', { class: 'lv' }, [0, 1, 2].map(k => h('i', { class: k < lv ? 'on' : '' }, '★'))));
    if (!miss && n > 1 && !o.mini) el.appendChild(h('span', { class: 'cnt' }, '×' + I.n(n)));
    if (!miss && o.fresh) el.appendChild(h('span', { class: 'tag' }, I.t('al.new')));
    return el;
  }
  UI.cardEl = cardEl;

  /** کارتِ کوچک برای برگه‌ی نتیجه */
  UI.rewardCard = function (res) {
    const lab = res.isNew ? I.t('al.new') : I.t('al.dupe', { n: I.n(res.scrap) });
    return h('div', { class: 'newcard', id: 'r-card' }, cardEl(res.card, { fresh: false, miss: false }), h('div', { class: 'sub center', style: { marginTop: '4px', fontWeight: 800 } }, '🃏 ' + lab));
  };

  /* ---------- جزئیات ---------- */
  function showDetail(c, rebuild) {
    const n = AL.count(c.id), lv = AL.level(c.id), set = AL.setById(c.set), miss = n === 0, rc = C.RARITY[c.rar];
    const nextAt = lv === 0 ? 1 : lv === 1 ? 3 : lv === 2 ? 6 : null;
    let modal;
    const body = h('div', { class: 'center' },
      h('div', { style: { display: 'flex', justifyContent: 'center', margin: '4px 0 10px' } }, cardEl(c, { big: true })),
      h('div', { class: 'h2' }, miss ? I.t('al.unknown') : I.L([c.fa, c.en])),
      h('div', { class: 'row gap6', style: { justifyContent: 'center', margin: '6px 0', flexWrap: 'wrap' } },
        h('span', { class: 'chip', style: { background: rc.c, color: '#2b2118' } }, UI.rarName(c.rar)), h('span', { class: 'chip' }, set.ic + ' ' + I.L(set)), miss ? null : h('span', { class: 'chip teal' }, I.t('al.copies', { n: I.n(n) }))),
      miss ? h('div', { class: 'sub', style: { margin: '10px 0' } }, I.t('al.miss')) : h('div', { style: { margin: '10px 4px', lineHeight: 1.9, fontWeight: 700 } }, I.lang === 'en' ? c.len : c.lfa),
      miss ? null : h('div', { class: 'sub' }, lv >= 3 ? I.t('al.maxLv') : I.t('al.nextLv', { n: I.n(nextAt - n) })));
    if (miss) {
      const cost = AL.CRAFT[c.rar], ok = AL.scrap() >= cost;
      body.appendChild(h('div', { class: 'sub', style: { marginTop: '4px' } }, '✂️ ' + I.t('al.scrap') + ': ' + I.n(AL.scrap())));
      body.appendChild(h('div', { class: 'actions' }, h('button', { class: 'btn btn-teal' + (ok ? '' : ' off'), id: 'cd-craft', on: { click: () => {
        const r = AL.craft(c.id); if (!r.ok) { A.sfx('error'); ui.toast(I.t('al.need', { n: I.n(r.need - AL.scrap()) }), { kind: 'bad' }); return; }
        modal.close(true); A.sfx('unlock'); ui.toast(I.t('al.crafted'), { icon: '✂️', kind: 'good' }); if (rebuild) rebuild(); } } }, '✂️ ' + I.t('al.craft', { n: I.n(cost) }))));
    }
    modal = ui.modal({ el: body }); if (!miss) AL.markSeen(c.id);
  }

  /* ---------- مراسم باز کردنِ بسته ---------- */
  UI.showPack = function (results, kind, done) {
    const pk = AL.PACKS[kind] || AL.PACKS.basic; let i = 0, phase = 0, modal, flipped = false;
    const stage = h('div', { class: 'packstage' });
    const finish = () => { modal.close(true); if (done) done(); };
    function summary() {
      stage.innerHTML = ''; const newN = results.filter(r => r.isNew).length, scrap = results.reduce((a, r) => a + r.scrap, 0);
      stage.appendChild(h('div', { class: 'h2 center' }, '🎁 ' + I.t('al.sum')));
      stage.appendChild(h('div', { class: 'psum' }, results.map((r, k) => { const e = cardEl(r.card, { mini: true, miss: false, fresh: r.isNew }); e.style.animationDelay = (k * 70) + 'ms'; return e; })));
      stage.appendChild(h('div', { class: 'row gap6', style: { justifyContent: 'center', margin: '10px 0', flexWrap: 'wrap' } }, newN ? h('span', { class: 'chip gold' }, '🃏 ' + I.t('al.ok', { n: I.n(newN) })) : null, scrap ? h('span', { class: 'chip teal' }, '✂️ +' + I.n(scrap)) : null));
      const s = ORB.store.state.album, left = AL.EPIC_PITY - (s.pity | 0);
      stage.appendChild(h('div', { class: 'sub center' }, left <= 1 ? I.t('al.pity') : I.t('al.pityN', { n: I.n(left) })));
      stage.appendChild(h('div', { class: 'actions' }, h('button', { class: 'btn btn-teal', id: 'pk-done', on: { click: finish } }, I.t('al.done'))));
    }
    function showCard() {
      stage.innerHTML = ''; flipped = false; const r = results[i];
      const front = cardEl(r.card, { big: true, miss: false });
      const fl = h('div', { class: 'flip', id: 'pk-card', on: { click: () => reveal() } }, h('div', { class: 'in' }, h('div', { class: 'bk' }, h('div', { class: 'art' }, '📜'), h('div', { class: 'nm' }, I.t('app.name'))), h('div', { class: 'ft' }, front)));
      const info = h('div', { class: 'pinfo' }, h('div', { class: 'sub' }, I.t('al.tapFlip')));
      stage.append(h('div', { class: 'sub center' }, I.n(i + 1) + ' / ' + I.n(results.length)), h('div', { class: 'flipw' }, fl), info,
        h('div', { class: 'actions' }, h('button', { class: 'btn btn-ghost', id: 'pk-skip', style: { color: 'var(--ink)' }, on: { click: () => { A.sfx('swoosh'); phase = 2; summary(); results.forEach(x => { if (x.setDone) UI.setToast(x.card.set); }); } } }, I.t('al.skip'))));
      function reveal() {
        if (flipped) { if (i < results.length - 1) { i++; A.sfx('swoosh'); showCard(); } else { summary(); } return; }
        flipped = true; fl.classList.add('open'); A.sfx('card_flip'); U.vib('tick');
        setTimeout(() => {
          if (r.card.rar >= 3) { A.sfx('rankup'); U.vib('big'); } else if (r.card.rar === 2) { A.sfx('ach'); U.vib('win'); } else if (r.card.rar === 1) A.sfx('star', { n: 1 }); else A.sfx('coin');
          if (r.card.rar >= 2) { const c = ui.center(fl); ui.confetti(c[0], c[1], r.card.rar >= 3 ? 36 : 20); }
          info.innerHTML = ''; info.appendChild(h('div', { class: 'chip ' + (r.isNew ? 'gold' : 'teal') }, r.isNew ? '🃏 ' + I.t('al.new') : '✂️ ' + I.t('al.dupe', { n: I.n(r.scrap) })));
          if (r.levelUp) info.appendChild(h('div', { class: 'chip rose', style: { marginInlineStart: '6px' } }, '⬆ ' + I.t('al.lvup')));
          if (r.setDone) { UI.setToast(r.card.set); }
        }, 260);
      }
    }
    function open() {
      if (phase !== 0) return; phase = 1; A.sfx('pack_open'); U.vib('big');
      const pe = stage.querySelector('.pack3d'); if (pe) pe.classList.add('burst');
      const c = ui.center(stage); ui.confetti(c[0], c[1] - 40, 24);
      setTimeout(showCard, 520);
    }
    stage.append(h('div', { class: 'sub center' }, I.L([pk.fa, pk.en])), h('button', { class: 'pack3d', id: 'pk-open', on: { click: open } }, h('span', {}, pk.ic)), h('div', { class: 'h2 center', style: { marginTop: '8px' } }, I.t('al.tap')));
    modal = ui.modal({ cls: 'packm', center: true, x: false, dismiss: false, el: stage });
  };
  UI.setToast = sid => { const s = AL.setById(sid); setTimeout(() => ui.toast(I.t('al.setOk') + ' ' + I.L(s), { icon: s.ic, kind: 'gold', ms: 2600 }), 300); };

  /** خریدِ بسته (از آلبوم یا فروشگاه) */
  UI.buyPack = function (kind, after) {
    const p = AL.PACKS[kind], st = ORB.store.state.wallet;
    const afford = p.cost.s ? st.stardust >= p.cost.s : st.crystals >= p.cost.c;
    if (!afford) { A.sfx('error'); ui.toast(I.t('c.nofunds'), { icon: p.cost.s ? '✨' : '💎', kind: 'bad' }); return; }
    const go = () => {
      const r = AL.openPack(kind); if (!r.ok) { A.sfx('error'); return; }
      ORB.store.stat('purchases'); if (ORB.bus) ORB.bus.emit('purchase', 'pack', kind);
      UI.showPack(r.cards, kind, after);
    };
    if (p.cost.c) ui.confirm({ title: I.L([p.fa, p.en]), body: I.t('al.buyq', { p: I.L([p.fa, p.en]), c: '💎 ' + I.n(p.cost.c) }), ok: I.t('c.buy') }).then(ok => { if (ok) go(); }); else go();
  };

  /* ---------- صفحه‌ی آلبوم ---------- */
  function build(p) {
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'al-scroll' }), tabs = h('div', { class: 'tabs', id: 'al-tabs' });
    if (p && p.set) lastSet = p.set;
    el.append(ui.topbar(I.t('al.title'), { back: false, right: ui.curBar() }), tabs, body);
    function render() {
      const keep = body.scrollTop; body.innerHTML = ''; tabs.innerHTML = '';
      const u = AL.unique(), tot = AL.total();
      AL.SETS.forEach(s => { const d = AL.setDone(s.id), new_ = AL.cardsOf(s.id).some(c => ORB.store.state.album.fresh.indexOf(c.id) >= 0); const b = h('button', { class: s.id === lastSet ? 'on' : '', id: 'al-t-' + s.id, on: { click: () => { A.sfx('swoosh'); lastSet = s.id; render(); } } }, s.ic + ' ' + (d ? '✔' : I.n(AL.setOwned(s.id))));
        if (new_) b.appendChild(h('i', { class: 'tdot' })); tabs.appendChild(b); });
      body.appendChild(h('div', { class: 'card dark stitch' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('div', { style: { fontWeight: 900 } }, I.t('al.prog', { a: I.n(u), b: I.n(tot) })), ui.bar(u / tot, '')), h('span', { class: 'chip teal', id: 'al-scrap' }, '✂️ ' + I.n(AL.scrap())))));
      body.appendChild(h('div', { class: 'sect-title' }, '📦 ' + I.t('al.packs')));
      body.appendChild(h('div', { class: 'grid3', id: 'al-packs' }, Object.keys(AL.PACKS).map(k => { const pk = AL.PACKS[k];
        return h('button', { class: 'card link packtile', id: 'al-pk-' + k, on: { click: () => UI.buyPack(k, render) } }, h('span', { class: 'ic' }, pk.ic), h('b', {}, I.L([pk.fa, pk.en])), h('span', { class: 's' }, I.lang === 'en' ? pk.den : pk.dfa), h('span', { class: 'chip ' + (pk.cost.s ? 'gold' : 'sky') }, priceTxt(pk.cost))); })));
      const set = AL.setById(lastSet), cards = AL.cardsOf(lastSet), done = AL.setDone(lastSet), claimed = AL.setClaimed(lastSet), fresh = ORB.store.state.album.fresh;
      body.appendChild(h('div', { class: 'card setcard stitch mt14' + (U.textOn(set.c) === U.INK ? ' ink' : ''), style: { background: 'linear-gradient(135deg,' + set.c[0] + ',' + set.c[1] + ')', color: U.textOn(set.c) } }, h('div', { class: 'row' }, h('span', { style: { fontSize: '2rem' } }, set.ic), h('div', { class: 'grow' }, h('b', {}, I.L(set)), h('div', { class: 'sub', style: { color: 'inherit' } }, I.t('al.prog', { a: I.n(AL.setOwned(lastSet)), b: I.n(cards.length) }))),
        done ? h('button', { class: 'btn btn-sm ' + (claimed ? 'off' : 'btn-paper'), id: 'al-claim', on: { click: () => claimSet(lastSet, render) } }, claimed ? '✔' : '🎁 ' + I.t('al.claimSet')) : h('span', { class: 'chip' }, '🎁 ✨' + I.n(set.reward.s) + ' 💎' + I.n(set.reward.c)))));
      const grid = h('div', { class: 'grid3 cgrid mt14', id: 'al-grid' });
      cards.forEach(c => { const e = cardEl(c, { fresh: fresh.indexOf(c.id) >= 0 }); e.id = 'al-c-' + c.id; e.addEventListener('click', () => { A.sfx('card_flip'); showDetail(c, render); }); grid.appendChild(e); });
      body.appendChild(grid);
      if (AL.unique() === tot) body.appendChild(h('div', { class: 'card hot stitch mt14 center' }, h('b', {}, '🏅 ' + I.t('al.grand')), AL.setClaimed('grand') ? h('div', { class: 'sub' }, '✔') : h('button', { class: 'btn btn-terra mt8', id: 'al-grand', on: { click: () => claimSet('grand', render) } }, '🎁 ' + I.t('al.claimSet'))));
      else body.appendChild(h('div', { class: 'sub center mt14' }, '🏅 ' + I.t('al.grand') + ': ' + I.t('al.grandd')));
      body.scrollTop = keep;
      /* کارت‌های تازه پس از چند لحظه «دیده‌شده» می‌شوند */
      setTimeout(() => { if (!body.isConnected) return; const seen = cards.filter(c => fresh.indexOf(c.id) >= 0); if (seen.length) { seen.forEach(c => AL.markSeen(c.id)); if (ORB.dots) ORB.dots.update(); } }, 1600);
    }
    function claimSet(sid, rerender) {
      const r = AL.claimSet(sid); if (!r.ok) return; A.sfx('unlock'); U.vib('win'); const c = ui.center(body); ui.confetti(c[0], c[1], 34);
      ui.toast(I.t('al.rewardSet', { r: '✨' + I.n(r.rew.s) + ' 💎' + I.n(r.rew.c) }), { icon: '🎁', kind: 'gold' }); rerender();
    }
    render();
    ui.on('card', () => { if (body.isConnected) render(); });
    return el;
  }
  ui.register('album', { nav: 'album', build, enter() { if (A.ready) A.musicMode('calm'); }, leave() { if (A.ready) A.musicMode('menu'); } });
  ORB.albumUI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
