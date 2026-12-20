#!/usr/bin/env python3
"""سنجشِ هزینه‌ی هر فریم (JS داخلِ rAF) در سنگین‌ترین صحنه‌ها — کروم headless روی CPU (نه گوشیِ واقعی).
گزارش: میانگین/صدکِ ۹۵/بیشینه‌ی میلی‌ثانیه‌ی هر فریم + FPSِ واقعی. معیار: p95 ≤ ۶ms (تا حدودِ ۳–۵ برابر کندتر بودنِ گوشی‌های میان‌رده بجا می‌ماند)."""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(os.environ.get('W', 412)); H = int(os.environ.get('H', 915)); DPR = float(os.environ.get('DPR', 2))
INIT = """
(function () {
  var raf = window.requestAnimationFrame, by = {}, order = [], frames = 0, t0 = performance.now(), on = false;
  window.requestAnimationFrame = function (cb) {
    return raf.call(window, function (ts) {
      var a = performance.now(); try { cb(ts); } finally { if (on) { var c = performance.now() - a; if (!(ts in by)) { by[ts] = 0; order.push(ts); } by[ts] += c; } }
    });
  };
  window.__perf = {
    start: function () { by = {}; order = []; t0 = performance.now(); on = true; },
    stop: function () {
      on = false; var el = (performance.now() - t0) / 1000, a = order.map(function (k) { return by[k]; }).sort(function (x, y) { return x - y; });
      var n = a.length, sum = a.reduce(function (p, c) { return p + c; }, 0);
      return { fps: +(n / el).toFixed(1), n: n, avg: +(sum / Math.max(1, n)).toFixed(2), p95: +(a[Math.floor(n * 0.95)] || 0).toFixed(2), max: +(a[n - 1] || 0).toFixed(2) };
    }
  };
})();
"""
s = Session(W, H, dpr=DPR)
s.page.add_init_script(INIT)
rows = []

def measure(name, secs):
    s.js('window.__perf.start()'); s.sleep(int(secs * 1000)); r = s.js('window.__perf.stop()'); r['name'] = name; rows.append(r)
    print('%-34s fps=%5.1f  avg=%5.2fms  p95=%5.2fms  max=%6.2fms  (n=%d)' % (name, r['fps'], r['avg'], r['p95'], r['max'], r['n']), flush=True)

def close_modals():
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)

try:
    s.open(); s.sleep(500); s.js(SEED); s.page.click('#sp-start'); s.sleep(1000); close_modals(); s.sleep(600)
    measure('home (پس‌زمینه‌ی زنده)', 4)
    s.js('ORB.ui.go("journey",null,{replace:true})'); s.sleep(900); close_modals(); measure('journey', 3)
    # بازی: دنیای ۴ با اجرامِ بیشتر؛ ساعتِ جاری + پیش‌نمایشِ مسیر
    for tag, wi in (('play 3-5 (نشانه‌گیری)', (3, 5)), ('play 5-16 (غول)', (5, 16))):
        s.js('ORB.play.startCamp(%d,%d)' % wi); s.sleep(2400); close_modals(); s.sleep(300)
        s.js('(function(){var ps=ORB.play.session();ps.S.aim.a=ps.m.sol.a;ps.S.aim.p=ps.m.sol.p;ps.dirty=true;})()'); s.sleep(300)
        measure(tag, 4)
        s.page.click('#pl-launch', force=True); s.sleep(300); measure(tag.split(' (')[0] + ' (پرواز)', 4)
        s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(700); close_modals()
    # ساندباکس: بیشترین جرم، سرعت ۱۶×
    s.js('ORB.ui.go("sandbox",null,{replace:true})'); s.sleep(900); close_modals()
    s.page.click('#sb-menu'); s.sleep(450); s.page.click('#sbp-swarm'); s.sleep(1500); close_modals()
    n = s.js('(function(){var el=document.querySelector(".sbtop .chip,.chip");return el?el.textContent:"";})()')
    measure('sandbox swarm (×۱)', 4)
    for _ in range(4):
        s.page.click('#sb-speed', force=True); s.sleep(200)
    measure('sandbox swarm (سرعتِ بالا)', 4)
    s.js('ORB.ui.go("musicbox",null,{replace:true})'); s.sleep(900); close_modals()
    s.page.click('#mb-pre'); s.sleep(450); s.page.click('#mb-p-orrery'); s.sleep(1500); close_modals()
    measure('musicbox orrery', 4)
    print('errors:', s.jserrors())
finally:
    s.close()
worst = max(r['p95'] for r in rows)
print('\nبدترین p95: %.2f ms  → %s' % (worst, 'OK' if worst <= 6.0 else 'سنگین'))
sys.exit(0 if worst <= 6.0 else 1)
