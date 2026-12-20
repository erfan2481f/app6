"""دودِ مرورگر: همه‌ی صفحه‌ها را با ذخیره‌ی «غنی» باز می‌کند، اسکرین‌شات می‌گیرد، خطا و سرریز افقی را گزارش می‌دهد."""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session

W = int(os.environ.get('W', 412)); H = int(os.environ.get('H', 915)); TAG = os.environ.get('TAG', '%dx%d' % (W, H))
TS = os.environ.get('TS', ''); LANG = os.environ.get('LANG_MODE', '')     # TS=1.4 اندازه‌ی نوشته؛ LANG_MODE=en زبانِ رابط
STRICT = os.environ.get('STRICT', '') == '1'                              # STRICT=1: نوشته‌ی بریده‌شده هم شکست حساب شود

from smoke_seed import SEED

s = Session(W, H)
SCREENS = [('home', None), ('journey', None), ('sandbox', None), ('album', None), ('more', None), ('shop', None), ('workshop', None), ('quests', None), ('achievements', None),
           ('daily', None), ('profile', None), ('settings', None), ('musicbox', None)]
bad = []
clipped = []
def overflow_report(name):
    r = s.js("""(function(){
      var W = window.innerWidth, out = [];
      var sc = document.querySelector('.screen:not(.leave)'); if (!sc) return ['no-screen'];
      if (document.documentElement.scrollWidth > W + 1) out.push('page-scroll-x ' + document.documentElement.scrollWidth);
      var els = sc.querySelectorAll('*');
      for (var i = 0; i < els.length; i++) {
        var e = els[i]; if (e.closest('.hscroll, .tabs, .sbpal, .mbscales, canvas, svg')) continue;
        var r = e.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
        var cs = getComputedStyle(e); if (cs.position === 'fixed') continue;
        if (r.right > W + 2 || r.left < -2) { out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) + ' [' + Math.round(r.left) + ',' + Math.round(r.right) + ']'); if (out.length > 6) break; }
      }
      return out;
    })()""")
    if r: bad.append((name, r)); print('  ⚠ overflow', name, r)

def clip_report(name):
    """متنی که داخلِ جعبه‌ی overflow:hidden بریده شده (بزرگ‌ترین اندازه‌ی نوشته/زبانِ دیگر معمولاً این را آشکار می‌کند)"""
    r = s.js("""(function(){
      var sc = document.querySelector('.screen:not(.leave)'); if (!sc) return [];
      var out = [], els = sc.querySelectorAll('*');
      for (var i = 0; i < els.length; i++) {
        var e = els[i]; if (e.closest('canvas, svg, .hscroll, .tabs, .sbpal, .mbscales')) continue;
        var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        var ox = cs.overflowX, oy = cs.overflowY; if (ox === 'visible' && oy === 'visible') continue;
        if (ox === 'auto' || ox === 'scroll' || oy === 'auto' || oy === 'scroll') continue;          /* فهرست‌های اسکرول‌شونده عمداً بریده‌اند */
        var txt = (e.textContent || '').trim(); if (!txt) continue;
        if (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2) {
          if (cs.textOverflow === 'ellipsis') continue;                                                /* عمداً با «…» کوتاه می‌شود */
          out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) + ' «' + txt.slice(0, 28) + '» ' + e.scrollWidth + 'x' + e.scrollHeight + ' در ' + e.clientWidth + 'x' + e.clientHeight);
        }
      }
      return out.slice(0, 12);
    })()""")
    if r: clipped.append((name, r)); print('  ✂ clipped', name, r)

try:
    s.open()
    s.sleep(400)
    s.js(SEED)
    if TS or LANG:
        s.js("(function(ts,lg){var S=ORB.store.state;if(ts)S.settings.textScale=+ts;if(lg){S.settings.lang=lg;ORB.i18n.lang=lg;}ORB.ui.applySettings();})(%s,%s)" % (json.dumps(TS), json.dumps(LANG)))
    s.page.click('#sp-start'); s.sleep(900)
    # بستنِ پاپ‌آپ‌های خودکار
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'):
            s.js('ORB.ui.closeAllModals()'); s.sleep(300)
    print('home errors so far:', s.jserrors())
    for sid, params in SCREENS:
        s.js('ORB.ui.go(%s)' % json.dumps(sid)); s.sleep(900)
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)
        cur = s.js('ORB.ui.screenId()')
        s.shot('%s_%s' % (TAG, sid))
        print('screen', sid, '->', cur)
        overflow_report(sid); clip_report(sid)
    print('ERRORS:', s.jserrors())
    print('OVERFLOW:', bad)
    print('CLIPPED:', clipped)
    if STRICT and (bad or clipped or s.jserrors()): sys.exit(1)
finally:
    s.close()
