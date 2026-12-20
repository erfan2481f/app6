#!/usr/bin/env python3
"""بازبینیِ رفع‌های دورِ ۳ در مرورگرِ واقعی (۳۶۰×۶۴۰ پیش‌فرض):
  ۱) «نکته‌ی ضربه‌ی کمکی» فقط یک‌بار و فقط وقتی شارژِ شتاب/ترمز هست نمایش داده می‌شود؛
  ۲) دکمه‌ی 🎲 تعویضِ وظیفه قیمتش را روی خودش و در aria-label نشان می‌دهد، در کارت جا می‌شود، و واقعاً ۴۰✨ کم می‌کند؛
  ۳) برچسب‌های دسترس‌پذیریِ ناوبری/مکث (فارسی و انگلیسی).
استفاده: python3 tools/qa/late_checks.py   (خروجی ≠ ۰ یعنی خطا)"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(os.environ.get('W', 360)); H = int(os.environ.get('H', 640))
s = Session(W, H, dpr=1)
fails = []


def check(label, cond, extra=''):
    print(('  ✔ ' if cond else '  ✘ ') + label + ((' — ' + str(extra)) if extra and not cond else ''))
    if not cond: fails.append(label)


def close_modals():
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)


def solve_exact():
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;ps.clock=0;ps.S.aim.a=m.sol.a;ps.S.aim.p=m.sol.p;ps.S.aim.q=null;ps.dirty=true;})()'); s.sleep(300)


try:
    s.open(); s.sleep(400); s.js(SEED)
    s.js("setInterval(function(){var ps=ORB.play.session();if(ps&&ps.state==='fly')ps.acc=Math.max(ps.acc,0.1);},16)")
    s.page.click('#sp-start'); s.sleep(900); close_modals()

    print('— نکته‌ی ضربه‌ی کمکی')
    s.js('(function(){var S=ORB.store.state;delete S.tips.nudge;})()')
    # بدونِ شارژ: نباید نمایش داده شود
    s.js('(function(){var S=ORB.store.state;if(S.skills)S.skills.nudge=0;})()')
    s.js('ORB.play.startCamp(1,2)'); s.sleep(2200); close_modals()
    solve_exact(); s.page.click('#pl-launch', force=True); s.sleep(700)
    check('بدونِ شارژ: نکته نیامد', not s.js('!!document.querySelector(".coach")') or 'ضربه' not in (s.js('(document.querySelector(".coach")||{}).textContent||""') or '') and 'Boost' not in (s.js('(document.querySelector(".coach")||{}).textContent||""') or ''))
    check('بدونِ شارژ: پرچمِ tips.nudge ثبت نشد', not s.js('!!ORB.store.state.tips.nudge'))
    s.sleep(6000)
    # با شارژ
    s.js('ORB.ui.closeAllModals()'); close_modals()
    s.js('(function(){var S=ORB.store.state;S.skills=S.skills||{};S.skills.nudge=1;})()')
    cur = s.js('ORB.workshop.perk("nudge")')
    check('شارژِ ضربه‌ی کمکی در آزمون برقرار شد (perk>0)', cur and cur > 0, cur)
    s.js('ORB.play.startCamp(1,3)'); s.sleep(2200); close_modals()
    solve_exact(); s.page.click('#pl-launch', force=True); s.sleep(700)
    txt = s.js('(document.querySelector(".coach")||{}).textContent||""')
    check('با شارژ: نکته‌ی ضربه‌ی کمکی نمایش داده شد', bool(txt) and ('شتاب' in txt or 'boost' in txt.lower()), txt)
    check('با شارژ: tips.nudge یک‌بار ثبت شد', s.js('ORB.store.state.tips.nudge') == 1)
    s.shot('late_nudge_tip')
    # پرتابِ دوم نباید دوباره بیاید
    s.sleep(5600)
    for _ in range(120):
        s.sleep(250)
        if s.js('!!document.querySelector("#r-retry, #r-next, #o-retry")'): break
    s.sleep(1500)
    if s.js('!!document.querySelector("#r-retry")'):
        s.page.click('#r-retry'); s.sleep(2200); close_modals()
        solve_exact(); s.page.click('#pl-launch', force=True); s.sleep(700)
        txt2 = s.js('(document.querySelector(".coach")||{}).textContent||""')
        check('پرتابِ دوم: نکته تکرار نشد', not txt2 or not ('شتاب' in txt2 and 'ترمز' in txt2), txt2)
    s.js('ORB.ui.closeAllModals()'); s.sleep(300)

    print('— دکمه‌ی تعویضِ وظیفه (🎲)')
    s.js('(function(){var q=ORB.store.state.quests;q.d.list=[];ORB.quests.refresh();})()')   # وظایفِ تازه (نیمه‌کاره) تا دکمه‌ی تعویض همیشه باشد
    s.js("ORB.ui.go('home')"); s.sleep(700); s.js("ORB.ui.go('quests')"); s.sleep(900); close_modals()
    info = s.js("""(function(){
      var b=document.querySelector('#q-d-0-rr'); if(!b) return null;
      var r=b.getBoundingClientRect(), row=b.closest('.card,.row,li,div'); var pr=b.parentElement.getBoundingClientRect();
      return {txt:b.textContent, aria:b.getAttribute('aria-label'), x:r.left, rr:r.right, w:r.width, h:r.height, vw:document.documentElement.clientWidth, pl:pr.left, pr:pr.right,
              sw:document.documentElement.scrollWidth, wrap:getComputedStyle(b).whiteSpace};
    })()""")
    check('دکمه‌ی تعویضِ وظیفه وجود دارد', info is not None)
    if info:
        check('متنِ دکمه قیمت را نشان می‌دهد (۴۰)', '۴۰' in info['txt'], info['txt'])
        check('aria-label قیمت را می‌گوید', '۴۰' in (info['aria'] or ''), info['aria'])
        check('هدفِ لمس ≥۴۴px', info['h'] >= 44 - 0.5 and info['w'] >= 44 - 0.5, (info['w'], info['h']))
        check('دکمه از لبه‌ی صفحه بیرون نمی‌زند', info['x'] >= -0.5 and info['rr'] <= info['vw'] + 0.5, info)
        check('سرریزِ افقیِ صفحه نیست', info['sw'] <= info['vw'] + 1, info)
    s.shot('late_quests_reroll')
    before = s.js('ORB.store.state.wallet.stardust')
    t0 = s.js("(document.querySelector('#q-d-0-rr')||{}).closest ? (document.querySelector('#q-d-0-rr').closest('.card,.row,li,div')||{}).textContent : ''")
    s.js('(function(){var S=ORB.store.state;S.wallet.stardust=Math.max(S.wallet.stardust,500);})()')
    before = s.js('ORB.store.state.wallet.stardust')
    s.page.click('#q-d-0-rr', force=True); s.sleep(600)
    after = s.js('ORB.store.state.wallet.stardust')
    check('تعویض دقیقاً ۴۰✨ کم کرد', before - after == 40, (before, after))
    toast = s.js('(document.querySelector(".toast")||{}).textContent||""')
    check('پس از تعویض بازخوردِ دیداری هست (toast)', bool(toast), toast)
    # کمبودِ موجودی
    s.js('(function(){var S=ORB.store.state;S.wallet.stardust=10;})()')
    s.js('ORB.ui.closeAllModals()'); s.sleep(400)
    b2 = s.js('ORB.store.state.wallet.stardust')
    rid = s.js("(function(){var b=document.querySelector('[id^=\"q-d-\"][id$=\"-rr\"]');return b?b.id:null;})()")
    check('دکمه‌ی تعویضِ دیگری برای آزمونِ کمبودِ موجودی هست', bool(rid), rid)
    if rid:
        s.page.click('#' + rid, force=True); s.sleep(500)
        check('با موجودیِ کم: چیزی کم نشد', s.js('ORB.store.state.wallet.stardust') == b2, (b2, s.js('ORB.store.state.wallet.stardust')))
        check('با موجودیِ کم: پیامِ «کمبودِ موجودی» آمد', bool(s.js('(document.querySelector(".toast")||{}).textContent||""')))

    print('— برچسب‌های دسترس‌پذیری')
    nav = s.js("(document.querySelector('nav')||{getAttribute:function(){return null}}).getAttribute('aria-label')")
    check('ناوبری برچسبِ فارسی دارد', nav and any('\u0600' <= c <= '\u06ff' for c in nav), nav)
    s.js("ORB.store.state.settings.lang='en'; ORB.ui.applySettings(); ORB.ui.buildNav(); ORB.ui.go('quests')"); s.sleep(700)
    nav = s.js("(document.querySelector('nav')||{getAttribute:function(){return null}}).getAttribute('aria-label')")
    check('ناوبری در انگلیسی برچسبِ انگلیسی دارد', nav and nav.isascii(), nav)
    bk = s.js("(document.querySelector('.topbar [aria-label]')||{getAttribute:function(){return null}}).getAttribute('aria-label')")
    check('دکمه‌ی بازگشت در انگلیسی «Back» است (نه فارسی)', bk is None or bk.isascii(), bk)
    rr = s.js("(document.querySelector('#q-d-0-rr')||{getAttribute:function(){return null}}).getAttribute('aria-label')")
    check('برچسبِ تعویض در انگلیسی انگلیسی است', rr is None or (not any('\u0600' <= c <= '\u06ff' for c in rr) and '40' in rr), rr)
    s.js("ORB.store.state.settings.lang='fa'; ORB.ui.applySettings(); ORB.ui.buildNav()"); s.sleep(300)

    errs = s.jserrors()
    check('بدونِ خطای JS', not errs, errs[:3])
finally:
    s.close()
print('\nنتیجه:', 'همه‌چیز درست' if not fails else '%d خطا: %s' % (len(fails), fails))
sys.exit(1 if fails else 0)
