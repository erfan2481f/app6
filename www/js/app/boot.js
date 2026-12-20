/* اوربیگامی — boot.js : راه‌اندازی، صفحه‌ی آغاز، داستان آغازین، دکمه‌ی بازگشت، چرخه‌ی دیده‌شدن */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const ui = ORB.ui, I = ORB.i18n, A = ORB.audio, bus = ORB.bus, h = ui.h;
  const boot = {};
  let exitArmed = false, started = false;

  /* بافت کاغذ: نویز + الیاف، یک‌بار روی بوم کوچک و تکرار با CSS */
  function makeGrain() {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), d = x.createImageData(96, 96), rr = ORB.rng.make('grain');
      for (let i = 0; i < d.data.length; i += 4) { const v = rr.next() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 16 + rr.next() * 22; }
      x.putImageData(d, 0, 0); x.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const px = rr.next() * 96, py = rr.next() * 96, a = rr.next() * 6.28, l = 6 + rr.next() * 14; x.strokeStyle = rr.chance(.5) ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.07)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
      document.documentElement.style.setProperty('--grain', 'url(' + c.toDataURL('image/png') + ')');
    } catch (e) { ORB.reportError(e, 'grain'); }
  }

  /* ---------- آغاز ---------- */
  function startApp() {
    if (started) return; started = true;
    try { A.init(); A.musicStart(); A.musicMode('menu'); A.setTempo(84); A.sfx('ui_open'); } catch (e) { ORB.reportError(e, 'audio'); }
    const st = ORB.store.state;
    if (!st.flags.intro) ui.go('intro'); else { ui.go('home'); setTimeout(afterHome, 650); }
  }
  /** پاپ‌آپ‌های روزانه پس از ورود به خانه */
  function afterHome() {
    if (ui.screenId() !== 'home') return;
    const st = ORB.store.state, rec = ORB.store.recovered; ORB.store.recovered = null;
    const chain = [];
    if (rec) chain.push(() => ui.alert('🧻', I.t(rec === 'backup' ? 'sp.rec' : 'sp.corrupt')));
    chain.push(() => (ORB.dailyUI ? ORB.dailyUI.notice() : false));
    const last = () => {                      // برای بازیکنِ تازه تا پایانِ آموزش هیچ پنجره‌ای نمی‌پرد
      if (ui.screenId() !== 'home' || ui.hasModal() || !st.flags.tutorial) return;
      if (ORB.daily && ORB.daily.canClaim()) { ORB.daily.openCalendar(true); return; }
      if (ORB.news && ORB.news.unseen()) ORB.news.open();
    };
    const run = i => {
      if (i >= chain.length) { last(); return; }
      let r = null; try { r = chain[i](); } catch (e) { ORB.reportError(e, 'afterHome'); }
      if (r && r.then) r.then(() => setTimeout(() => run(i + 1), 240)); else run(i + 1);
    };
    run(0);
  }
  boot.afterHome = afterHome;

  ui.register('splash', {
    build() {
      const first = !ORB.store.state.flags.intro;
      return h('div', { class: 'splash', id: 'sc-splash' }, ORB.logoArt(), h('div', { class: 'h1 logo-title' }, I.t('app.name')), h('div', { class: 'sub', style: { maxWidth: '280px' } }, I.t('app.tag')),
        h('button', { class: 'btn btn-lg', id: 'sp-start', on: { click: startApp } }, '▶ ' + I.t(first ? 'sp.start' : 'sp.continue')), h('div', { class: 'sub ver' }, 'v1.0'));
    }
  });

  /* ---------- داستان آغازین (۳ اسلاید) ---------- */
  ui.register('intro', {
    build() {
      const S = [['📜', 'in.1t', 'in.1'], ['📖', 'in.2t', 'in.2'], ['✈️', 'in.3t', 'in.3']]; let idx = 0;
      const box = h('div', {}), dots = h('div', { class: 'dots' }), btn = h('button', { class: 'btn btn-lg', id: 'in-next' });
      const done = () => { const st = ORB.store.state; st.flags.intro = true; ORB.store.touch(); ORB.play.startCamp(1, 1); };
      function show() {
        box.innerHTML = ''; box.appendChild(h('div', { class: 'slide' }, h('div', { class: 'art' }, S[idx][0]), h('div', { class: 't' }, I.t(S[idx][1])), h('div', { class: 'tx' }, I.t(S[idx][2]))));
        dots.innerHTML = ''; S.forEach((_, k) => dots.appendChild(h('i', { class: k === idx ? 'on' : '' })));
        btn.textContent = idx === S.length - 1 ? '🚀 ' + I.t('in.go') : I.t('c.next') + ' ' + (I.rtl ? '◀' : '▶');
      }
      btn.addEventListener('click', () => { A.sfx('swoosh'); if (idx < S.length - 1) { idx++; show(); } else done(); });
      show();
      return h('div', { class: 'intro', id: 'sc-intro' }, h('button', { class: 'btn btn-ghost btn-sm skip', id: 'in-skip', on: { click: done } }, I.t('c.skip')), box, dots, btn);
    }
  });

  /* ---------- بازگشت ---------- */
  function onBack() {
    if (ui.closeTop()) return;
    const id = ui.screenId();
    if (id === 'play') { ORB.play.pause(); return; }
    if (id === 'splash' || id === 'intro') return;
    if (ui.current() && ui.current().def.onBack && ui.current().def.onBack(ui.current().el)) return;
    if (ui.canBack()) { ui.back(); return; }
    if (id !== 'home') { ui.go('home'); return; }
    if (exitArmed) { ORB.store.saveNow(); ORB.input.exitApp(); return; }
    exitArmed = true; ui.toast(I.t('c.exit'), { icon: '👋' }); setTimeout(() => { exitArmed = false; }, 2000);
  }

  /** هر شروع/بازگشت: روزِ تقویمی را پردازش می‌کند (سپر/استریک، ماموریت‌ها، پیشنهادهای فروشگاه) */
  let lastDay = -1;
  function dayTick() {
    try {
      if (ORB.daily) ORB.daily.process();
      if (ORB.quests) ORB.quests.refresh();
      if (ORB.shop) ORB.shop.refresh();
      lastDay = ORB.cal.day();
    } catch (e) { ORB.reportError(e, 'dayTick'); }
  }
  /** بازگشت از پس‌زمینه: اگر روز عوض شده، خانه را تازه می‌کنیم و اعلان‌های روز نو را نشان می‌دهیم */
  function onResume() {
    if (!started) return;
    const was = lastDay; dayTick();
    if (ORB.cal.day() === was) return;
    if (ORB.dots) ORB.dots.update();
    if (ui.screenId() === 'home' && !ui.hasModal()) { ui.go('home', null, { replace: true }); setTimeout(afterHome, 500); }
  }

  boot.start = function () {
    try {
      ORB.store.load(); makeGrain(); ui.applySettings(); ui.buildNav(); ORB.bgfx.init(); ORB.input.initBack(); ui.bindPress();
      document.addEventListener('visibilitychange', () => { if (document.hidden) { ORB.store.saveNow(); bus.emit('hidden'); } else bus.emit('visible'); });
      bus.on('visible', onResume);
      G.addEventListener('pagehide', () => ORB.store.saveNow());
      try { const App = G.Capacitor && G.Capacitor.Plugins && G.Capacitor.Plugins.App; if (App && App.addListener) App.addListener('appStateChange', s => { if (s && s.isActive === false) { ORB.store.saveNow(); bus.emit('hidden'); } else bus.emit('visible'); }); } catch (e) { /* خارج از کپاسیتور */ }
      bus.on('back', onBack);
      document.addEventListener('contextmenu', e => e.preventDefault());
      dayTick();
      if (ORB.rules) ORB.rules.refillHints();
      if (ORB.achievements) ORB.achievements.init();
      ui.go('splash');
      if (ORB.dots) ORB.dots.update();
      bus.emit('booted');
    } catch (e) { ORB.reportError(e, 'boot'); }
  };
  ORB.boot = boot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot.start); else boot.start();
})(typeof window !== 'undefined' ? window : globalThis);
