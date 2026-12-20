"""تعامل واقعی با ساندباکس و جعبه‌ی موزیکال: لمس، کشیدن، منو، پیش‌تنظیم، ضبط. خطاها و وضعیت چاپ می‌شود."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(os.environ.get('W', 412)); H = int(os.environ.get('H', 915)); TAG = os.environ.get('TAG', 'i%dx%d' % (W, H))
s = Session(W, H)
ok = True
def check(name, cond, extra=''):
    global ok
    print(('  ✔ ' if cond else '  ✘ ') + name, extra)
    if not cond: ok = False
try:
    s.open(); s.sleep(300); s.js(SEED); s.page.click('#sp-start'); s.sleep(900)
    s.js('ORB.ui.closeAllModals()'); s.sleep(200)

    # ---------- ساندباکس ----------
    print('sandbox')
    s.js("ORB.ui.go('sandbox')"); s.sleep(1500)
    s.shot(TAG + '_sb0')
    cnt0 = s.js("document.querySelector('#sb-count').textContent")
    box = s.js("(function(){var r=document.querySelector('#sb-cv').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    cx, cy = box[0] + box[2] * 0.7, box[1] + box[3] * 0.7
    s.page.mouse.move(cx, cy); s.page.mouse.down(); s.sleep(50)
    s.page.mouse.move(cx - 40, cy + 30, steps=5); s.page.mouse.move(cx - 90, cy + 60, steps=5); s.sleep(120)
    s.shot(TAG + '_sb_aim')
    s.page.mouse.up(); s.sleep(400)
    cnt1 = s.js("document.querySelector('#sb-count').textContent")
    check('launch adds a body', cnt1 != cnt0, '%s -> %s' % (cnt0, cnt1))
    # انتخابِ خورشید با لمس
    sun = s.js("(function(){var sim=null;return null})()")
    s.js("document.querySelector('#sb-fit').click()"); s.sleep(900)
    # پیدا کردن موقعیتِ صفحه‌ی ستاره از طریق ORB.sbView ندارد؛ از کلیکِ مرکز استفاده می‌کنیم
    s.page.mouse.click(box[0] + box[2] / 2, box[1] + box[3] / 2); s.sleep(300)
    s.shot(TAG + '_sb_sel')
    print('  info panel visible:', s.js("!document.querySelector('#sb-info').classList.contains('hidden')"))
    # منو → پیش‌تنظیم
    s.page.click('#sb-menu'); s.sleep(500); s.shot(TAG + '_sb_menu')
    s.page.click('#sbp-figure8'); s.sleep(900)
    cnt2 = s.js("document.querySelector('#sb-count').textContent")
    check('figure8 loads 3 bodies', cnt2.startswith('۳') or cnt2.startswith('3'), cnt2)
    s.sleep(2500); s.shot(TAG + '_sb_fig8')
    # سرعت، مکث، بازگشت زمان
    for _ in range(2): s.page.click('#sb-speed'); s.sleep(150)
    sp = s.js("document.querySelector('#sb-speed').textContent"); print('  speed label:', sp)
    s.page.click('#sb-play', force=True); s.sleep(200); print('  play label:', s.js("document.querySelector('#sb-play').textContent"))
    s.page.click('#sb-play', force=True); s.sleep(1200)
    # آزمایش‌ها و گزینه‌ها
    s.page.click('#sb-menu'); s.sleep(300); s.page.click('#sbm-t-exp'); s.sleep(300); s.shot(TAG + '_sb_exp')
    s.page.click('#sbm-t-slot'); s.sleep(300); s.shot(TAG + '_sb_slot')
    s.page.click('#sbm-t-opt'); s.sleep(300); s.shot(TAG + '_sb_opt')
    s.js('ORB.ui.closeAllModals()'); s.sleep(300)
    print('  sandbox errors:', s.jserrors())

    # ---------- جعبه‌ی موزیکال ----------
    print('musicbox')
    s.js("ORB.ui.go('musicbox')"); s.sleep(1500)
    mb = s.js("(function(){var r=document.querySelector('#mb-cv').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    R = min(mb[2], mb[3]) / 2 - 12; mx, my = mb[0] + mb[2] / 2, mb[1] + mb[3] / 2
    sess = lambda expr: s.js("(function(){var m=ORB.musicboxUI.session();return %s})()" % expr)
    check('lullaby preset loaded', sess('m.box.bodies.length') >= 4, str(sess('m.box.bodies.length')))
    s.shot(TAG + '_mb0')
    # پاک و افزودن با لمس
    s.page.click('#mb-clear'); s.sleep(300)
    check('clear empties', sess('m.box.bodies.length') == 0)
    for k, ang in [(0, 0.1), (3, 0.5), (6, 0.8)]:
        rr = R * (0.96 - 0.66 * k / 7); a = -math.pi / 2 + ang * 2 * math.pi
        s.page.mouse.click(mx + math.cos(a) * rr, my + math.sin(a) * rr); s.sleep(250)
    check('3 taps add 3 bodies', sess('m.box.bodies.length') == 3, str(sess('m.box.bodies.length')))
    # تمپو و مقیاس
    s.js("(function(){var e=document.querySelector('#mb-bpm');e.value=120;e.dispatchEvent(new Event('input'))})()"); s.sleep(200)
    check('tempo set', sess('m.box.bpm') == 120, str(sess('m.box.bpm')))
    s.page.click('#mb-sc-shur'); s.sleep(300)
    check('scale shur', sess('m.box.scale') == "shur")
    # حالت کیهانی
    s.page.click('#mb-mode'); s.sleep(300); check('cosmos mode', sess('m.box.mode') == 'cosmos')
    s.page.click('#mb-mode'); s.sleep(300)
    # پیش‌تنظیم
    s.page.click('#mb-pre'); s.sleep(500); s.shot(TAG + '_mb_pre'); s.page.click('#mb-p-caravan'); s.sleep(500)
    check('preset caravan', sess('m.box.bodies.length') >= 4, str(sess('m.box.bodies.length')))
    n0 = s.js('ORB.store.state.stats.notes')
    s.sleep(5000)
    ns = sess('m.noteAcc'); n1 = s.js('ORB.store.state.stats.notes')
    check('notes are scheduled', ns > 0 or n1 > n0, 'acc=%s stat %s->%s' % (ns, n0, n1))
    # انتخابِ یک جرم با لمس
    bpos = s.js("(function(){var m=ORB.musicboxUI.session();var b=m.box.bodies[0];var now=m.box.time-0.12;var a=-Math.PI/2+m.box.angle(b,now);var R=Math.min(m.W,m.H)/2-12;var rr=R*ORB.mbox.ringR(b.ring);return [m.W/2+Math.cos(a)*rr,m.H/2+Math.sin(a)*rr]})()")
    s.page.mouse.click(mb[0] + bpos[0], mb[1] + bpos[1]); s.sleep(400)
    check('select shows panel', sess("!document.querySelector('#mb-sel').classList.contains('hidden')"))
    s.shot(TAG + '_mb_sel')
    # ضبط
    s.page.click('#mb-rec'); s.sleep(2500); s.page.click('#mb-rec', force=True); s.sleep(900)
    check('record modal', s.js("!!document.querySelector('#mb-audio') || !!document.querySelector('#mb-share')"))
    s.shot(TAG + '_mb_rec'); s.js('ORB.ui.closeAllModals()'); s.sleep(600)
    # رازِ ستاره‌ی میانی
    for _ in range(5): s.page.mouse.click(mx, my); s.sleep(120)
    check('twinkle egg flag', s.js('!!ORB.store.state.flags.egg.twinkle'))
    s.shot(TAG + '_mb1')
    print('  musicbox errors:', s.jserrors())
    # خروج و بازگشت: ذخیره‌ی وضعیت
    s.js("ORB.ui.go('home')"); s.sleep(600)
    print('  saved bodies:', s.js('ORB.store.state.box.bodies && ORB.store.state.box.bodies.length'))
    print('ERRORS:', s.jserrors())
finally:
    s.close()
print('RESULT', 'PASS' if ok else 'FAIL')
