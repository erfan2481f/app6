/* اوربیگامی — ui.js : UI kit (DOM، صفحه‌ها و انتقال، مودال، توست، افکت‌ها، تنظیمات ظاهری) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, bus = ORB.bus, I = ORB.i18n;
  const ui = {};
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  ui.$ = $; ui.$$ = $$;

  /* ---------- ساخت DOM ---------- */
  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else for (const s in v) el.style.setProperty(s.charAt(0) === '-' ? s : s.replace(/[A-Z]/g, c => '-' + c.toLowerCase()), v[s]); }
      else if (k === 'on') { for (const ev in v) el.addEventListener(ev, v[ev]); }
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'data') { for (const d in v) el.dataset[d] = v[d]; }
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
    for (let i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, k) {
    if (k == null || k === false) return;
    if (Array.isArray(k)) { k.forEach(x => add(el, x)); return; }
    el.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
  }
  ui.h = h;
  ui.el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

  /* ---------- نمادها (ایموجی) ---------- */
  ui.IC = { coin: '✨', gem: '💎', star: '★', plane: '✈️', sun: '☀️', moon: '🌙', comet: '☄️', home: '🏠', map: '🗺️', lab: '🔭', album: '📖', more: '☰', gear: '⚙️', fire: '🔥', shield: '🛡️', gift: '🎁', cal: '📅', quest: '📜', trophy: '🏆', user: '👤', shop: '🛍️', tool: '🛠️', hint: '💡', freeze: '❄️', box: '🎶', lock: '🔒', check: '✔️', pack: '📦', bolt: '⚡', eye: '👁️', magnet: '🧲', target: '🎯', league: '🥇', news: '📣', share: '📤', back: '➜', play: '▶', pause: '⏸', retry: '↻', hole: '🕳️', worm: '🌀', gate: '🚪', orbit: '🪐', dust: '✨', book: '📘' };

  /* ---------- صفحه‌ها ---------- */
  const reg = {}; let cur = null; const hist = [];
  const host = () => $('#screens');
  const RM = () => document.documentElement.classList.contains('rm');
  ui.register = (id, def) => { reg[id] = def; };
  ui.current = () => cur;
  ui.screenId = () => (cur ? cur.id : null);

  /** رویدادهای باس که با خروج از صفحه خودکار حذف می‌شوند */
  ui.on = (ev, fn) => { const off = bus.on(ev, fn); if (cur) cur.subs.push(off); return off; };

  const NAV = [
    { id: 'home', ic: '🏠', fa: 'خانه', en: 'Home' },
    { id: 'journey', ic: '🗺️', fa: 'سفر', en: 'Journey' },
    { id: 'sandbox', ic: '🔭', fa: 'ساندباکس', en: 'Sandbox' },
    { id: 'album', ic: '📖', fa: 'آلبوم', en: 'Album' },
    { id: 'more', ic: '☰', fa: 'بیشتر', en: 'More' }
  ];
  ui.buildNav = function () {
    const nav = $('#nav'); nav.innerHTML = ''; nav.setAttribute('aria-label', I.t('nav.label'));
    NAV.forEach(n => {
      const b = h('button', { data: { id: n.id }, on: { click: () => { if (ui.screenId() !== n.id) ui.go(n.id); } } },
        h('span', { class: 'ic' }, n.ic), h('span', {}, I.L([n.fa, n.en])));
      b.appendChild(h('span', { class: 'dot hidden', id: 'navdot-' + n.id }));
      nav.appendChild(b);
    });
  };
  ui.navDot = (id, on) => { const d = $('#navdot-' + id); if (d) d.classList.toggle('hidden', !on); };

  ui.go = function (id, params, opts) {
    opts = opts || {};
    const def = reg[id]; if (!def) { ORB.reportError(new Error('no screen ' + id), 'ui.go'); return; }
    const prev = cur;
    if (prev && !opts.noHistory && !def.nav && !opts.replace) hist.push({ id: prev.id, params: prev.params });
    if (def.nav) hist.length = 0;
    const c = { id, def, el: null, params: params || {}, subs: [] };
    cur = c;   // ui.on داخل build باید به صفحه‌ی تازه وصل شود
    let el;
    try { el = def.build(c.params); } catch (e) { cur = prev; throw e; }
    el.classList.add('screen'); if (!el.id) el.id = 'sc-' + id; if (def.nav) el.classList.add('has-nav');
    c.el = el; host().appendChild(el);
    if (prev) {
      prev.el.classList.add('leave'); const pe = prev.el;
      prev.subs.forEach(off => { try { off(); } catch (e) { /* ignore */ } });
      try { if (prev.def.leave) prev.def.leave(prev.el); } catch (e) { ORB.reportError(e, 'leave'); }
      setTimeout(() => { if (pe.parentNode) pe.parentNode.removeChild(pe); }, RM() ? 0 : 220);
    }
    const nav = $('#nav'); nav.classList.toggle('hide', !def.nav);
    $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.id === def.nav));
    try { if (def.enter) def.enter(el, c.params); } catch (e) { ORB.reportError(e, 'enter:' + id); }
    try { if (ORB.bgfx && ORB.bgfx.hold) ORB.bgfx.hold(!!def.still); } catch (e) { /* ignore */ }
    bus.emit('screen', id, c.params);
    return el;
  };
  ui.back = function () {
    const p = hist.pop();
    if (p) ui.go(p.id, p.params, { noHistory: true, replace: true }); else ui.go('home');
  };
  ui.canBack = () => hist.length > 0;

  /* ---------- مودال ---------- */
  const modals = [];
  ui.modal = function (o) {
    o = o || {};
    const sheet = h('div', { class: 'sheet' + (o.cls ? ' ' + o.cls : '') });
    if (o.el) add(sheet, o.el); if (o.html) sheet.innerHTML = o.html;
    const back = h('div', { class: 'modal' + (o.center ? ' center' : '') }, sheet);
    const m = { el: back, sheet, closed: false, onClose: o.onClose, dismiss: o.dismiss !== false };
    m.close = function (silent) {
      if (m.closed) return; m.closed = true;
      const i = modals.indexOf(m); if (i >= 0) modals.splice(i, 1);
      back.classList.add('closing');
      setTimeout(() => { if (back.parentNode) back.parentNode.removeChild(back); }, RM() ? 0 : 200);
      if (!silent && m.onClose) { try { m.onClose(); } catch (e) { ORB.reportError(e, 'modal.close'); } }
      if (ORB.audio) ORB.audio.sfx('ui_close');
    };
    back.addEventListener('pointerdown', e => { if (e.target === back && m.dismiss) m.close(); });
    if (o.x !== false) { const x = h('button', { class: 'close-x', 'aria-label': ORB.i18n.t('c.close'), on: { click: () => m.close() } }, '✕'); if (m.dismiss) sheet.appendChild(x); }
    $('#modal-root').appendChild(back); modals.push(m);
    if (ORB.audio) ORB.audio.sfx('ui_open');
    return m;
  };
  ui.closeTop = function () { const m = modals[modals.length - 1]; if (m) { if (m.dismiss) m.close(); return true; } return false; };
  ui.closeAllModals = function () { modals.slice().forEach(m => m.close(true)); };
  ui.hasModal = () => modals.length > 0;

  /** پرسش درون‌برنامه‌ای (به‌جای confirm) */
  ui.confirm = function (o) {
    return new Promise(res => {
      let done = false; const fin = v => { if (done) return; done = true; res(v); };
      const m = ui.modal({ center: true, x: false, dismiss: true, onClose: () => fin(false),
        el: h('div', {}, h('div', { class: 'h2 center' }, o.title || ''), o.body ? h('div', { class: 'sub center mt8', html: o.body }) : null,
          h('div', { class: 'actions' },
            h('button', { class: 'btn btn-paper', on: { click: () => { m.close(true); fin(false); } } }, o.cancel || I.t('c.cancel')),
            h('button', { class: 'btn ' + (o.danger ? 'btn-terra' : 'btn-teal'), on: { click: () => { m.close(true); fin(true); } } }, o.ok || I.t('c.ok')))) });
    });
  };
  ui.alert = function (title, body, okText) {
    return new Promise(res => {
      const m = ui.modal({ center: true, x: false, onClose: () => res(), el: h('div', {}, h('div', { class: 'h2 center' }, title), body ? h('div', { class: 'sub center mt8', html: body }) : null, h('div', { class: 'actions' }, h('button', { class: 'btn', on: { click: () => m.close() } }, okText || I.t('c.ok')))) });
    });
  };

  /* ---------- توست و افکت‌ها ---------- */
  ui.toast = function (msg, o) {
    o = o || {}; const root = $('#toast-root');
    while (root.children.length >= 3) root.removeChild(root.firstChild);
    const t = h('div', { class: 'toast ' + (o.kind || '') }, o.icon ? h('span', {}, o.icon) : null, h('span', {}, msg));
    root.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, o.ms || 2200);
  };
  ui.floatText = function (text, x, y, color) {
    const t = h('div', { class: 'float-text', style: { left: x + 'px', top: y + 'px', color: color || '' } }, text);
    $('#fx-root').appendChild(t); setTimeout(() => t.remove(), 1200);
  };
  ui.confetti = function (x, y, n) {
    if (RM()) return; const root = $('#fx-root'), cols = ['#f2b33d', '#d9694a', '#3fa796', '#e58f9e', '#7fb2e0', '#f4e9d4'];
    n = Math.min(n || 28, 40);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 200, el = h('div', { class: 'confetti', style: { left: x + 'px', top: y + 'px', background: cols[i % cols.length], '--dx': Math.cos(a) * d + 'px', '--dy': (Math.sin(a) * d - 60 + Math.random() * 220) + 'px', '--rot': (Math.random() * 900 - 450) + 'deg', animationDelay: Math.random() * .1 + 's' } });
      root.appendChild(el); setTimeout(() => el.remove(), 1800);
    }
  };
  ui.countUp = function (el, from, to, ms, fmt) {
    fmt = fmt || (v => I.n(Math.round(v)));
    if (RM() || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    (function tick(now) {
      const k = Math.min(1, (now - t0) / (ms || 700)); el.textContent = fmt(from + (to - from) * U.easeOutCubic(k));
      if (k < 1 && el.isConnected) requestAnimationFrame(tick); else el.textContent = fmt(to);
    })(t0);
  };
  ui.bump = el => { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
  ui.rect = el => el.getBoundingClientRect();
  ui.center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  /* ---------- اجزای مشترک ---------- */
  ui.starsRow = (n, max, big) => { const w = h('span', { class: 'stars' + (big ? ' big' : '') }); for (let i = 0; i < (max || 3); i++) w.appendChild(h('span', { class: 'star' + (i < n ? ' on' : '') }, '★')); return w; };
  ui.bar = (p, cls) => h('div', { class: 'bar ' + (cls || '') }, h('i', { style: { width: Math.round(U.clamp(p, 0, 1) * 100) + '%' } }));
  ui.switchEl = (on, fn, label) => { const s = h('button', { class: 'switch' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label || '' }); s.addEventListener('click', () => { const v = !s.classList.contains('on'); s.classList.toggle('on', v); s.setAttribute('aria-checked', v ? 'true' : 'false'); if (ORB.audio) ORB.audio.sfx('ui_toggle', { on: v }); fn(v); }); return s; };
  ui.seg = (opts, val, fn) => { const w = h('div', { class: 'seg' }); opts.forEach(o => w.appendChild(h('button', { class: o.v === val ? 'on' : '', on: { click: e => { $$('button', w).forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); fn(o.v); } } }, o.t))); return w; };
  ui.topbar = (title, o) => {
    o = o || {};
    return h('div', { class: 'topbar' }, o.back === false ? null : h('button', { class: 'btn btn-ghost btn-icon btn-sm', 'aria-label': ORB.i18n.t('c.back'), on: { click: () => (o.onBack ? o.onBack() : ui.back()) } }, I.rtl ? '➜' : '⬅'), h('div', { class: 'title' }, title), o.right || null);
  };
  /** نوار ارز زنده */
  ui.curBar = function () {
    const st = ORB.store, mk = (ic, key, to) => {
      const num = h('b', { class: 'num' }, I.n(st.state.wallet[key]));
      const w = h('div', { class: 'cur tap', on: { click: () => to && ui.go(to) } }, h('span', {}, ic), num);
      let last = st.state.wallet[key];
      ui.on('wallet', (k) => { if (k !== key || !w.isConnected) return; const v = st.state.wallet[key]; ui.countUp(num, last, v, 500); last = v; ui.bump(w); });
      ui.on('store:reset', () => { num.textContent = I.n(st.state.wallet[key]); last = st.state.wallet[key]; });
      return w;
    };
    return h('div', { class: 'row gap6' }, mk('✨', 'stardust', 'shop'), mk('💎', 'crystals', 'shop'));
  };

  /* ---------- دست آموزشی ---------- */
  ui.hand = function (parent, x, y, dx, dy) {
    const hd = h('div', { class: 'hand', style: { left: x + 'px', top: y + 'px', '--hx': dx + 'px', '--hy': dy + 'px', animation: (dx || dy ? 'handDrag 2s ease-in-out infinite' : 'handTap 1.1s ease-in-out infinite') } }, '👆');
    parent.appendChild(hd); return hd;
  };

  /* ---------- تنظیمات ظاهری ---------- */
  ui.applySettings = function () {
    const s = ORB.store.state.settings, cl = document.documentElement.classList;
    cl.toggle('rm', !!s.reduceMotion); cl.toggle('cb', !!s.colorblind); cl.toggle('lefty', !!s.lefty);
    document.documentElement.style.setProperty('--ts', String(s.textScale || 1));
    I.lang = s.lang;
    if (ORB.perf) ORB.perf.setMode(s.quality);
    ui.applyTheme();
  };
  ui.applyTheme = function () {
    try {
      const st = ORB.store.state, th = ORB.content && ORB.content.themeById(st.equip.theme);
      if (th) { const r = document.documentElement.style; for (const k in th.css) r.setProperty(k, th.css[k]); document.documentElement.dataset.theme = th.id; }
      if (ORB.bgfx) ORB.bgfx.setTheme(th);
    } catch (e) { ORB.reportError(e, 'theme'); }
  };

  /* ---------- پس‌زمینه‌ی زنده (ستاره‌های سوراخ‌شده روی کاغذ) ---------- */
  const bgfx = ORB.bgfx = (function () {
    let cv, cx, W = 0, H = 0, stars = [], run = false, held = false, gen = 0, last = 0, hue = { star: '#f4e9d4', glow: '#7fb2e0' }, acc = 0;
    function resize() { const d = Math.min(G.devicePixelRatio || 1, 1.5); W = G.innerWidth; H = G.innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); if (!run && stars.length && !bgfx.paused) paint(); }
    function init() {
      cv = $('#bg'); if (!cv) return; cx = cv.getContext('2d'); resize(); G.addEventListener('resize', resize);
      const R = ORB.rng.make('bg');
      for (let i = 0; i < 46; i++) stars.push({ x: R.next(), y: R.next(), r: R.range(1, 2.8), p: R.range(0, 6.28), s: R.range(.4, 1.4), k: R.int(0, 2), d: R.range(.2, 1) });
      start();
    }
    function paint() {
      cx.clearRect(0, 0, W, H);
      const rm = document.documentElement.classList.contains('rm');
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i], tw = rm ? .7 : .55 + .45 * Math.sin(acc * s.s + s.p), x = s.x * W, y = ((s.y + (rm ? 0 : acc * 0.004 * s.d)) % 1) * H;
        cx.globalAlpha = .25 + .55 * tw * s.d; cx.fillStyle = hue.star;
        if (s.k === 0) { cx.beginPath(); cx.arc(x, y, s.r, 0, 6.283); cx.fill(); }
        else { const r = s.r * 2.2; cx.beginPath(); cx.moveTo(x, y - r); cx.lineTo(x + r * .28, y - r * .28); cx.lineTo(x + r, y); cx.lineTo(x + r * .28, y + r * .28); cx.lineTo(x, y + r); cx.lineTo(x - r * .28, y + r * .28); cx.lineTo(x - r, y); cx.lineTo(x - r * .28, y - r * .28); cx.closePath(); cx.fill(); }
      }
      cx.globalAlpha = 1;
    }
    /* هر start یک «نسل» می‌سازد؛ فراخوانیِ rAFِ مانده از نسلِ قبل (stop و start در یک فریم) خودش را رها می‌کند، پس هرگز دو حلقه هم‌زمان نمی‌چرخد */
    function start() {
      if (run || !cx || held) return; run = true; last = performance.now(); const g = ++gen;
      const cb = t => { if (!run || g !== gen) return; requestAnimationFrame(cb); if (t - last < 66) return; acc += (t - last) / 1000; last = t; paint(); };
      requestAnimationFrame(cb);
    }
    function stop() { run = false; gen++; }
    bus.on('hidden', stop); bus.on('visible', () => { if (!bgfx.paused && !held) start(); });
    /* hold: در صفحه‌های تمام‌بوم (بازی/ساندباکس/جعبه‌ی موزیکال) حلقه می‌ایستد ولی آخرین فریمِ ستاره‌ها می‌ماند (بدونِ rAF و بدونِ بازرسمِ لایه‌ی تمام‌صفحه) */
    const bgfx = { init, start, stop, paused: false, hold(v) { v = !!v; if (v === held) return; held = v; if (v) stop(); else if (!bgfx.paused) start(); }, setTheme(th) { if (th && th.bg) hue = th.bg; }, pause(v) { bgfx.paused = v; if (v) { stop(); if (cx) cx.clearRect(0, 0, W, H); } else start(); } };
    return bgfx;
  })();

  /* ---------- لمس: صدای دکمه‌ها (تفویض رویداد) ---------- */
  ui.bindPress = function () {
    document.addEventListener('pointerdown', e => {
      const t = e.target.closest && e.target.closest('.btn,.round-btn,.tap,#nav button,.seg button,.tabs button,.switch,.card.link,.launch-btn');
      if (!t || t.classList.contains('silent')) return;
      if (ORB.audio && !t.classList.contains('off')) ORB.audio.sfx('ui_tap');
      U.vib('tick');
    }, true);
  };

  ORB.ui = ui;
})(typeof window !== 'undefined' ? window : globalThis);
