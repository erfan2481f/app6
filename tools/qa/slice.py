"""اجرای برش عمودی: آغاز → داستان → آموزش ۱‑۱ (پرتاب با حل ذخیره‌شده) → نتیجه → خانه → سفر."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session

W = int(os.environ.get('W', 412)); H = int(os.environ.get('H', 915))
s = Session(W, H)
try:
    s.open()
    s.sleep(500); s.shot('01_splash')
    s.page.click('#sp-start'); s.sleep(700); s.shot('02_intro')
    for _ in range(3):
        s.page.click('#in-next'); s.sleep(450)
    s.sleep(1800); s.shot('03_play_tutorial')
    print('screen:', s.js('ORB.ui.screenId()'), 'state:', s.js('ORB.play.session() && ORB.play.session().state'))
    # آموزش: کشیدن عقب از سکو
    pad = s.js('(function(){var ps=ORB.play.session();var p=ORB.render.toScreen(ps.view,ps.S.pad[0],ps.S.pad[1]);return p;})()')
    print('pad', pad)
    sol = s.js('ORB.play.session().m.sol')
    print('sol', sol)
    # شبیه‌سازی کشیدن: جهت و توان حل → نقطه‌ی انگشت = pad - dir*L
    import math
    a, p = sol['a'], sol['p']; L = 18 + p * (300 - 18)
    scale = s.js('ORB.play.session().view.s')
    fx = pad[0] - math.cos(a) * L * scale; fy = pad[1] - math.sin(a) * L * scale
    s.page.mouse.move(pad[0], pad[1] + 40); s.page.mouse.down(); s.sleep(60)
    s.page.mouse.move((pad[0] + fx) / 2, (pad[1] + fy) / 2, steps=4); s.page.mouse.move(fx, fy, steps=4); s.sleep(120)
    s.shot('04_aim'); s.page.mouse.up(); s.sleep(300)
    print('aim', s.js('ORB.play.session().S.aim'), 'prev', s.js('ORB.play.session().S.preview.res'))
    s.page.click('#pl-launch'); s.sleep(700); s.shot('05_flight')
    for _ in range(40):
        s.sleep(250)
        if s.js('!!document.querySelector("#r-retry")'): break
    s.sleep(1800); s.shot('06_result')
    print('result visible', s.js('!!document.querySelector("#r-retry")'), 'stars', s.js('ORB.rules.starsOf(1,1)'))
    s.page.click('#r-journey'); s.sleep(900); s.shot('07_journey')
    s.page.click('#nav button[data-id=home]'); s.sleep(900); s.shot('08_home')
    print('errors:', s.jserrors())
finally:
    s.close()
