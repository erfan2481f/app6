/* اوربیگامی — shopui.js : فروشگاه (امروز/بسته‌ها/ظاهر/ابزار) و کارگاه (درخت ارتقا) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, Sh = ORB.shop, WK = ORB.workshop, C = ORB.content, h = ui.h;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const svg = (w, hh, inner) => { const el = document.createElementNS(SVGNS, 'svg'); el.setAttribute('viewBox', '0 0 ' + w + ' ' + hh); el.innerHTML = inner; return el; };
  let tab = 'today', ckind = 'skin';

  I.add({
    'sh.title': ['فروشگاه', 'Shop'], 'sh.today': ['امروز', 'Today'], 'sh.packs': ['بسته‌ها', 'Packs'], 'sh.look': ['ظاهر', 'Looks'], 'sh.items': ['ابزار', 'Items'],
    'sh.k.skin': ['هواپیما', 'Planes'], 'sh.k.theme': ['تم', 'Themes'], 'sh.k.trail': ['ردِ بخیه', 'Trails'], 'sh.k.avatar': ['آواتار', 'Avatars'],
    'sh.off': ['{n}٪ تخفیف', '{n}% off'], 'sh.sold': ['خریدی ✔', 'Bought ✔'], 'sh.refresh': ['تا پیشنهادهای تازه: {t}', 'New offers in {t}'], 'sh.reroll': ['پیشنهادهای تازه · {n} 💎', 'New offers · {n} 💎'],
    'sh.buy': ['خرید', 'Buy'], 'sh.equip': ['بپوش', 'Equip'], 'sh.on': ['پوشیده', 'Equipped'], 'sh.pro': ['PRO', 'PRO'], 'sh.rank': ['رتبه‌ی {n}', 'Rank {n}'], 'sh.bought': ['خریدی! 🎉', 'Purchased! 🎉'],
    'sh.confirm': ['«{n}» را به {p} می‌خری؟', 'Buy “{n}” for {p}?'], 'sh.have': ['داری: {n}', 'Owned: {n}'], 'sh.cap': ['به سقف رسیده‌ای', 'You are at the cap'], 'sh.earn': ['✨ را با مأموریت، چالش روزانه و رصدخانه به دست می‌آوری.', 'Earn ✨ from missions, daily challenges and the observatory.'],
    'sh.proT': ['ویژه‌ی PRO', 'PRO only'], 'sh.proB': ['این مورد جزو بخشِ PRO است. بخشِ PRO هنوز در دسترس نیست؛ همه‌ی بخش‌های دیگرِ بازی کامل و رایگان‌اند.', 'This item belongs to PRO, which is not available yet. Everything else in the game is complete and free.'],
    'sh.rarity': ['نادری', 'Rarity'], 'sh.bundle': ['بسته‌ی ویژه', 'Special bundle'], 'sh.cardsGot': ['{n} کارت', '{n} cards'],
    'wk.title': ['کارگاه', 'Workshop'], 'wk.lv': ['{a}/{b}', '{a}/{b}'], 'wk.max': ['کامل', 'Max'], 'wk.up': ['ارتقا · {n} ✨', 'Upgrade · {n} ✨'], 'wk.sum': ['{a} از {b} سطح', '{a} of {b} levels'],
    'wk.done': ['ارتقا انجام شد!', 'Upgraded!'], 'wk.next': ['سطح بعد:', 'Next:'], 'wk.now': ['اکنون:', 'Now:'], 'wk.none': ['هنوز ارتقا نخریده‌ای', 'Not upgraded yet']
  });

  /* ---------- پیش‌نمایش‌ها ---------- */
  function planeArt(sk) {
    const s = svg(100, 64, '<polygon points="96,32 8,4 42,32" fill="' + sk.c1 + '"/><polygon points="96,32 8,60 42,32" fill="' + sk.c2 + '"/><polygon points="96,32 42,32 22,44" fill="' + sk.c3 + '"/><polyline points="8,4 42,32 8,60" fill="none" stroke="rgba(43,33,24,.25)" stroke-width="1.5"/>');
    s.setAttribute('class', 'pv-plane' + (sk.fx ? ' fx-' + sk.fx : '')); return s;
  }
  function trailArt(tr) {
    const base = 'M6 40 C 28 8, 52 60, 74 28 S 100 20, 108 24'; let inner = '';
    switch (tr.style) {
      case 'dots': inner = '<path d="' + base + '" fill="none" stroke="#f4e9d4" stroke-width="4" stroke-linecap="round" stroke-dasharray="0.1 9"/>'; break;
      case 'ink': inner = '<path d="' + base + '" fill="none" stroke="#2b2118" stroke-width="3.5" stroke-linecap="round"/>'; break;
      case 'stars': inner = '<path d="' + base + '" fill="none" stroke="rgba(244,233,212,.25)" stroke-width="2"/><text x="14" y="30" font-size="12" fill="#ffd77a">✦</text><text x="44" y="42" font-size="10" fill="#f4e9d4">✦</text><text x="74" y="26" font-size="12" fill="#ffd77a">✦</text><text x="96" y="30" font-size="9" fill="#f4e9d4">✦</text>'; break;
      case 'gold': inner = '<path d="' + base + '" fill="none" stroke="#f2b33d" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="9 5"/>'; break;
      case 'rainbow': inner = '<defs><linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#e58f9e"/><stop offset=".33" stop-color="#f2b33d"/><stop offset=".66" stop-color="#3fa796"/><stop offset="1" stop-color="#7fb2e0"/></linearGradient></defs><path d="' + base + '" fill="none" stroke="url(#rb)" stroke-width="5" stroke-linecap="round"/>'; break;
      default: inner = '<path d="' + base + '" fill="none" stroke="#f4e9d4" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 5"/>';
    }
    const s = svg(114, 64, inner); s.setAttribute('class', 'pv-trail'); return s;
  }
  function themeArt(t) { return h('div', { class: 'pv-theme', style: { background: 'linear-gradient(180deg,' + t.arena.top + ',' + t.arena.bot + ')' } }, h('span', { style: { background: t.arena.hole } }), h('i', { style: { borderColor: t.arena.orbit } })); }
  function preview(kind, it) {
    if (kind === 'skin') return planeArt(it);
    if (kind === 'trail') return trailArt(it);
    if (kind === 'theme') return themeArt(it);
    return h('div', { class: 'pv-av' }, it.ic);
  }
  const priceTxt = p => (p.s ? '✨ ' + I.n(p.s) : p.c ? '💎 ' + I.n(p.c) : I.t('c.free'));
  const hms = s => U.pad2(Math.floor(s / 3600)) + ':' + U.pad2(Math.floor(s / 60) % 60) + ':' + U.pad2(s % 60);

  /* ---------- خرید با تأیید ---------- */
  function confirmBuy(name, price) {
    if (price.c || (price.s && price.s >= 600)) return ui.confirm({ title: name, body: I.t('sh.confirm', { n: name, p: priceTxt(price) }), ok: I.t('c.buy') });
    return Promise.resolve(true);
  }
  function fail(err, price) {
    A.sfx('error'); U.vib('fail');
    if (err === 'funds') ui.toast(I.t('c.nofunds') + (price && price.c ? '' : ' · ' + I.t('sh.earn')), { icon: price && price.c ? '💎' : '✨', kind: 'bad', ms: 2800 });
    else if (err === 'cap') ui.toast(I.t('sh.cap'), { icon: '🛡️', kind: 'bad' });
    else if (err === 'rank') ui.toast(I.t('c.reqRank', { r: '' }), { kind: 'bad' });
  }
  function proModal() { ui.alert('🦋 ' + I.t('sh.proT'), I.t('sh.proB')); }

  /* ---------- فروشگاه ---------- */
  function buildShop(p) {
    if (p && p.tab) tab = p.tab;
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'sh-scroll' }), tabs = h('div', { class: 'tabs', id: 'sh-tabs' }); let tmr = 0;
    el.append(ui.topbar(I.t('sh.title'), { right: ui.curBar() }), tabs, body);

    function offerCard(o) {
      const sold = !!ORB.store.state.shop.bought[o.id]; let title, art, sub = '';
      if (o.type === 'cos') { const it = C.item(o.kind, o.item); title = I.L(it); art = preview(o.kind, it); sub = I.t('sh.k.' + o.kind); }
      else if (o.type === 'bundle') { title = I.L([o.fa, o.en]); art = h('div', { class: 'pv-av' }, o.ic); sub = I.t('sh.bundle'); }
      else { const pk = ORB.album.PACKS[o.pack]; title = I.L([pk.fa, pk.en]); art = h('div', { class: 'pv-av' }, pk.ic); sub = I.lang === 'en' ? pk.den : pk.dfa; }
      const ok = Sh.afford(o.price);
      return h('div', { class: 'card sitem offer stitch' + (sold ? ' sold' : ''), id: 'sh-' + o.id }, h('span', { class: 'ribbon' }, I.t('sh.off', { n: I.n(o.off) })), h('div', { class: 'pv' }, art), h('b', {}, title), h('span', { class: 's' }, sub),
        sold ? h('span', { class: 'chip teal' }, I.t('sh.sold')) : h('button', { class: 'btn btn-sm pricebtn ' + (ok ? 'btn-terra' : 'btn-paper'), id: 'sh-' + o.id + '-buy', on: { click: () => buyOffer(o, title) } }, h('s', { class: 'was' }, priceTxt(o.was)), h('span', { class: 'px' }, priceTxt(o.price))));
    }
    function buyOffer(o, title) {
      confirmBuy(title, o.price).then(yes => {
        if (!yes) return; const r = Sh.buyOffer(o.id); if (!r.ok) { fail(r.err, o.price); return; }
        A.sfx('coin'); U.vib('coin'); ui.toast(I.t('sh.bought'), { icon: '🛍️', kind: 'gold' });
        if (o.type === 'cos' && o.kind !== 'avatar') { Sh.equip(o.kind, o.item); if (o.kind === 'theme') ui.applyTheme(); }
        if (r.cards) ORB.albumUI.showPack(r.cards, r.pack, render); else render();
      });
    }
    function render() {
      const keep = body.scrollTop; body.innerHTML = ''; tabs.innerHTML = '';
      [['today', 'sh.today', '🏷️'], ['packs', 'sh.packs', '📦'], ['look', 'sh.look', '🎨'], ['items', 'sh.items', '🧰']].forEach(t => tabs.appendChild(h('button', { class: tab === t[0] ? 'on' : '', id: 'sh-t-' + t[0], on: { click: () => { A.sfx('swoosh'); tab = t[0]; render(); } } }, t[2] + ' ' + I.t(t[1]))));
      if (tab === 'today') {
        const offs = Sh.offers();
        body.appendChild(h('div', { class: 'grid2 offers', id: 'sh-offers' }, offs.slice(0, 2).map(offerCard)));
        body.appendChild(h('div', { class: 'mt14' }, offerCard(offs[2])));
        body.appendChild(h('div', { class: 'row mt14', style: { justifyContent: 'space-between', flexWrap: 'wrap', rowGap: '8px' } }, h('span', { class: 'sub', id: 'sh-timer' }, ''),
          h('button', { class: 'btn btn-sm btn-sky', id: 'sh-reroll', style: { flex: '0 0 auto' }, on: { click: () => { const r = Sh.reroll(); if (!r.ok) { fail('funds', { c: 1 }); return; } A.sfx('swoosh'); ui.toast(I.t('sh.reroll', { n: I.n(Sh.REROLL_GEMS) }), { icon: '🔄' }); render(); } } }, '🔄 ' + I.t('sh.reroll', { n: I.n(Sh.REROLL_GEMS) }))));
        tickT();
      } else if (tab === 'packs') {
        body.appendChild(h('div', { class: 'list' }, Object.keys(ORB.album.PACKS).map(k => { const pk = ORB.album.PACKS[k], ok = Sh.afford(pk.cost);
          return h('div', { class: 'item', id: 'sh-pack-' + k }, h('div', { class: 'ic' }, pk.ic), h('div', { class: 'meta' }, h('b', {}, I.L([pk.fa, pk.en])), h('span', {}, I.lang === 'en' ? pk.den : pk.dfa)), h('button', { class: 'btn btn-sm ' + (ok ? 'btn-terra' : 'btn-paper'), id: 'sh-pack-' + k + '-buy', on: { click: () => ORB.albumUI.buyPack(k, render) } }, priceTxt(pk.cost))); })));
        body.appendChild(h('div', { class: 'sub center mt14' }, '📖 ' + I.t('al.prog', { a: I.n(ORB.album.unique()), b: I.n(ORB.album.total()) }) + ' · ✂️ ' + I.n(ORB.album.scrap())));
        body.appendChild(h('div', { class: 'center mt8' }, h('button', { class: 'btn btn-ghost btn-sm', id: 'sh-toalbum', on: { click: () => ui.go('album') } }, '📖 ' + I.t('al.title'))));
      } else if (tab === 'look') {
        body.appendChild(ui.seg(['skin', 'theme', 'trail', 'avatar'].map(k => ({ v: k, t: I.t('sh.k.' + k) })), ckind, v => { ckind = v; render(); }));
        const grid = h('div', { class: 'grid2 mt14', id: 'sh-grid' });
        C.kinds[ckind].forEach(it => grid.appendChild(cosCard(ckind, it)));
        body.appendChild(grid);
      } else {
        body.appendChild(h('div', { class: 'list', id: 'sh-cons' }, Sh.CONS.map(x => { const have = ORB.store.state.inv[x.inv], capped = x.cap && have + x.n > x.cap, ok = Sh.afford(x.cost) && !capped;
          return h('div', { class: 'item', id: 'sh-c-' + x.id }, h('div', { class: 'ic' }, x.ic), h('div', { class: 'meta' }, h('b', {}, I.L([x.fa, x.en])), h('span', {}, I.lang === 'en' ? x.den : x.dfa), h('span', { class: 'chip', style: { marginTop: '3px' } }, I.t('sh.have', { n: I.n(have) }))),
            h('button', { class: 'btn btn-sm ' + (ok ? 'btn-terra' : 'btn-paper'), id: 'sh-c-' + x.id + '-buy', on: { click: () => buyCons(x) } }, priceTxt(x.cost))); })));
      }
      body.scrollTop = keep;
    }
    function tickT() { const t = body.querySelector('#sh-timer'); if (t) t.textContent = I.t('sh.refresh', { t: I.d(hms(ORB.cal.secToMidnight())) }); }
    function buyCons(x) {
      confirmBuy(I.L([x.fa, x.en]), x.cost).then(yes => { if (!yes) return; const r = Sh.buyCons(x.id); if (!r.ok) { fail(r.err, x.cost); return; } A.sfx('coin'); U.vib('coin'); ui.toast(I.t('sh.bought'), { icon: x.ic, kind: 'gold' }); render(); });
    }
    function cosCard(kind, it) {
      const stt = Sh.state(kind, it), rc = C.RARITY[it.rar != null ? it.rar : 0] || C.RARITY[0];
      let btn;
      if (stt === 'equipped') btn = h('span', { class: 'chip teal' }, '✔ ' + I.t('sh.on'));
      else if (stt === 'owned') btn = h('button', { class: 'btn btn-sm btn-teal', id: 'sh-eq-' + it.id, on: { click: () => { Sh.equip(kind, it.id); if (kind === 'theme') ui.applyTheme(); A.sfx('unlock'); render(); } } }, I.t('sh.equip'));
      else if (stt === 'pro') btn = h('button', { class: 'btn btn-sm btn-ghost', style: { color: 'var(--ink)' }, id: 'sh-pro-' + it.id, on: proModal }, '🔒 ' + I.t('sh.pro'));
      else if (stt === 'rank') btn = h('span', { class: 'chip' }, '🔒 ' + I.t('sh.rank', { n: I.n(it.req.rank) }));
      else { const ok = Sh.afford(it.price || {}); btn = h('button', { class: 'btn btn-sm ' + (ok ? 'btn-terra' : 'btn-paper'), id: 'sh-buy-' + it.id, on: { click: () => buyCos(kind, it) } }, priceTxt(it.price || {})); }
      return h('div', { class: 'card sitem stitch' + (stt === 'equipped' ? ' eq' : ''), id: 'sh-i-' + it.id }, h('span', { class: 'rdot', style: { background: rc.c }, title: I.L(rc) }), h('div', { class: 'pv' }, preview(kind, it)), h('b', {}, I.L(it)), h('span', { class: 's' }, I.L(rc)), btn);
    }
    function buyCos(kind, it) {
      confirmBuy(I.L(it), it.price).then(yes => { if (!yes) return; const r = Sh.buyCosmetic(kind, it.id); if (!r.ok) { fail(r.err, it.price); return; }
        A.sfx('coin'); U.vib('coin'); ui.toast(I.t('sh.bought'), { icon: '🛍️', kind: 'gold' }); Sh.equip(kind, it.id); if (kind === 'theme') ui.applyTheme(); render(); });
    }
    render(); tmr = setInterval(() => { if (!el.isConnected) { clearInterval(tmr); return; } tickT(); }, 1000);
    ui.on('wallet', () => { if (el.isConnected && !ui.hasModal()) setTimeout(render, 700); });
    return el;
  }
  ui.register('shop', { build: buildShop });

  /* ---------- کارگاه ---------- */
  let wbr = 'eye';
  function buildWorkshop() {
    const el = h('div', {}), body = h('div', { class: 'scroll', id: 'wk-scroll' }), tabs = h('div', { class: 'tabs', id: 'wk-tabs' });
    el.append(ui.topbar(I.t('wk.title'), { right: ui.curBar() }), tabs, body);
    function node(n) {
      const lv = WK.level(n.id), cost = WK.nextCost(n.id), ok = cost != null && ORB.store.state.wallet.stardust >= cost, br = WK.BRANCHES.filter(b => b.id === n.br)[0];
      const nowTxt = lv > 0 ? WK.describe(n.id, I.lang, lv) : null, nextTxt = lv < n.max ? WK.describe(n.id, I.lang, lv + 1) : null;
      return h('div', { class: 'item wnode' + (lv >= n.max ? ' done' : ''), id: 'wk-n-' + n.id, style: { borderInlineStart: '5px solid ' + br.c } }, h('div', { class: 'ic' }, n.ic),
        h('div', { class: 'meta' }, h('b', {}, I.L([n.fa, n.en])), h('span', {}, nextTxt || nowTxt), h('span', { class: 'pips' }, Array.apply(null, Array(n.max)).map((_, k) => h('i', { class: k < lv ? 'on' : '' })), h('em', {}, I.t('wk.lv', { a: I.n(lv), b: I.n(n.max) })))),
        cost == null ? h('span', { class: 'chip teal' }, '✔ ' + I.t('wk.max')) : h('button', { class: 'btn btn-sm ' + (ok ? 'btn-terra' : 'btn-paper'), id: 'wk-b-' + n.id, on: { click: () => buy(n) } }, '✨ ' + I.n(cost)));
    }
    function buy(n) {
      const r = WK.buy(n.id); if (!r.ok) { if (r.err === 'funds') fail('funds', { s: r.need }); return; }
      A.sfx('unlock'); U.vib('win'); const b = body.querySelector('#wk-n-' + n.id); if (b) { const c = ui.center(b); ui.confetti(c[0], c[1], 22); }
      ui.toast(I.t('wk.done') + ' ' + I.L([n.fa, n.en]), { icon: n.ic, kind: 'gold' }); render();
    }
    function render() {
      const keep = body.scrollTop; body.innerHTML = ''; tabs.innerHTML = '';
      WK.BRANCHES.forEach(b => tabs.appendChild(h('button', { class: wbr === b.id ? 'on' : '', id: 'wk-t-' + b.id, on: { click: () => { A.sfx('swoosh'); wbr = b.id; render(); } } }, b.ic + ' ' + I.L(b))));
      body.appendChild(h('div', { class: 'card dark stitch' }, h('div', { style: { fontWeight: 900 } }, '🛠️ ' + I.t('wk.sum', { a: I.n(WK.owned()), b: I.n(WK.totalLevels()) })), ui.bar(WK.owned() / WK.totalLevels(), '')));
      body.appendChild(h('div', { class: 'list mt14', id: 'wk-list' }, WK.NODES.filter(n => n.br === wbr).map(node)));
      body.scrollTop = keep;
    }
    render();
    ui.on('wallet', () => { if (el.isConnected) setTimeout(render, 500); });
    return el;
  }
  ui.register('workshop', { build: buildWorkshop });
})(typeof window !== 'undefined' ? window : globalThis);
