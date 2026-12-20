#!/usr/bin/env python3
"""آزمونِ «جریانِ چندمأموریتی» — همان چیزی که میمون و دودِ تک‌صفحه نمی‌دیدند:
برد → «بعدی» → پرتابِ فعال؟ · باخت → «تلاش دوباره» → پرتابِ فعال؟ · برد → «تلاش دوباره» · بی‌پایان → بعدی.
هر بار باید: دکمه‌ی پرتاب .off نباشد، خوشه‌ی کنترل و خوانشِ زاویه پنهان نباشد و حالتِ بازی aim باشد؛ سپس واقعاً پرتاب شود.
استفاده: python3 tools/qa/flow.py            (خروجی ≠ ۰ یعنی خطا)"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(os.environ.get('W', 412)); H = int(os.environ.get('H', 915))
s = Session(W, H, dpr=1)
fails = []

STATE = """(function () {
  var ps = ORB.play.session(); if (!ps) return null;
  var l = document.querySelector('#pl-launch'), c = document.querySelector('#pl-cluster'), r = document.querySelector('#pl-readout');
  return { st: ps.state, mode: ps.mode, w: ps.w, i: ps.i, n: ps.n, off: !!(l && l.classList.contains('off')), cluster: !!(c && !c.classList.contains('hidden')),
           readout: !!(r && !r.classList.contains('hidden')) && !!(document.querySelector('#pl-read') || {}).textContent, left: ps.shotsMax - ps.launches, launches: ps.launches, modal: ORB.ui.hasModal() };
})()"""


def check(label, cond, extra=''):
    print(('  ✔ ' if cond else '  ✘ ') + label + ((' — ' + str(extra)) if extra and not cond else ''))
    if not cond: fails.append(label)


def fresh(label):
    st = s.js(STATE)
    check(label + ': حالت aim', st and st['st'] == 'aim', st)
    check(label + ': دکمه‌ی پرتاب فعال', st and not st['off'], st)
    check(label + ': کنترل‌ها و خوانش دیده می‌شوند', st and st['cluster'] and st['readout'], st)
    return st


def solve_exact():
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;ps.clock=0;ps.S.aim.a=m.sol.a;ps.S.aim.p=m.sol.p;ps.S.aim.q=null;ps.dirty=true;})()'); s.sleep(350)


def solve_wrong():
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;ps.shotsMax=1;ps.clock=0;ps.S.aim.a=Math.max(ORB.phys.ANG_MIN,Math.min(ORB.phys.ANG_MAX,m.sol.a+0.7));ps.S.aim.p=Math.min(1,m.sol.p*0.5+0.1);ps.S.aim.q=null;ps.dirty=true;})()'); s.sleep(350)


def launch_and_wait():
    s.page.click('#pl-launch', force=True)
    for _ in range(120):
        s.sleep(250)
        if s.js('!!document.querySelector("#r-retry, #r-next, #o-retry, #e-again")'): break
    s.sleep(1900)


def close_modals():
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)


try:
    s.open(); s.sleep(400); s.js(SEED)
    # شتاب‌دهنده‌ی آزمون: در پرواز هر فریم ۶ گامِ شبیه‌سازی (۶ برابرِ زمانِ واقعی) تا پروازهای طولانی (مثلاً باخت با گردشِ دور خورشید) کوتاه شوند
    s.js("setInterval(function(){var ps=ORB.play.session();if(ps&&ps.state==='fly')ps.acc=Math.max(ps.acc,0.1);},16)")
    s.page.click('#sp-start'); s.sleep(900); close_modals()

    print('— اردو: ۱‑۲ → برد → «بعدی»')
    s.js('ORB.play.startCamp(1,2)'); s.sleep(2500); close_modals()
    fresh('شروعِ ۱‑۲')
    solve_exact(); launch_and_wait()
    check('نتیجه: دکمه‌ی «بعدی» هست (برد)', s.js('!!document.querySelector("#r-next")'))
    s.page.click('#r-next'); s.sleep(2300); close_modals()
    st = fresh('پس از «بعدی»')
    check('رفت به مأموریتِ ۱‑۳', st and st['w'] == 1 and st['i'] == 3, st)
    solve_exact(); launch_and_wait()
    check('پس از «بعدی»: پرتابِ واقعی انجام شد و نتیجه آمد', s.js('!!document.querySelector("#r-retry")'))

    print('— باخت → «تلاش دوباره»')
    s.page.click('#r-retry'); s.sleep(2000); close_modals()
    fresh('تلاش دوباره پس از برد')
    solve_wrong(); launch_and_wait()
    check('نتیجه‌ی باخت: پنجره‌ی «پرتاب‌هایت تمام شد» آمد و «بعدی» ندارد', s.js('!!document.querySelector("#o-retry")') and not s.js('!!document.querySelector("#r-next")'))
    s.page.click('#o-retry'); s.sleep(2000); close_modals()
    st = fresh('تلاش دوباره پس از باخت')
    check('شمارِ پرتاب‌ها صفر شد', st and st['launches'] == 0, st)
    solve_exact(); launch_and_wait()
    check('پس از «تلاش دوباره»: پرتابِ واقعی کار می‌کند', s.js('!!document.querySelector("#r-next")'))

    print('— بی‌پایان: برد → موجِ بعدی (خودکار)')
    s.js('ORB.ui.closeAllModals()'); s.sleep(300); s.js('ORB.play.startEndless()'); s.sleep(2500); close_modals()
    fresh('شروعِ بی‌پایان')
    solve_exact(); s.page.click('#pl-launch', force=True)
    for _ in range(120):
        s.sleep(250)
        st = s.js(STATE)
        if st and st['n'] >= 1 and st['st'] == 'aim': break
    s.sleep(500)
    st = fresh('موجِ دومِ بی‌پایان'); check('شماره‌ی موج بالا رفت', st and st['n'] >= 1, st)
    solve_exact(); s.page.click('#pl-launch', force=True)
    for _ in range(120):
        s.sleep(250)
        st = s.js(STATE)
        if st and st['n'] >= 2 and st['st'] == 'aim': break
    s.sleep(500)
    st = fresh('موجِ سومِ بی‌پایان'); check('موجِ سوم رسید', st and st['n'] >= 2, st)
    errs = s.jserrors()
    check('بدونِ خطای JS', not errs, errs[:3])
finally:
    s.close()
print('\nنتیجه:', 'همه‌چیز درست' if not fails else '%d خطا: %s' % (len(fails), fails))
sys.exit(1 if fails else 0)
