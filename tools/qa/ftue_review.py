#!/usr/bin/env python3
"""مرورِ «کاربرِ منتقد»: نصبِ تازه → آغاز → داستان → آموزش ۱‑۱ → ۱‑۲ → ۱‑۳ → روزِ اولِ خانه و تب‌ها
با اسکرین‌شات و متنِ دیده‌شده‌ی هر مرحله (برای بازبینیِ بصری و کیفیتِ متنِ فارسی).
استفاده:  W=360 H=640 ORB_SHOTS=/path/to/dir python3 tools/qa/ftue_review.py
خروجی: <ORB_SHOTS>/ftue_NN_*.png  و  <ORB_SHOTS>/ftue_texts.txt"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session, SHOTS

W = int(os.environ.get('W', 360)); H = int(os.environ.get('H', 640)); LANG = os.environ.get('LANG_UI', '')
s = Session(W, H, dpr=2)
log = []
TEXTS = """(function () {
  var out = [], sc = document.querySelector('.screen:not(.leave)');
  if (sc) out.push('SCREEN[' + (sc.id || '') + ']: ' + sc.innerText.replace(/\\s*\\n+\\s*/g, ' | '));
  document.querySelectorAll('#modal-root .modal:not(.closing)').forEach(function (m, i) { out.push('MODAL' + i + ': ' + m.innerText.replace(/\\s*\\n+\\s*/g, ' | ')); });
  var t = document.getElementById('toast-root'); if (t && t.innerText.trim()) out.push('TOAST: ' + t.innerText.replace(/\\s*\\n+\\s*/g, ' | '));
  document.querySelectorAll('.coach').forEach(function (c) { out.push('COACH: ' + c.innerText.replace(/\\s*\\n+\\s*/g, ' | ')); });
  return out.join('\\n');
})()"""


def step(name, wait=0):
    s.sleep(wait)
    p = s.shot('ftue_' + name)
    t = s.js(TEXTS); log.append('## ' + name + '\n' + t + '\n'); print('##', name)
    return p


def aim_drag():
    pad = s.js('(function(){var ps=ORB.play.session();return ORB.render.toScreen(ps.view,ps.S.pad[0],ps.S.pad[1]);})()')
    sol = s.js('ORB.play.session().m.sol'); a, p = sol['a'], sol['p']; L = 18 + p * (300 - 18)
    scale = s.js('ORB.play.session().view.s')
    fx = pad[0] - math.cos(a) * L * scale; fy = pad[1] - math.sin(a) * L * scale
    s.page.mouse.move(pad[0], pad[1] + 40); s.page.mouse.down(); s.sleep(60)
    s.page.mouse.move((pad[0] + fx) / 2, (pad[1] + fy) / 2, steps=4); s.page.mouse.move(fx, fy, steps=4); s.sleep(150)


def solve_exact():
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;ps.clock=0;if(!ps.frozen)ORB.play.freeze();ps.S.aim.a=m.sol.a;ps.S.aim.p=m.sol.p;ps.S.aim.q=null;ps.dirty=true;})()'); s.sleep(350)


def wait_result(limit=60):
    for _ in range(limit):
        s.sleep(250)
        if s.js('!!document.querySelector("#r-retry")'): break
    s.sleep(1900)


try:
    s.open()
    if LANG: s.js("(function(){ORB.store.state.settings.lang=%r;ORB.store.touch();location.reload();})()" % LANG); s.sleep(900); s.page.wait_for_selector('#sp-start')
    step('01_splash', 600)
    s.page.click('#sp-start'); step('02_intro1', 900)
    s.page.click('#in-next'); step('03_intro2', 550)
    s.page.click('#in-next'); step('04_intro3', 550)
    s.page.click('#in-next'); step('05_t1_start', 2400)
    aim_drag(); step('06_t1_dragging')
    s.page.mouse.up(); step('07_t1_after_aim', 500)
    s.page.click('#pl-launch', force=True); step('08_t1_flight', 800)
    wait_result(); step('09_t1_result')
    for k, tag in ((2, '1-2'), (3, '1-3')):
        if not s.js('!!document.querySelector("#r-next")'): print('بدونِ r-next'); break
        s.page.click('#r-next'); step('%02d_t%d_start' % (8 + 2 * k, k), 2500)
        solve_exact(); s.page.click('#pl-launch', force=True); wait_result(); step('%02d_t%d_result' % (9 + 2 * k, k))
    s.page.click('#r-journey'); step('20_journey', 1000)
    s.page.click('#nav button[data-id=home]'); step('21_home', 1300)
    for i in range(4):
        if not s.js('ORB.ui.hasModal()'): break
        step('22_modal%d' % i)
        s.js('(function(){var b=document.querySelector("#modal-root .modal:not(.closing) .btn");if(b)b.click();else ORB.ui.closeAllModals();})()'); s.sleep(900)
    step('23_home_clear', 600)
    for tab in ('journey', 'sandbox', 'album', 'more'):
        s.page.click('#nav button[data-id=%s]' % tab); step('24_tab_' + tab, 1100)
        for _ in range(2):
            if s.js('ORB.ui.hasModal()'): step('24_tab_%s_modal' % tab); s.js('ORB.ui.closeAllModals()'); s.sleep(400)
    print('errors:', s.jserrors())
finally:
    s.close()
    with open(os.path.join(SHOTS, 'ftue_texts.txt'), 'w', encoding='utf-8') as f: f.write('\n'.join(log))
