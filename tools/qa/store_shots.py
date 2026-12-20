#!/usr/bin/env python3
"""اسکرین‌شاتِ فروشگاه (۱۰۸۰×۱۹۲۰) با ذخیره‌ی «غنی» از صفحه‌های کلیدیِ بازی → STORE/screenshots/
نکته: این‌ها رندرِ کروم headless هستند (همان رابط)؛ اگر خواستی از گوشیِ واقعی هم بگیر و جایگزین کن."""
import os, sys, math, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'STORE', 'screenshots')
os.makedirs(OUT, exist_ok=True)
s = Session(405, 720, dpr=2.6667)

def shot(name):
    from PIL import Image
    p = os.path.join(OUT, name + '.png'); s.page.screenshot(path=p)
    Image.open(p).convert('RGB').save(os.path.join(OUT, name + '.jpg'), 'JPEG', quality=92, optimize=True); os.remove(p)   # JPEG: ZIP سبک‌تر
    print('shot', name); return p

def close_modals():
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)

def aim(sol_scale=1.0):
    pad = s.js('(function(){var ps=ORB.play.session();return ORB.render.toScreen(ps.view,ps.S.pad[0],ps.S.pad[1]);})()')
    sol = s.js('ORB.play.session().m.sol'); a, p = sol['a'], sol['p']; L = 18 + p * (300 - 18)
    scale = s.js('ORB.play.session().view.s')
    fx = pad[0] - math.cos(a) * L * scale; fy = pad[1] - math.sin(a) * L * scale
    s.page.mouse.move(pad[0], pad[1] + 40); s.page.mouse.down(); s.sleep(60)
    s.page.mouse.move((pad[0] + fx) / 2, (pad[1] + fy) / 2, steps=4); s.page.mouse.move(fx, fy, steps=4); s.sleep(150)

try:
    s.open(); s.sleep(500); s.js(SEED)
    s.js("(function(){var S=ORB.store.state;S.settings.lang='fa';S.profile.name='مهسا';S.stats.days=12;S.cal.streak=5;S.cal.best=9;['clock','dust','gates','orbit','catch','3star','hz_star','hz_blackhole','hz_pulsar','hz_wormhole','hz_repulsor','hz_dust','hz_asteroid','sbDrag','sbTap','sbRew','sbEmpty','sbMerge','mbCoach','mbCoach2'].forEach(function(k){S.tips[k]=1;});ORB.store.touch();})()")
    s.page.click('#sp-start'); s.sleep(1000); close_modals(); s.sleep(900)
    shot('01-home')
    # ۲) نشانه‌گیری روی مأموریتِ دنیای ۳ (ستاره‌ی دوتایی)
    s.js('ORB.play.startCamp(3,5)'); s.sleep(2400); close_modals(); s.sleep(300)
    s.js('(function(){var ps=ORB.play.session();ps.clock=0;if(!ps.frozen)ORB.play.freeze();ps.dirty=true;})()'); s.sleep(400)   # ساعت ۰ و ایست → حلِ ذخیره‌شده درست است
    aim(); shot('02-aim')
    s.page.mouse.up(); s.sleep(300)
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;ps.clock=0;ps.S.aim.a=m.sol.a;ps.S.aim.p=m.sol.p;ps.S.aim.q=null;ps.dirty=true;})()'); s.sleep(300)   # دقیقاً حل (کشیدنِ دستی به‌اندازه‌ی کافی دقیق نیست)
    s.page.click('#pl-launch', force=True); s.sleep(1500); shot('03-flight')
    for _ in range(50):
        s.sleep(250)
        if s.js('!!document.querySelector("#r-retry")'): break
    s.sleep(2200); shot('04-result')
    close_modals()
    s.js('ORB.ui.go("journey",null,{replace:true})'); s.sleep(1000); close_modals(); shot('05-journey')
    # ۶) ساندباکس با پیش‌ساختِ هشت‌شکل
    s.js('ORB.ui.go("sandbox",null,{replace:true})'); s.sleep(900); close_modals()
    s.page.click('#sb-menu'); s.sleep(450)
    if s.js('!!document.querySelector("#sbp-figure8")'): s.page.click('#sbp-figure8'); s.sleep(3500)
    close_modals(); shot('06-sandbox')
    # ۷) جعبه‌ی موزیکال
    s.js('ORB.ui.go("musicbox",null,{replace:true})'); s.sleep(900); close_modals()
    s.page.click('#mb-pre'); s.sleep(450)
    if s.js('!!document.querySelector("#mb-p-orrery")'): s.page.click('#mb-p-orrery'); s.sleep(3500)
    close_modals(); shot('07-musicbox')
    s.js('ORB.ui.go("album",null,{replace:true})'); s.sleep(1000); close_modals(); shot('08-album')
    s.js('ORB.ui.go("workshop",null,{replace:true})'); s.sleep(1000); close_modals(); shot('09-workshop')
    print('errors:', s.jserrors())
finally:
    s.close()
