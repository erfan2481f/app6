/* اوربیگامی — errors.js : مدیریت خطا با پیام دوستانه و حالت امن */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const log = ORB.errors = [];
  let shown = 0, lastShow = 0, overlay = null;
  const TEST = (typeof navigator !== 'undefined' && navigator.webdriver) || /[?&]test=1/.test(G.location ? G.location.search : '');

  function fallbackDialog(msg) {
    if (overlay || typeof document === 'undefined') return;
    overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(8,12,28,.8);padding:24px;direction:rtl;font-family:Tahoma,system-ui,sans-serif';
    overlay.innerHTML = '<div style="background:#f4e9d4;color:#2b2118;border-radius:22px;padding:22px;max-width:380px;text-align:center;box-shadow:0 8px 0 rgba(0,0,0,.3)"><div style="font-size:42px">🧻</div><div style="font-weight:900;font-size:19px;margin:6px 0">کاغذ کمی چروک شد!</div><div style="font-size:14px;line-height:1.8;margin-bottom:14px">اتفاق کوچکی افتاد، ولی پیشرفتت امن است. با «ادامه» به صفحه‌ی اصلی برمی‌گردیم.</div><button id="err-ok" style="padding:12px 28px;border-radius:14px;border:0;background:#f2b33d;font-weight:900;font-size:16px;box-shadow:0 4px 0 #cf8f1a">ادامه</button></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('#err-ok').onclick = function () { overlay.remove(); overlay = null; ORB.safeMode(); };
  }

  ORB.reportError = function (e, where) {
    try {
      const msg = (e && (e.stack || e.message)) || String(e);
      log.push({ t: Date.now(), where: where || '', msg: String(msg).slice(0, 600) });
      if (log.length > 30) log.shift();
      if (typeof console !== 'undefined') console.error('[ORB]', where || '', e);
      if (TEST) { (G.__errors = G.__errors || []).push(String(msg).slice(0, 300)); return; }
      const now = Date.now();
      if (now - lastShow < 8000 || shown >= 4) return;
      lastShow = now; shown++;
      try { if (ORB.store && ORB.store.state && ORB.store.state.wallet) ORB.store.saveNow(); } catch (x) { /* ignore */ }
      try { if (ORB.bus) ORB.bus.emit('error:friendly'); } catch (x) { /* ignore */ }
      fallbackDialog(msg);
    } catch (x) { /* هیچ‌وقت خودِ مدیریت خطا نباید خطا بدهد */ }
  };

  /** حالت امن: بستن مودال‌ها، توقف بازی/صدا، بازگشت به خانه */
  ORB.safeMode = function () {
    try { if (ORB.bus) ORB.bus.emit('safe'); } catch (x) { /* ignore */ }
    try { if (ORB.ui) { ORB.ui.closeAllModals(); ORB.ui.go('home'); } } catch (x) { /* ignore */ }
  };

  G.addEventListener('error', function (ev) { ORB.reportError(ev.error || new Error(ev.message), 'onerror'); });
  G.addEventListener('unhandledrejection', function (ev) { ORB.reportError(ev.reason || new Error('promise'), 'promise'); });
  ORB.isTest = TEST;
})(typeof window !== 'undefined' ? window : globalThis);
