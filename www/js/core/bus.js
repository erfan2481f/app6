/* اوربیگامی — bus.js : گذرگاه رویداد ساده */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const map = {};
  const bus = {
    on(ev, fn) { (map[ev] = map[ev] || []).push(fn); return () => bus.off(ev, fn); },
    off(ev, fn) { const a = map[ev]; if (!a) return; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); },
    once(ev, fn) { const off = bus.on(ev, function () { off(); fn.apply(null, arguments); }); return off; },
    emit(ev, a, b, c) {
      const arr = map[ev]; if (!arr) return;
      for (let i = 0, l = arr.slice(); i < l.length; i++) { try { l[i](a, b, c); } catch (e) { if (ORB.reportError) ORB.reportError(e, 'bus:' + ev); else if (typeof console !== 'undefined') console.error(e); } }
    },
    count(ev) { return (map[ev] || []).length; }
  };
  ORB.bus = bus;
  if (typeof module !== 'undefined' && module.exports) module.exports = bus;
})(typeof window !== 'undefined' ? window : globalThis);
