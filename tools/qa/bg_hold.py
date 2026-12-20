#!/usr/bin/env python3
"""پس‌زمینه‌ی زنده: (۱) در خانه می‌چرخد، (۲) در بازی/ساندباکس/جعبه‌ی موزیکال می‌ایستد ولی ستاره‌ها روی بوم می‌مانند، (۳) با رفت‌وآمدِ سریع هرگز دو حلقه نمی‌شود،
(۴) پس از hidden/visible فقط در صفحه‌های غیرتمام‌بوم دوباره راه می‌افتد، (۵) تغییرِ اندازه‌ی پنجره در حالتِ ایستاده خالی نمی‌شود."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

INIT = r"""
(function () {
  var raf = window.requestAnimationFrame, n = 0;
  window.requestAnimationFrame = function (cb) { return raf.call(window, function (ts) { n++; cb(ts); }); };
  window.__rafN = function () { var x = n; n = 0; return x; };
  window.__bgPx = function () { var c = document.getElementById('bg'), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, k = 0; for (var i = 3; i < d.length; i += 4 * 9) if (d[i] > 8) k++; return k; };
  window.__bgSig = function () { var c = document.getElementById('bg'), x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, h = 0; for (var i = 3; i < d.length; i += 4 * 7) h = (h * 31 + d[i]) | 0; return h; };
})();
"""
fails = []
def check(label, cond, extra=''):
    print(('  ✔ ' if cond else '  ✘ ') + label + ((' — ' + str(extra)) if extra and not cond else ''), flush=True)
    if not cond: fails.append(label)

s = Session(412, 915, dpr=2)
s.page.add_init_script(INIT)
def rate(ms=1500):
    s.js('window.__rafN()'); s.sleep(ms); return s.js('window.__rafN()') * 1000.0 / ms
def close_modals():
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(200)
try:
    s.open(); s.sleep(500); s.js(SEED); s.page.click('#sp-start'); s.sleep(1000); close_modals(); s.sleep(500)
    s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(1200); close_modals()
    r_home = rate(); print('   خانه: %.0f rAF/s' % r_home)
    check('در خانه فقط یک حلقه می‌چرخد (≈۶۰ فراخوانی/ثانیه)', 35 <= r_home <= 75, r_home)
    sig1 = s.js('window.__bgSig()'); s.sleep(900); sig2 = s.js('window.__bgSig()')
    check('در خانه ستاره‌ها زنده‌اند (بوم تغییر می‌کند)', sig1 != sig2)
    check('در خانه ستاره روی بوم هست', s.js('window.__bgPx()') > 15, s.js('window.__bgPx()'))

    for name, go in (('بازی', 'ORB.play.startCamp(1,2)'), ('ساندباکس', 'ORB.ui.go("sandbox",null,{replace:true})'), ('جعبه‌ی موزیکال', 'ORB.ui.go("musicbox",null,{replace:true})')):
        s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(700); close_modals()
        s.js(go); s.sleep(1800); close_modals(); s.sleep(300)
        r = rate(); sg1 = s.js('window.__bgSig()'); s.sleep(800); sg2 = s.js('window.__bgSig()')
        print('   %s: %.0f rAF/s' % (name, r))
        check('%s: فقط حلقه‌ی خودش می‌چرخد (پس‌زمینه ایستاده)' % name, r <= 75, r)
        check('%s: ستاره‌های پس‌زمینه ثابت‌اند ولی از بین نرفته‌اند' % name, sg1 == sg2 and s.js('window.__bgPx()') > 15, (sg1, sg2, s.js('window.__bgPx()')))

    # رفت‌وآمدِ سریع (چند بار در یک فریم) نباید حلقه‌ی اضافه بسازد
    s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(600); close_modals()
    s.js('(function(){for(var i=0;i<40;i++){ORB.ui.go("sandbox",null,{replace:true});ORB.ui.go("home",null,{replace:true});}})()'); s.sleep(1500); close_modals()
    r = rate(); print('   پس از ۴۰ رفت‌وآمدِ هم‌زمان: %.0f rAF/s' % r)
    check('پس از رفت‌وآمدِ سریع باز هم فقط یک حلقه (نه ۲+)', r <= 75, r)
    s.js('(function(){for(var i=0;i<25;i++){ORB.bus.emit("hidden");ORB.bus.emit("visible");}})()'); s.sleep(1200)
    r = rate(); print('   پس از ۲۵ بارِ hidden/visible: %.0f rAF/s' % r)
    check('پس از hidden/visible هم‌پشت فقط یک حلقه', r <= 75, r)

    # hidden/visible داخل بازی: پس‌زمینه نباید زنده شود
    s.js('ORB.play.startCamp(1,2)'); s.sleep(1800); close_modals()
    s.js('ORB.bus.emit("hidden")'); s.sleep(300); s.js('ORB.bus.emit("visible")'); s.sleep(900); close_modals()
    r = rate(); print('   بازی پس از hidden/visible: %.0f rAF/s' % r)
    check('در بازی پس از visible پس‌زمینه دوباره راه نمی‌افتد', r <= 75, r)

    # تغییرِ اندازه در حالتِ ایستاده: بوم نباید خالی شود
    s.page.set_viewport_size({'width': 380, 'height': 760}); s.sleep(900)
    check('تغییرِ اندازه در بازی: ستاره‌ها دوباره روی بوم کشیده می‌شوند', s.js('window.__bgPx()') > 10, s.js('window.__bgPx()'))
    s.page.set_viewport_size({'width': 412, 'height': 915}); s.sleep(700)
    s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(900); close_modals()
    r = rate(); check('بازگشت به خانه: پس‌زمینه دوباره زنده است', 35 <= r <= 75 and s.js('window.__bgSig()') != s.js('(function(){return 0})()'), r)
    errs = s.jserrors(); check('بدونِ خطای JS', not errs, errs[:4])
finally:
    s.close()
print('\nنتیجه:', 'همه‌چیز درست' if not fails else '%d مشکل: %s' % (len(fails), '؛ '.join(fails)))
sys.exit(1 if fails else 0)
