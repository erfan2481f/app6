#!/usr/bin/env python3
"""آزمونِ «فشارِ رابط» (دورِ ۳): ماشین‌حالتِ بازی با کلیک‌های واقعی و رویدادهای سیستمی.
 ۱) دکمه‌ی برگشتِ اندروید در بازی/مدال/خانه   ۲) مکث ← ادامه/بازشروع/خروج (زمان در مکث نمی‌رود)
 ۳) سرنخِ رایگان و خریدِ سرنخ (💎) و ناتوانی در پرداخت   ۴) پرتابِ اضافه (موجود/خرید/ناتوانی)
 ۵) ضربه‌ی کمکی (تقویت/ترمز، شمارنده)   ۶) رفتن به پس‌زمینه وسطِ پرواز (مکثِ خودکار، ذخیره، ادامه)
 ۷) وارد/خارج‌کردنِ کدِ ذخیره با رابطِ واقعی (خراب/سالم)   ۸) ۶۰ ناوبریِ سریع + برگشتِ پیاپی بدونِ مدالِ یتیم/صفحه‌ی دوتایی
استفاده: python3 tools/qa/ui_stress.py   (خروجی ≠ ۰ یعنی خطا)"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(os.environ.get('W', 412)); H = int(os.environ.get('H', 915))
s = Session(W, H, dpr=1)
fails = []

STATE = """(function () {
  var ps = ORB.play.session(); if (!ps) return null;
  var l = document.querySelector('#pl-launch'), c = document.querySelector('#pl-cluster'), r = document.querySelector('#pl-readout');
  return { st: ps.state, mode: ps.mode, w: ps.w, i: ps.i, paused: !!ps.paused, off: !!(l && l.classList.contains('off')), cluster: !!(c && !c.classList.contains('hidden')),
           readout: !!(r && !r.classList.contains('hidden')), left: ps.shotsMax - ps.launches, launches: ps.launches, shotsMax: ps.shotsMax, k: ps.st ? ps.st.k : -1,
           modal: ORB.ui.hasModal(), hinted: !!ps.hinted, frozen: !!ps.frozen, nl: ps.nudgesLeft, screen: ORB.ui.screenId() };
})()"""


def check(label, cond, extra=''):
    print(('  ✔ ' if cond else '  ✘ ') + label + ((' — ' + str(extra)) if extra and not cond else ''))
    if not cond: fails.append(label)


def S():
    return s.js(STATE)


def inv():
    return s.js('(function(){var S=ORB.store.state;return {hint:S.inv.hint,extra:S.inv.extra,sd:S.wallet.stardust,cr:S.wallet.crystals,hints:S.stats.hints,nudges:S.stats.nudges};})()')


def close_modals():
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)


def start(w, i, wait=2300):
    s.js('ORB.play.startCamp(%d,%d)' % (w, i)); s.sleep(wait); close_modals()
    for _ in range(20):
        st = S()
        if st and st['st'] == 'aim': break
        s.sleep(200)
    return S()


def solve_exact(shots=None):
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;%sps.clock=0;ps.S.aim.a=m.sol.a;ps.S.aim.p=m.sol.p;ps.S.aim.q=null;ps.dirty=true;})()' % ('ps.shotsMax=%d;' % shots if shots else '')); s.sleep(350)


def solve_wrong(shots=1):
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;ps.shotsMax=%d;ps.clock=0;ps.S.aim.a=Math.max(ORB.phys.ANG_MIN,Math.min(ORB.phys.ANG_MAX,m.sol.a+0.7));ps.S.aim.p=Math.min(1,m.sol.p*0.5+0.1);ps.S.aim.q=null;ps.dirty=True;})()'.replace('True', 'true') % shots); s.sleep(350)


def wait_for(js_cond, tries=80, step=200):
    for _ in range(tries):
        if s.js(js_cond): return True
        s.sleep(step)
    return False


def back():
    s.js("ORB.bus.emit('back')"); s.sleep(450)


def confirm_btn(which):
    """which: 'ok' (آخرین دکمه) یا 'cancel' (نخستین دکمه) در آخرین مدال"""
    return s.js("""(function(w){var m=document.querySelectorAll('.actions');var a=m[m.length-1];if(!a)return false;var b=a.querySelectorAll('.btn');if(!b.length)return false;(w==='ok'?b[b.length-1]:b[0]).click();return true;})(%s)""" % json.dumps(which))


try:
    s.open(); s.sleep(400); s.js(SEED)
    s.page.click('#sp-start'); s.sleep(900); close_modals()

    print('— ۱) دکمه‌ی برگشت در بازی: مکث ← بستنِ مکث = ادامه')
    st = start(1, 3); check('شروعِ ۱‑۳ در حالتِ aim', st and st['st'] == 'aim', st)
    back(); st = S(); check('برگشت در بازی: مدالِ مکث آمد و بازی مکث است', st['modal'] and st['paused'] and s.js('!!document.querySelector("#pa-resume")'), st)
    back(); st = S(); check('برگشتِ دوم: مکث بسته شد و بازی ادامه دارد (نه مکثِ گیرکرده)', (not st['modal']) and (not st['paused']), st)
    check('پس از بستنِ مکث هنوز در صفحه‌ی بازی هستیم', st['screen'] == 'play', st)

    print('— ۲) مکث وسطِ پرواز: زمان نمی‌رود؛ ادامه؛ بازشروع؛ خروج')
    solve_exact(); s.page.click('#pl-launch', force=True)
    check('پرواز شروع شد', wait_for("ORB.play.session().state==='fly' && ORB.play.session().st && ORB.play.session().st.k>3", 30, 100), S())
    back(); st = S(); k0 = st['k']; check('مکثِ وسطِ پرواز', st['paused'] and st['st'] == 'fly', st)
    s.sleep(900); st = S(); check('در مکث زمانِ شبیه‌سازی نمی‌رود', st['k'] == k0, (k0, st['k']))
    s.page.click('#pa-resume'); s.sleep(700); st = S(); check('ادامه: بازی دوباره می‌رود (یا تمام می‌شود)', (not st['paused']) and (st['k'] > k0 or st['st'] != 'fly'), (k0, st))
    wait_for('!!document.querySelector("#r-retry, #r-next, #o-retry, #e-again")', 90, 250); s.sleep(1500); close_modals()
    st = start(1, 3); solve_exact(); back()
    check('مکث در حالتِ aim', S()['paused'])
    s.page.click('#pa-restart'); s.sleep(1500); st = S()
    check('بازشروع از مکث: حالتِ aim، پرتاب فعال، کنترل‌ها دیده می‌شوند، مکث نیست', st['st'] == 'aim' and not st['off'] and st['cluster'] and st['readout'] and not st['paused'] and not st['modal'], st)
    back(); s.page.click('#pa-quit'); s.sleep(400); confirm_btn('ok'); s.sleep(1200)
    st = s.js('ORB.ui.screenId()'); check('خروج از مکث: از صفحه‌ی بازی بیرون آمدیم', st != 'play', st)
    check('پس از خروج جلسه‌ی بازی بسته شده و مدالی نمانده', (not s.js('ORB.ui.hasModal()')), s.js('ORB.play.session() && ORB.play.session().state'))

    print('— ۳) سرنخ: رایگان، خرید با 💎، ناتوانی در پرداخت')
    st = start(1, 4); s.js('ORB.store.state.inv.hint=1;ORB.store.touch()'); a0 = inv()
    s.page.click('#pl-hint', force=True); s.sleep(500); a1 = inv(); st = S()
    check('سرنخِ موجود مصرف شد (۱ ← ۰) و آمارش بالا رفت', a0['hint'] == 1 and a1['hint'] == 0 and a1['hints'] == a0['hints'] + 1, (a0, a1))
    check('سرنخ: هدفِ گیری روی حلِ اصلی و ساعت فریز', st['hinted'] and st['frozen'], st)
    st = start(1, 5); s.js('ORB.store.state.inv.hint=0;ORB.store.state.wallet.crystals=5;ORB.store.touch()'); a0 = inv()
    s.page.click('#pl-hint', force=True); s.sleep(600)
    check('بدونِ سرنخ: پنجره‌ی خرید آمد و بازی مکث است', s.js('ORB.ui.hasModal()') and S()['paused'], S())
    confirm_btn('cancel'); s.sleep(500); a1 = inv()
    check('انصراف: هیچ چیز خرج نشد و مکث برداشته شد', a1['cr'] == a0['cr'] and not S()['paused'], (a0, a1))
    s.page.click('#pl-hint', force=True); s.sleep(600); confirm_btn('ok'); s.sleep(700); a2 = inv()
    check('خرید با 💎: ۲ بلور رفت و سرنخ اعمال شد', a2['cr'] == a0['cr'] - 2 and S()['hinted'], (a0, a2, S()))
    st = start(1, 6); s.js('ORB.store.state.inv.hint=0;ORB.store.state.wallet.crystals=1;ORB.store.touch()'); a0 = inv()
    s.page.click('#pl-hint', force=True); s.sleep(600); confirm_btn('ok'); s.sleep(700); a1 = inv()
    check('بلورِ ناکافی: خرید انجام نمی‌شود، موجودی دست‌نخورده، سرنخ داده نمی‌شود، بازی مکث نمانده', a1['cr'] == 1 and not S()['hinted'] and not S()['paused'], (a1, S()))

    print('— ۴) پرتابِ اضافه: موجود ← خرید ← ناتوانی')
    st = start(1, 7); s.js('ORB.store.state.inv.extra=1;ORB.store.state.wallet.stardust=500;ORB.store.touch()'); solve_wrong(1); s.page.click('#pl-launch', force=True)
    check('باخت: پنجره‌ی «پرتاب‌هایت تمام شد»', wait_for('!!document.querySelector("#o-extra, #o-buy")', 90, 250), S())
    a0 = inv(); check('پرتابِ اضافه‌ی موجود پیشنهاد می‌شود', s.js('!!document.querySelector("#o-extra")'))
    s.page.click('#o-extra'); s.sleep(900); st = S(); a1 = inv()
    check('پرتابِ اضافه: ۱ ← ۰، یک پرتابِ بیشتر، حالتِ aim و پرتاب فعال', a1['extra'] == 0 and st['st'] == 'aim' and st['shotsMax'] == 2 and not st['off'] and st['cluster'], (a1, st))
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;ps.clock=0;ps.S.aim.a=Math.max(ORB.phys.ANG_MIN,Math.min(ORB.phys.ANG_MAX,m.sol.a+0.7));ps.S.aim.p=Math.min(1,m.sol.p*0.5+0.1);ps.S.aim.q=null;ps.dirty=true;})()'); s.sleep(300)
    s.page.click('#pl-launch', force=True)
    check('باختِ دوباره', wait_for('!!document.querySelector("#o-extra, #o-buy")', 90, 250), S())
    a0 = inv(); check('بدونِ پرتابِ اضافه: خرید پیشنهاد می‌شود', s.js('!!document.querySelector("#o-buy")'))
    s.page.click('#o-buy'); s.sleep(900); st = S(); a1 = inv()
    check('خرید پرتابِ اضافه: ✨۸۰ رفت، حالتِ aim و پرتاب فعال', a0['sd'] - a1['sd'] == 80 and st['st'] == 'aim' and not st['off'], (a0, a1, st))
    s.js('(function(){var ps=ORB.play.session(),m=ps.m;ps.clock=0;ps.S.aim.a=Math.max(ORB.phys.ANG_MIN,Math.min(ORB.phys.ANG_MAX,m.sol.a+0.7));ps.S.aim.p=Math.min(1,m.sol.p*0.5+0.1);ps.S.aim.q=null;ps.dirty=true;ORB.store.state.wallet.stardust=10;})()'); s.sleep(300)
    s.page.click('#pl-launch', force=True); wait_for('!!document.querySelector("#o-buy")', 90, 250); a0 = inv()
    s.page.click('#o-buy'); s.sleep(600); a1 = inv()
    check('✨ناکافی: خرید نمی‌شود، موجودی دست‌نخورده، پنجره باز می‌ماند', a1['sd'] == a0['sd'] and s.js('!!document.querySelector("#o-retry")'), (a0, a1))
    s.page.click('#o-retry'); s.sleep(1500); st = S()
    check('«تلاش دوباره» پس از ناتوانی: حالتِ aim و پرتاب فعال', st['st'] == 'aim' and not st['off'] and st['cluster'], st)

    print('— ۵) ضربه‌ی کمکی (تقویت/ترمز)')
    s.js('ORB.store.state.skills.nudge=1;ORB.store.touch()'); st = start(1, 8)
    check('دکمه‌های ضربه‌ی کمکی دیده می‌شوند', s.js('!document.querySelector("#pl-boost").classList.contains("hidden")'))
    solve_exact(); s.page.click('#pl-launch', force=True)
    check('پرواز', wait_for("ORB.play.session().state==='fly' && ORB.play.session().st && ORB.play.session().st.k>6", 40, 80), S())
    r = s.js("""(function(){var ps=ORB.play.session();if(!ps.st||ps.state!=='fly')return null;var a=Math.hypot(ps.st.vx,ps.st.vy),n0=ps.nudgesLeft,s0=ORB.store.state.stats.nudges;ORB.play.nudge('boost');var b=Math.hypot(ps.st.vx,ps.st.vy);
      var n1=ps.nudgesLeft,s1=ORB.store.state.stats.nudges;ORB.play.nudge('brake');var c=Math.hypot(ps.st.vx,ps.st.vy);return {a:a,b:b,c:c,n0:n0,n1:n1,s0:s0,s1:s1,n2:ps.nudgesLeft};})()""")
    if r:
        check('تقویت سرعت را بالا می‌برد و یک شارژ خرج می‌کند', r['b'] > r['a'] and r['n1'] == r['n0'] - 1 and r['s1'] == r['s0'] + 1, r)
        check('بدونِ شارژ ترمز اثری ندارد', abs(r['c'] - r['b']) < 1e-6 and r['n2'] == r['n1'], r)
    else:
        check('ضربه‌ی کمکی (پرواز زود تمام شد)', False, S())
    wait_for('!!document.querySelector("#r-retry, #r-next, #o-retry, #e-again")', 90, 250); s.sleep(1500); close_modals()

    print('— ۶) رفتن به پس‌زمینه وسطِ پرواز')
    st = start(1, 9); solve_exact(); s.page.click('#pl-launch', force=True)
    wait_for("ORB.play.session().state==='fly' && ORB.play.session().st && ORB.play.session().st.k>3", 30, 100)
    s.js("(function(){var n=ORB.store.state.stats.taps||0;ORB.store.state.stats.taps=n+7;ORB.store.touch();})()")
    before = s.js("localStorage.getItem('orbigami.save')")
    s.js("Object.defineProperty(document,'hidden',{configurable:true,get:function(){return window.__hid===true;}});window.__hid=true;document.dispatchEvent(new Event('visibilitychange'));"); s.sleep(500)
    st = S(); k0 = st['k']; after = s.js("localStorage.getItem('orbigami.save')")
    check('رفتن به پس‌زمینه: بازی خودکار مکث شد و مدالِ مکث آمد', st['paused'] and st['modal'] and s.js('!!document.querySelector("#pa-resume")'), st)
    check('رفتن به پس‌زمینه: ذخیره‌ی فوری انجام شد', after is not None and after != before and '"taps":' in after)
    s.sleep(900); check('در پس‌زمینه زمان نمی‌رود', S()['k'] == k0, (k0, S()['k']))
    s.js("window.__hid=false;document.dispatchEvent(new Event('visibilitychange'));"); s.sleep(600)
    st = S(); check('بازگشت از پس‌زمینه: مکث می‌ماند (خودبه‌خود ادامه نمی‌دهد)', st['paused'] and st['k'] == k0, st)
    s.page.click('#pa-resume'); s.sleep(700); st = S()
    check('ادامه پس از بازگشت: بدونِ پرشِ زمانی', (not st['paused']) and (st['k'] - k0 < 90 or st['st'] != 'fly'), (k0, st))
    wait_for('!!document.querySelector("#r-retry, #r-next, #o-retry, #e-again")', 90, 250); s.sleep(1500); close_modals()

    print('— ۷) وارد/خارج‌کردنِ کدِ ذخیره با رابطِ واقعی')
    s.js("ORB.ui.go('settings')"); s.sleep(700)
    s.js('ORB.store.state.wallet.stardust=4321;ORB.store.touch()')
    s.page.click('#st-export'); s.sleep(500)
    code = s.js("document.querySelector('#ex-code').value")
    check('کدِ خروجی ساخته شد و با ORB1. شروع می‌شود', code.startswith('ORB1.') and len(code) > 200, code[:20])
    close_modals()
    s.js('ORB.store.state.wallet.stardust=7;ORB.store.touch()')
    s.page.click('#st-import'); s.sleep(500)
    for bad, label in [('hello world', 'قالبِ نادرست'), (code[:-3] + 'abc', 'جمعِ کنترلیِ نادرست'), ('ORB1.' + 'A' * 40 + '.0', 'کدِ تصادفی')]:
        s.page.fill('#im-code', bad); s.page.click('#im-go'); s.sleep(450)
        if s.js('!!document.querySelector(".actions") && ORB.ui.hasModal()'):
            confirm_btn('ok'); s.sleep(500)
        msg = s.js("(document.querySelector('#im-msg')||{}).textContent||''")
        check('کدِ بد (%s): پیامِ خطا نشان داده می‌شود و موجودی دست‌نخورده' % label, len(msg) > 3 and s.js('ORB.store.state.wallet.stardust') == 7, msg)
    s.page.fill('#im-code', code); s.page.click('#im-go'); s.sleep(450); confirm_btn('ok'); s.sleep(1400)
    check('کدِ درست: موجودی برگشت (۴۳۲۱) و به خانه رفتیم', s.js('ORB.store.state.wallet.stardust') == 4321 and s.js('ORB.ui.screenId()') == 'home', (s.js('ORB.store.state.wallet.stardust'), s.js('ORB.ui.screenId()')))
    close_modals()

    print('— ۸) ناوبریِ سریع و برگشتِ پیاپی')
    ids = ['home', 'journey', 'sandbox', 'album', 'more', 'shop', 'quests', 'achievements', 'profile', 'settings', 'musicbox', 'workshop', 'daily']
    for r_ in range(60):
        s.js("ORB.ui.go(%s)" % json.dumps(ids[r_ % len(ids)]))
        if r_ % 3 == 0: s.js("ORB.bus.emit('back')")
        if r_ % 10 == 0: s.sleep(120)
    s.sleep(900); close_modals()
    cnt = s.js("(function(){var sc=document.querySelectorAll('.screen');var vis=0;sc.forEach(function(e){if(getComputedStyle(e).display!=='none')vis++;});return {total:sc.length,vis:vis,modals:document.querySelectorAll('.modal, .modal-back, .scrim').length};})()")
    check('پس از ۶۰ ناوبریِ سریع: بیش از یک صفحه در DOM نمانده', cnt['total'] <= 2 and cnt['vis'] <= 1, cnt)
    check('مدالِ یتیم نمانده', cnt['modals'] == 0, cnt)
    for _ in range(4): back()
    check('پس از برگشت‌های پیاپی هنوز برنامه زنده است', s.js('!!ORB.ui.screenId()'))
    errs = s.jserrors()
    check('بدونِ خطای JS', not errs, errs[:4])
finally:
    s.close()
print('\nنتیجه:', 'همه‌چیز درست' if not fails else '%d مشکل: %s' % (len(fails), '؛ '.join(fails)))
sys.exit(1 if fails else 0)
