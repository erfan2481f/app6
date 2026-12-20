#!/usr/bin/env python3
"""ممیزیِ خودکارِ کنتراستِ متن (WCAG): برای هر عنصرِ دیدنیِ دارای متن، رنگِ متن را با رنگِ پس‌زمینه‌ی مؤثرش
(ترکیبِ لایه‌های شفاف تا ریشه؛ برای گرادیان بدترین حالتِ ایستگاه‌ها) می‌سنجد.
  • نسبت < ۳٫۰ = خطا (متن عملاً ناخوانا؛ مثلاً کرمی روی کرمی)
  • نسبت < ۴٫۵ برای متنِ معمولی = هشدار (اطلاعاتی؛ با CONTRAST_STRICT=1 خطا حساب می‌شود)
حالت‌ها: همه‌ی صفحه‌ها در تمِ پیش‌فرض + بازی + مکث + پنجره‌های عمومی، و صفحه‌های کلیدی در هر ۸ تم.
متغیرهای محیطی: W,H (پیش‌فرض ۳۶۰×۶۴۰)، THEMES=0 برای رد کردنِ پیمایشِ تم‌ها، CONTRAST_STRICT=1."""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(os.environ.get('W', 360)); H = int(os.environ.get('H', 640))
STRICT = os.environ.get('CONTRAST_STRICT') == '1'
SCREENS = ['home', 'journey', 'sandbox', 'album', 'more', 'shop', 'workshop', 'quests', 'achievements', 'daily', 'profile', 'settings', 'musicbox']
THEME_SCREENS = ['home', 'journey', 'album', 'shop', 'quests', 'settings', 'profile']

JS = r"""
(function (scopeSel) {
  function parse(c) { var m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; var p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function over(t, b) { var a = t.a; return { r: t.r * a + b.r * (1 - a), g: t.g * a + b.g * (1 - a), b: t.b * a + b.b * (1 - a), a: 1 }; }
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }
  function cr(a, b) { var x = lum(a), y = lum(b); if (x < y) { var t = x; x = y; y = t; } return (x + 0.05) / (y + 0.05); }
  function hex(c) { function h(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); } return '#' + h(c.r) + h(c.g) + h(c.b); }
  var bodyBg = parse(getComputedStyle(document.body).backgroundColor) || { r: 20, g: 27, b: 54, a: 1 };
  /* پس‌زمینه‌ی مؤثر: فهرستِ حالت‌های ممکن (برای گرادیان یک حالت به‌ازای هر ایستگاه) */
  function bgOptions(el) {
    var layers = [], e = el, grad = null, er = el.getBoundingClientRect(), cx = er.left + er.width / 2, cy = er.top + er.height / 2;
    for (; e && e.nodeType === 1; e = e.parentElement) {
      var rr = e.getBoundingClientRect();       // متنِ بیرون‌زده از جعبه‌ی والد (مثلِ برچسبِ زیرِ دکمه) روی زمینه‌ی آن والد نیست
      if (e !== el && e !== document.body && (cx < rr.left - 1 || cx > rr.right + 1 || cy < rr.top - 1 || cy > rr.bottom + 1)) continue;
      var cs = getComputedStyle(e), c = parse(cs.backgroundColor);
      var bi = cs.backgroundImage || '';
      if (!grad && /gradient\(/.test(bi) && !(c && c.a >= 0.99)) {
        var stops = (bi.match(/rgba?\([^)]*\)/g) || []).map(parse).filter(Boolean);
        if (stops.length) grad = { at: layers.length, stops: stops };
      }
      if (c && c.a > 0.01) { layers.push(c); if (c.a >= 0.99) break; }
    }
    var base = (layers.length && layers[layers.length - 1].a >= 0.99) ? layers.pop() : bodyBg;
    function flat(extra) {
      var acc = base, ls = layers.slice();
      if (extra) ls.splice(grad.at, 0, extra);
      for (var i = ls.length - 1; i >= 0; i--) acc = over(ls[i], acc);
      return acc;
    }
    if (!grad) return [flat(null)];
    return grad.stops.map(function (s) { return flat(s); });
  }
  function visible(el) {
    for (var e = el, op = 1; e && e !== document.documentElement; e = e.parentElement) {
      var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      op *= parseFloat(cs.opacity); if (op < 0.15) return 0;
    }
    var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return 0;
    if (r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight + 4000) return 0;
    var o = 1; for (var q = el; q && q !== document.documentElement; q = q.parentElement) o *= parseFloat(getComputedStyle(q).opacity);
    return o;
  }
  var root = scopeSel ? document.querySelector(scopeSel) : document.body; if (!root) return { n: 0, bad: [], warn: [], missing: true };
  var all = root.querySelectorAll('*'), n = 0, bad = [], warn = [], seen = {};
  for (var i = 0; i < all.length; i++) {
    var el = all[i], tag = el.tagName; if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CANVAS' || tag === 'SVG' || tag === 'PATH') continue;
    var has = false, txt = '';
    for (var k = 0; k < el.childNodes.length; k++) { var nd = el.childNodes[k]; if (nd.nodeType === 3 && /[\p{L}\p{N}]/u.test(nd.nodeValue)) { has = true; txt += nd.nodeValue; } }
    if (!has) continue;
    if (el.closest('.off,[disabled],[aria-disabled="true"],.ghosted')) continue;
    var op = visible(el); if (!op) continue;
    var cs = getComputedStyle(el);
    if ((cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text') ) continue;
    var tf = parse(cs.webkitTextFillColor); if (tf && tf.a === 0) continue;
    var fg = parse(cs.color); if (!fg) continue;
    fg = { r: fg.r, g: fg.g, b: fg.b, a: fg.a * op };
    var opts = bgOptions(el), worst = 99, wb = null, wf = null;
    for (var j = 0; j < opts.length; j++) { var f2 = over(fg, opts[j]); var q = cr(f2, opts[j]); if (q < worst) { worst = q; wb = opts[j]; wf = f2; } }
    n++;
    var px = parseFloat(cs.fontSize), wt = parseInt(cs.fontWeight, 10) || 400, large = px >= 24 || (px >= 18.66 && wt >= 700);
    var key = (el.id || tag.toLowerCase() + '.' + String(el.className).replace(/\s+/g, '.')) + '|' + txt.trim().slice(0, 16);
    if (seen[key]) continue; seen[key] = 1;
    var rec = { who: el.id || tag.toLowerCase() + '.' + String(el.className).split(' ').slice(0, 2).join('.'), t: txt.trim().slice(0, 22), ratio: Math.round(worst * 100) / 100, fg: hex(wf), bg: hex(wb), px: Math.round(px), wt: wt };
    if (worst < 3) bad.push(rec); else if (worst < (large ? 3 : 4.5)) warn.push(rec);
  }
  return { n: n, bad: bad, warn: warn };
})
"""

bad_all = []; warn_all = []; checked = 0


def run(s, state, scope=None):
    global checked
    r = s.js('(%s)(%s)' % (JS, json.dumps(scope)))
    if r.get('missing'):
        print('  (بدونِ دامنه: %s در %s)' % (scope, state)); return
    checked += r['n']
    for b in r['bad']: bad_all.append((state, b))
    for w in r['warn']: warn_all.append((state, w))


def close_modals(s):
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)


s = Session(W, H, dpr=1)
try:
    s.open(); s.sleep(400); s.js(SEED)
    s.page.click('#sp-start'); s.sleep(900); close_modals(s)
    print('— تمِ پیش‌فرض: صفحه‌ها')
    for sid in SCREENS:
        s.js('ORB.ui.go(%s)' % json.dumps(sid)); s.sleep(800); close_modals(s); run(s, 'fa/' + sid)
    print('— بازی و پنجره‌ها')
    s.js('ORB.play.startCamp(1,3)'); s.sleep(2200); close_modals(s); run(s, 'fa/play')
    s.js('ORB.play.pause()'); s.sleep(600); run(s, 'fa/play-pause', '.modal:last-of-type'); close_modals(s)
    s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(700); close_modals(s)
    s.js('void ORB.ui.confirm({ title: "عنوان", body: "متنِ پرسش", ok: "تأیید", cancel: "انصراف" })'); s.sleep(500); run(s, 'fa/confirm', '.modal:last-of-type'); close_modals(s)
    s.js('void ORB.ui.confirm({ title: "عنوان", body: "متنِ پرسش", ok: "حذف", cancel: "انصراف", danger: true })'); s.sleep(500); run(s, 'fa/confirm-danger', '.modal:last-of-type'); close_modals(s)
    s.js('void ORB.ui.alert("عنوان", "پیام")'); s.sleep(500); run(s, 'fa/alert', '.modal:last-of-type'); close_modals(s)
    if os.environ.get('THEMES', '1') != '0':
        ids = s.js('ORB.content.themes.map(function(t){return t.id})')
        for tid in ids:
            s.js('(function(id){var S=ORB.store.state;S.equip.theme=id;ORB.ui.applyTheme();})(%s)' % json.dumps(tid)); s.sleep(300)
            print('— تم', tid)
            for sid in THEME_SCREENS:
                s.js('ORB.ui.go(%s,null,{replace:true})' % json.dumps(sid)); s.sleep(650); close_modals(s); run(s, tid + '/' + sid)
    errs = s.jserrors()
finally:
    s.close()


def show(title, rows, limit):
    # گروه‌بندی بر پایه‌ی (عنصر، متن، رنگ‌ها) تا یک ایرادِ تکراری در چند صفحه فقط یک‌بار بیاید
    grp = {}
    for st, r in rows:
        k = (r['who'], r['t'], r['fg'], r['bg'])
        g = grp.setdefault(k, {'r': r, 'states': []}); g['states'].append(st)
    items = sorted(grp.values(), key=lambda g: g['r']['ratio'])
    print('\n%s: %d مورد (یکتا)' % (title, len(items)))
    for g in items[:limit]:
        r = g['r']
        print('  %.2f  %-26s «%s»  %s روی %s  %dpx/%d  ← %s%s' % (r['ratio'], r['who'][:26], r['t'], r['fg'], r['bg'], r['px'], r['wt'], ', '.join(g['states'][:3]), ' …' if len(g['states']) > 3 else ''))
    return len(items)


print('\nعنصرِ متنیِ سنجیده‌شده: %d' % checked)
nb = show('خطا (کنتراست < ۳)', bad_all, 60)
nw = show('هشدار (< ۴٫۵ برای متنِ معمولی)', warn_all, 25)
if errs: print('\nخطای JS:', errs[:3])
fail = nb > 0 or bool(errs) or (STRICT and nw > 0)
print('\nنتیجه:', 'همه‌چیز درست' if not fail else 'ایراد دارد')
sys.exit(1 if fail else 0)
