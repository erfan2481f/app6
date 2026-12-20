#!/usr/bin/env python3
"""برچسب‌های دسترس‌پذیری (aria-label/title) و نامِ کنترل‌ها در هر دو زبان:
 • هر دکمه/کنترلِ بدونِ متنِ دیدنی باید aria-label داشته باشد؛
 • در حالتِ فارسی برچسبِ لاتینِ خالص (مثلاً «back») و رقمِ لاتین؛ در حالتِ انگلیسی برچسبِ فارسی نشتِ زبان است."""
import os, sys, re, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

SCREENS = ['home', 'journey', 'sandbox', 'album', 'more', 'shop', 'workshop', 'quests', 'achievements', 'daily', 'profile', 'settings', 'musicbox']
JS = r"""
(function () {
  function vis(el) { for (var e = el; e && e !== document.body; e = e.parentElement) { var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; }
    var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  var out = { labels: [], unnamed: [] };
  document.querySelectorAll('[aria-label],[title]').forEach(function (e) { ['aria-label', 'title'].forEach(function (a) { var v = e.getAttribute(a); if (v) out.labels.push([v, e.id || e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]]); }); });
  document.querySelectorAll('button, [role=button], input[type=range], input[type=checkbox], select').forEach(function (e) {
    if (!vis(e)) return;
    var txt = (e.textContent || '').replace(/[\s\u200c]+/g, '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\u25A0-\u25FF\u2190-\u21FF✨💎]/gu, '');
    if (!txt && !e.getAttribute('aria-label') && !e.getAttribute('title') && !e.labels) out.unnamed.push(e.id || e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]);
  });
  return out;
})()
"""
FA = re.compile(r'[\u0600-\u06FF]'); LAT = re.compile(r'[A-Za-z]{2,}'); DIG = re.compile(r'[0-9]')
bad = []
def check(lang, where, res):
    for v, who in res['labels']:
        if lang == 'en' and FA.search(v): bad.append((lang, where, who, 'برچسبِ فارسی در حالتِ انگلیسی', v))
        if lang == 'fa' and (LAT.search(v) or DIG.search(v)): bad.append((lang, where, who, 'برچسبِ لاتین/رقمِ لاتین در حالتِ فارسی', v))
    for who in res['unnamed']: bad.append((lang, where, who, 'کنترلِ بدونِ نامِ دسترس‌پذیر', ''))

for lang in ('fa', 'en'):
    s = Session(412, 915, dpr=1)
    try:
        s.open(); s.sleep(400); s.js(SEED)
        s.js("(function(l){var S=ORB.store.state;S.settings.lang=l;ORB.i18n.lang=l;ORB.ui.applySettings();ORB.ui.buildNav();})(%s)" % json.dumps(lang))
        s.page.click('#sp-start'); s.sleep(900)
        for _ in range(3):
            if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)
        for sid in SCREENS:
            s.js('ORB.ui.go(%s)' % json.dumps(sid)); s.sleep(800)
            if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(200)
            check(lang, sid, s.js(JS))
        # بازی + پنجره‌ی مکث
        s.js('ORB.play.startCamp(5,16)'); s.sleep(2000)
        for _ in range(2):
            if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(200)
        check(lang, 'play', s.js(JS))
        s.js('ORB.play.pause()'); s.sleep(500); check(lang, 'play-pause', s.js(JS)); s.js('ORB.ui.closeAllModals()'); s.sleep(200)
        # یک پنجره‌ی عمومیِ دارای ✕ و دکمه‌ی بازگشتِ صفحه
        s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(600)
        s.js('ORB.ui.modal({ title: "x", body: document.createElement("div") })'); s.sleep(400); check(lang, 'modal', s.js(JS)); s.js('ORB.ui.closeAllModals()')
        errs = s.jserrors()
        if errs: bad.append((lang, 'js', '', 'خطای JS', str(errs[:2])))
    finally:
        s.close()
seen = set(); n = 0
for b in bad:
    k = (b[0], b[2], b[3], b[4])
    if k in seen: continue
    seen.add(k); n += 1; print('✘', b[0], '|', b[1], '|', b[2], '|', b[3], '|', b[4])
print('\nنتیجه:', 'همه‌چیز درست' if not n else '%d مورد' % n)
sys.exit(1 if n else 0)
