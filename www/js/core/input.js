/* اوربیگامی — input.js : ورودی یکپارچه (لمس/ماوس)، دکمه‌های نگه‌داشتنی، دکمه‌ی بازگشت */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const bus = ORB.bus;
  const input = {};

  /** اتصال یک اشاره‌گر به عنصر. handlers: {down(x,y,e), move(x,y,e), up(x,y,e), cancel(e)} با مختصات CSS نسبت به عنصر. */
  input.attach = function (el, h) {
    let id = null;
    el.style.touchAction = 'none';
    const pos = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = e => {
      if (id !== null) return; id = e.pointerId;
      try { el.setPointerCapture(id); } catch (x) { /* ignore */ }
      const p = pos(e); if (h.down) h.down(p[0], p[1], e);
    };
    const move = e => { if (e.pointerId !== id) return; const p = pos(e); if (h.move) h.move(p[0], p[1], e); };
    const up = e => { if (e.pointerId !== id) return; id = null; const p = pos(e); if (h.up) h.up(p[0], p[1], e); };
    const cancel = e => { if (e.pointerId !== id) return; id = null; if (h.cancel) h.cancel(e); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel);
    return function detach() {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', cancel);
    };
  };

  /** دکمه‌ی نگه‌داشتنی: fn(n) با n=شماره‌ی تکرار؛ شتاب‌گیرنده */
  input.hold = function (el, fn, o) {
    o = o || {}; let t1 = 0, t2 = 0, n = 0, active = false;
    const stop = () => { active = false; clearTimeout(t1); clearInterval(t2); n = 0; el.classList.remove('pressed'); };
    const start = e => {
      if (active) return; active = true; n = 0; el.classList.add('pressed'); if (e && e.preventDefault) e.preventDefault();
      fn(n++);
      t1 = setTimeout(() => { let rate = o.rate || 70; t2 = setInterval(() => { if (!active) return; fn(n++); if (n > 14 && rate > 35) { clearInterval(t2); rate = 35; t2 = setInterval(() => active && fn(n++), rate); } }, rate); }, o.delay || 340);
    };
    el.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, stop));
    return stop;
  };

  /** دکمه‌ی بازگشت سخت‌افزاری/صفحه‌کلید → رویداد 'back' */
  input.initBack = function () {
    document.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Backspace' && e.target === document.body) bus.emit('back'); });
    try {
      const App = G.Capacitor && G.Capacitor.Plugins && G.Capacitor.Plugins.App;
      if (App && App.addListener) App.addListener('backButton', () => bus.emit('back'));
    } catch (e) { /* خارج از کپاسیتور */ }
  };
  input.exitApp = function () { try { const App = G.Capacitor.Plugins.App; if (App && App.exitApp) App.exitApp(); } catch (e) { /* ignore */ } };

  ORB.input = input;
})(typeof window !== 'undefined' ? window : globalThis);
