#!/usr/bin/env python3
"""حاکمِ کیفیتِ تصویر در مرورگرِ واقعی:
 ۱) ردیفِ «کیفیتِ تصویر» در تنظیمات هست؛ انتخابِ هر گزینه ذخیره می‌شود و دقتِ بومِ بازی/ساندباکس/جعبه‌ی موزیکال را همان‌طور عوض می‌کند.
 ۲) خودکار + CPU عادی ← هیچ افتی ندارد. خودکار + CPU ۶× کُند ← پله پایین می‌آید و فریم‌ریت بهتر می‌شود.
 ۳) کدِ خروجی/ورودی و بازنشانی گزینه را درست نگه می‌دارند؛ هیچ خطای JS نیست."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

fails = []
def check(label, cond, extra=''):
    print(('  ✔ ' if cond else '  ✘ ') + label + ((' — ' + str(extra)) if extra and not cond else ''), flush=True)
    if not cond: fails.append(label)

s = Session(412, 915, dpr=2)
cdp = s.ctx.new_cdp_session(s.page)
def close_modals():
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(200)
def cw(sel): return s.js('document.querySelector(%r).width' % sel)
def fps(secs=2.0):
    s.js('(function(){window.__n=0;var f=function(){window.__n++;window.__r=requestAnimationFrame(f)};window.__r=requestAnimationFrame(f)})()'); s.sleep(int(secs * 1000))
    n = s.js('window.__n'); s.js('cancelAnimationFrame(window.__r)'); return n / secs
try:
    s.open(); s.sleep(500); s.js(SEED); s.page.click('#sp-start'); s.sleep(1000); close_modals(); s.sleep(400)
    s.js('ORB.ui.go("settings")'); s.sleep(700)
    check('ردیفِ «کیفیتِ تصویر» در تنظیمات هست', s.js('!!document.getElementById("st-quality")'))
    nb = s.js('document.querySelectorAll("#st-quality .seg button").length'); check('چهار گزینه: خودکار/بالا/متوسط/کم', nb == 4, nb)
    check('پیش‌فرض «خودکار» است', s.js('ORB.store.state.settings.quality') == 'auto' and s.js('ORB.perf.mode()') == 'auto')
    labels = s.js('Array.from(document.querySelectorAll("#st-quality .seg button")).map(b=>b.textContent)')
    check('برچسب‌های فارسی درست‌اند', labels == ['خودکار', 'بالا', 'متوسط', 'کم'], labels)
    expect = {'high': 824, 'mid': 618, 'low': 515}   # عرضِ بومِ بازی = 412 × (2 × ضریب)
    sbw, mbw = {}, {}
    for idx, mode in ((1, 'high'), (2, 'mid'), (3, 'low')):
        s.page.click('#st-quality .seg button:nth-child(%d)' % (idx + 1)); s.sleep(300)
        check('گزینه‌ی %s ذخیره می‌شود و به حاکم می‌رسد' % mode, s.js('ORB.store.state.settings.quality') == mode and s.js('ORB.perf.mode()') == mode)
        s.js('ORB.play.startCamp(1,2)'); s.sleep(1500); close_modals()
        w = cw('#gc'); check('بازی (%s): عرضِ بوم %d' % (mode, expect[mode]), abs(w - expect[mode]) <= 2, w)
        s.js('ORB.ui.go("sandbox",null,{replace:true})'); s.sleep(1000); close_modals()
        sbw[mode] = cw('#sb-cv'); check('ساندباکس (%s): بوم ساخته شد' % mode, sbw[mode] > 0, sbw[mode])
        s.js('ORB.ui.go("musicbox",null,{replace:true})'); s.sleep(900); close_modals()
        mbw[mode] = cw('#mb-cv'); check('جعبه‌ی موزیکال (%s): بوم ساخته شد' % mode, mbw[mode] > 0, mbw[mode])
        s.js('ORB.ui.go("settings",null,{replace:true})'); s.sleep(600)
    check('ساندباکس: دقتِ بوم با کیفیت کم می‌شود (بالا > متوسط > کم)', sbw['high'] > sbw['mid'] > sbw['low'], sbw)
    check('جعبه‌ی موزیکال: دقتِ بوم با کیفیت کم می‌شود (بالا > متوسط > کم)', mbw['high'] > mbw['mid'] > mbw['low'], mbw)
    # بازگشت به خودکار
    s.page.click('#st-quality .seg button:nth-child(1)'); s.sleep(300)
    check('بازگشت به «خودکار»', s.js('ORB.perf.mode()') == 'auto' and s.js('ORB.perf.level()') == 0)
    # کدِ خروجی/ورودی
    s.page.click('#st-quality .seg button:nth-child(3)'); s.sleep(200)
    code = s.js('ORB.store.exportCode()'); s.js('ORB.store.state.settings.quality="high"; ORB.ui.applySettings()')
    r = s.js('ORB.store.importCode(%r)' % code); s.js('ORB.ui.applySettings()')
    check('کدِ خروجی/ورودی گزینه‌ی کیفیت را نگه می‌دارد', s.js('ORB.store.state.settings.quality') == 'mid' and s.js('ORB.perf.mode()') == 'mid', r)
    s.js('ORB.store.state.settings.quality="{}"; ORB.store.saveNow(); ORB.store.load(); ORB.ui.applySettings()')
    check('مقدارِ خراب به «خودکار» برمی‌گردد', s.js('ORB.store.state.settings.quality') == 'auto' and s.js('ORB.perf.mode()') == 'auto')

    # --- خودکار: CPU عادی ← بدونِ افت
    s.js('ORB.play.startCamp(5,16)'); s.sleep(9000); close_modals()
    check('خودکار + CPU عادی: پله ۰ می‌ماند', s.js('ORB.perf.level()') == 0, s.js('ORB.perf.level()'))
    f1 = fps(); w1 = cw('#gc'); print('   عادی: %.1f fps، عرض بوم %d' % (f1, w1))
    # --- خودکار: CPU ۶× کُند ← افت و بهبود
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
    s.js('ORB.play.startCamp(5,16)'); s.sleep(2000); close_modals()
    f_before = fps(2.0); lv0 = s.js('ORB.perf.level()'); print('   ×۶ ابتدا: %.1f fps، پله %d' % (f_before, lv0))
    s.sleep(30000)
    lv = s.js('ORB.perf.level()'); f_after = fps(2.5); w2 = cw('#gc'); lk = s.js('ORB.perf.locked()')
    print('   ×۶ پس از ۳۰ ثانیه: %.1f fps، پله %d، قفل=%s، عرض بوم %d' % (f_after, lv, lk, w2))
    check('خودکار + ۶× کُند: دست‌کم یک پله پایین آمد', lv >= 1, lv)
    check('دقتِ بوم واقعاً کم شد', w2 < w1, (w1, w2))
    check('فریم‌ریت بعد از افت بهتر از پیش از آن است', f_after > f_before * 1.08, (f_before, f_after))
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
    # با رفتن به صفحه‌ای دیگر و برگشت، پله‌ی یادگرفته‌شده می‌ماند (تا پایانِ نشست)
    s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(800); s.js('ORB.play.startCamp(1,3)'); s.sleep(1500); close_modals()
    check('پله‌ی یادگرفته‌شده در بازیِ بعدی هم می‌ماند', s.js('ORB.perf.level()') == lv, s.js('ORB.perf.level()'))
    errs = s.jserrors(); check('بدونِ خطای JS', not errs, errs[:4])
finally:
    s.close()
print('\nنتیجه:', 'همه‌چیز درست' if not fails else '%d مشکل: %s' % (len(fails), '؛ '.join(fails)))
sys.exit(1 if fails else 0)
