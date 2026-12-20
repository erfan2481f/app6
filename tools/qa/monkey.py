#!/usr/bin/env python3
"""میمون — ممیزیِ «دکمه‌ی مرده/بی‌صدا/ناقابل‌کلیک» با لمسِ واقعی (Playwright، کروم headless).

برای هر صفحه (و هر پنجره‌ای که با کلیک باز شود، تا عمقِ ۲) همه‌ی کنترل‌های دیده‌شده را یکی‌یکی می‌زند و می‌سنجد:
  • خطای JS (pageerror / console.error)           → ✘ مشکل
  • «ناقابل‌کلیک» (زیرِ لایه‌ی دیگر / بیرونِ صفحه)  → ✘ مشکل
  • «بی‌اثر»: نه DOM عوض شد، نه صفحه/پنجره، نه ذخیره، نه صدا → ✘ دکمه‌ی مرده
  • «بی‌صدا»: اثر داشت ولی هیچ sfx پخش نشد        → ⚠ هشدار (باید صدای رابط داشته باشد)
  • بدونِ نامِ دسترس‌پذیر (نه متن، نه aria-label)    → ⚠ هشدار
استفاده:  python3 tools/qa/monkey.py [screen ...]      (متغیرهای محیطی: W, H, DEEP=0|1)
خروجیِ ≠ ۰ یعنی دست‌کم یک مشکلِ ✘ پیدا شد."""
import os, sys, json, time
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(os.environ.get('W', 412)); H = int(os.environ.get('H', 915)); DEEP = os.environ.get('DEEP', '1') == '1'
LANGMODE = os.environ.get('LANGMODE', '')            # fa | en : زبانِ رابط را ثابت نگه می‌دارد و متنِ دیده‌شده را برای نشتِ زبان/رقم می‌سنجد
TEXTAUDIT = bool(LANGMODE)
_SCREENS = ['home', 'journey', 'sandbox', 'album', 'more', 'shop', 'workshop', 'quests', 'achievements', 'daily', 'profile', 'settings', 'musicbox']
# هر ریشه: (نام، کدِ JS برای رسیدن به آن، میلی‌ثانیه‌ی انتظار)
ROOTS = [(n, 'ORB.ui.go(%s,null,{replace:true})' % json.dumps(n), 650) for n in _SCREENS] + [
    ('play-1-1', 'ORB.play.startCamp(1,1)', 2300), ('play-3-5', 'ORB.play.startCamp(3,5)', 2300),
    ('play-daily', 'ORB.play.startDaily()', 2300), ('play-endless', 'ORB.play.startEndless()', 2300)]
only = sys.argv[1:]
if only: ROOTS = [r for r in ROOTS if r[0] in only or (r[0].startswith('play') and 'play' in only)]

INIT = """
window.__mk = { mut: 0, sfx: 0, touch: 0, toast: 0 };
new MutationObserver(function (m) { window.__mk.mut += m.length; }).observe(document, { subtree: true, childList: true, characterData: true,
  attributes: true, attributeFilter: ['class', 'aria-checked', 'aria-pressed', 'aria-selected', 'aria-expanded', 'disabled', 'value', 'checked', 'hidden', 'src', 'data-state'] });
"""
HOOK = """
(function () {
  if (window.__mkHooked) return; window.__mkHooked = true;
  var a = ORB.audio, f = a.sfx; a.sfx = function () { window.__mk.sfx++; return f.apply(this, arguments); };
  var s = ORB.store, t = s.touch; s.touch = function () { window.__mk.touch++; return t.apply(this, arguments); };
  var u = ORB.ui, tt = u.toast; u.toast = function () { window.__mk.toast++; return tt.apply(this, arguments); };
})()
"""
ENUM = """
(function () {
  document.querySelectorAll('[data-mk]').forEach(function (e) { e.removeAttribute('data-mk'); });
  var modals = document.querySelectorAll('#modal-root .modal:not(.closing)');
  var roots = modals.length ? [modals[modals.length - 1]] : [document.querySelector('.screen:not(.leave)'), document.getElementById('nav')];
  var sel = 'button, [role=button], a[href], input, select, textarea, .card.link, .tap';
  var out = [], seen = new Set();
  roots.forEach(function (root) {
    if (!root) return;
    root.querySelectorAll(sel).forEach(function (e) {
      if (seen.has(e)) return; seen.add(e);
      var r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none' || +cs.opacity < 0.05) return;
      if (e.disabled || e.getAttribute('aria-disabled') === 'true' || e.closest('.hidden,[hidden]')) return;
      if (e.id === 'sp-start') return;
      e.setAttribute('data-mk', out.length);
      out.push({ i: out.length, tag: e.tagName.toLowerCase(), id: e.id || '', cls: String(e.className).slice(0, 36), type: e.type || '',
        txt: (e.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 22), aria: e.getAttribute('aria-label') || e.title || '' });
    });
  });
  return out;
})()
"""
STATE = "(function(){return {s: ORB.ui.screenId(), m: document.querySelectorAll('#modal-root .modal:not(.closing)').length, k: window.__mk ? Object.assign({}, window.__mk) : null};})()"

TEXT_JS = """
(function () {
  var out = [], skip = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CANVAS: 1 };
  function vis(el) { for (var e = el; e && e !== document.body; e = e.parentElement) { var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; }
    var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
  while ((n = w.nextNode())) { var t = n.nodeValue.replace(/\\s+/g, ' ').trim(); if (!t) continue; var p = n.parentElement; if (!p || skip[p.tagName] || !vis(p)) continue; out.push(t); }
  document.querySelectorAll('[placeholder]').forEach(function (e) { if (vis(e)) out.push(e.getAttribute('placeholder')); });
  document.querySelectorAll('[aria-label],[title]').forEach(function (e) { if (!vis(e)) return; ['aria-label', 'title'].forEach(function (a) { var v = e.getAttribute(a); if (v) out.push(v); }); });
  return out;
})()
"""
import re as _re
FA_RE = _re.compile(r'[\u0600-\u06FF\u200c]')
LAT_WORD = _re.compile(r'[A-Za-z]{2,}')
leaks = {}
FA_ALLOW_LATIN = set()          # واژه‌های لاتینِ مجاز در متنِ فارسی
EN_ALLOW_FA = {'فارسی', 'مهسا'}   # برچسبِ انتخابِ زبان + نامی که بازیکن خودش نوشته (در seed)
def audit_text(label):
    if not TEXTAUDIT: return
    try: texts = s.js(TEXT_JS)
    except Exception: return
    for tx in texts:
        if LANGMODE == 'en':
            if tx in EN_ALLOW_FA: continue
            if FA_RE.search(tx): leaks.setdefault(('متنِ فارسی در حالتِ انگلیسی', tx), set()).add(label)
        else:
            if _re.search(r'[0-9]', tx): leaks.setdefault(('رقمِ لاتین در حالتِ فارسی', tx), set()).add(label)
            for wd in LAT_WORD.findall(tx):
                if wd not in FA_ALLOW_LATIN: leaks.setdefault(('واژه‌ی لاتین در حالتِ فارسی: ' + wd, tx), set()).add(label)

def ensure_lang():
    if not LANGMODE: return
    s.js("(function(l){var S=ORB.store.state;if(S.settings.lang!==l){S.settings.lang=l;ORB.i18n.lang=l;ORB.ui.applySettings();ORB.ui.buildNav();}})(%s)" % json.dumps(LANGMODE))

s = Session(W, H, dpr=1)
s.page.add_init_script(INIT)
problems, warns = [], []
stats = {'clicks': 0, 'states': 0}
t0 = time.time()

def log(*a): print(*a, flush=True)

def reset_to(root):
    name, js, wait = root
    s.js('ORB.ui.closeAllModals()')
    ensure_lang()
    s.js(js)
    s.sleep(wait)
    for _ in range(2):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(200)

def click_idx(i):
    """عنصرِ i‌ام را وسطِ صفحه می‌آورد، مطمئن می‌شود چیزی رویش نیست (elementFromPoint) و با ماوسِ واقعی لمس می‌کند؛ (ok, پیام)"""
    info = s.js("""(function (i) {
      var e = document.querySelector('[data-mk="' + i + '"]'); if (!e) return null;
      try { e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); } catch (x) { e.scrollIntoView(); }
      var r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return { off: true };
      var t = document.elementFromPoint(x, y), ok = !!t && (t === e || e.contains(t));
      return { x: x, y: y, ok: ok, top: t ? ((t.id ? '#' + t.id : '') + '.' + String(t.className).split(' ')[0] + ' <' + t.tagName.toLowerCase() + '>') : null };
    })(%d)""" % i)
    if not info: return False, 'عنصر ناپدید شد (بازسازیِ DOM)'
    if info.get('off'): return False, 'بیرونِ صفحه حتی بعد از اسکرول'
    if not info['ok']: return False, 'زیرِ لایه‌ی دیگر: ' + str(info['top'])
    s.page.mouse.click(info['x'], info['y'])
    return True, ''

def run_path(root, path):
    """ریشه را باز می‌کند و مسیرِ کلیک‌ها را بازپخش می‌کند؛ True اگر به همان حالت رسید"""
    reset_to(root)
    for step in path:
        els = s.js(ENUM)
        if step >= len(els): return False
        ok, _ = click_idx(step)
        if not ok: return False
        s.sleep(420)
    return True

def explore(root, path, depth):
    run_path(root, path) or log('  (مسیر بازپخش نشد)', root[0], path)
    els = s.js(ENUM); stats['states'] += 1
    label = '%s%s' % (root[0], ''.join(' › #%d' % p for p in path))
    audit_text(label)
    log('— %s : %d کنترل' % (label, len(els)))
    nxt = []
    for e in els:
        if LANGMODE and e['txt'] in ('فارسی', 'English'): continue     # کلیکِ کلیدِ زبان، زبانِ ممیزی را عوض می‌کند (در آزمونِ جداگانه پوشش داده شده)
        if e['tag'] == 'a' or e['type'] in ('file', 'text', 'search', 'number', 'email', 'password', 'url', 'tel') or e['tag'] == 'textarea': continue   # فقط فوکوس می‌گیرند
        if not run_path(root, path): break
        cur = s.js(ENUM)
        if e['i'] >= len(cur): break
        s.js(HOOK)
        before = s.js(STATE); errs0 = len(s.jserrors())
        if e['type'] == 'range':
            # اسلایدر: وسطِ نوار کلیک کنیم ممکن است مقدارِ فعلی را عوض نکند؛ دو نقطه‌ی ۲۰٪ و ۸۰٪ را لمس می‌کنیم و تغییرِ مقدار را می‌سنجیم
            geo = s.js("""(function (i) {
              var e = document.querySelector('[data-mk="' + i + '"]'); if (!e) return null;
              try { e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); } catch (x) {}
              var r = e.getBoundingClientRect();
              return { l: r.left, w: r.width, y: r.top + r.height / 2, v: e.value };
            })(%d)""" % e['i'])
            changed = False; stats['clicks'] += 1
            if geo:
                prev = geo['v']
                for f in (0.2, 0.8):
                    s.page.mouse.click(geo['l'] + geo['w'] * f, geo['y']); s.sleep(180)
                    nv = s.js('(document.querySelector(\'[data-mk="%d"]\') || {}).value' % e['i'])
                    if nv != prev: changed = True
                    prev = nv
            errs = s.jserrors()[errs0:]
            name = '%s [range%s] aria=%s' % (label, '#' + e['id'] if e['id'] else '', e['aria'])
            if errs: problems.append(('خطای JS', name, errs[0][:200])); log('  ✘ خطای JS', name, errs[0][:160])
            if not changed: problems.append(('دکمه‌ی بی‌اثر', name, 'مقدارِ اسلایدر عوض نشد')); log('  ✘ بی‌اثر', name)
            if not e['aria']: warns.append(('بدونِ نام', name)); log('  ⚠ اسلایدرِ بدونِ نام', name)
            continue
        s.js('window.__mk.mut=0;window.__mk.sfx=0;window.__mk.touch=0;window.__mk.toast=0'); s.sleep(260)
        idle = s.js('window.__mk.mut'); s.js('window.__mk.mut=0')
        ok, msg = click_idx(e['i']); stats['clicks'] += 1
        s.sleep(480)
        after = s.js(STATE); errs = s.jserrors()[errs0:]
        audit_text(label + ' ⟶ «' + e['txt'] + '»')
        name = '%s [%s%s%s] «%s»%s' % (label, e['tag'], '#' + e['id'] if e['id'] else '', '.' + e['cls'].split(' ')[0] if e['cls'] else '', e['txt'], (' aria=' + e['aria']) if e['aria'] and not e['txt'] else '')
        if not ok:
            problems.append(('ناقابل‌کلیک', name, msg)); log('  ✘ ناقابل‌کلیک', name, msg); continue
        if errs:
            problems.append(('خطای JS', name, errs[0][:200])); log('  ✘ خطای JS', name, errs[0][:160])
        changed_screen = after['s'] != before['s']; changed_modal = after['m'] != before['m']
        k = after['k'] or {}
        # بیش از یک رویدادِ DOM بیرون از حالتِ بیکاری، یا ذخیره/صدا/توست
        effect = changed_screen or changed_modal or k.get('touch', 0) > 0 or k.get('toast', 0) > 0 or k.get('mut', 0) > idle
        if not effect and not k.get('sfx', 0):
            problems.append(('دکمه‌ی بی‌اثر', name, '')); log('  ✘ بی‌اثر', name)
        elif not k.get('sfx', 0) and e['type'] != 'range':
            warns.append(('بی‌صدا', name)); log('  ⚠ بی‌صدا', name)
        if not e['txt'] and not e['aria'] and e['tag'] == 'button':
            warns.append(('بدونِ نام', name)); log('  ⚠ بدونِ نامِ دسترس‌پذیر', name)
        if changed_modal and after['m'] > before['m'] and DEEP and depth < 2:
            nxt.append(path + [e['i']])
    for p in nxt:
        explore(root, p, depth + 1)

try:
    s.open(); s.sleep(400); s.js(SEED)
    ensure_lang()
    s.page.click('#sp-start'); s.sleep(900)
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)
    s.js(HOOK)
    for root in ROOTS:
        explore(root, [], 1)
    log('\nزمان: %.0f ثانیه | حالت‌ها: %d | کلیک‌ها: %d' % (time.time() - t0, stats['states'], stats['clicks']))
    errs = s.jserrors()
    if errs: log('خطاهای کلیِ صفحه:', errs[:5])
finally:
    s.close()

log('\n===== نتیجه =====')
for kind in ('ناقابل‌کلیک', 'خطای JS', 'دکمه‌ی بی‌اثر'):
    items = [p for p in problems if p[0] == kind]
    log('%s: %d' % (kind, len(items)))
    for it in items: log('   -', it[1], it[2])
if TEXTAUDIT:
    log('\nنشتِ زبان/رقم (%s): %d متنِ یکتا' % (LANGMODE, len(leaks)))
    for (kind, tx), labs in sorted(leaks.items(), key=lambda kv: kv[0][0]):
        log('   • [%s] «%s»  ← %s' % (kind, tx[:90], ' | '.join(sorted(labs)[:2])[:160]))
log('هشدارِ بی‌صدا: %d | بدونِ نام: %d' % (len([w for w in warns if w[0] == 'بی‌صدا']), len([w for w in warns if w[0] == 'بدونِ نام'])))
for w in warns: log('   ~', w[0], w[1])
sys.exit(1 if problems or leaks else 0)
