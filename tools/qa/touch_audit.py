#!/usr/bin/env python3
"""ممیزیِ هدفِ لمس: همه‌ی عنصرهای تعاملیِ قابل‌دیدِ هر صفحه باید دست‌کم ۴۴×۴۴ پیکسل باشند (یا بزرگ‌تر با ناحیه‌ی ضربه‌ی کافی).
استفاده: python3 tools/qa/touch_audit.py [W H]   (پیش‌فرض ۳۶۰×۶۴۰)"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(sys.argv[1]) if len(sys.argv) > 1 else 360
H = int(sys.argv[2]) if len(sys.argv) > 2 else 640
SCREENS = ['home', 'journey', 'sandbox', 'album', 'more', 'shop', 'workshop', 'quests', 'achievements', 'daily', 'profile', 'settings', 'musicbox']
JS = r"""
(function(){
  var out = [], sel = 'button, a[href], input, select, textarea, [role=button], .tile, .ccard, .node';
  document.querySelectorAll(sel).forEach(function(e){
    if (e.closest('.hide, [hidden]')) return;
    var r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
    var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || cs.pointerEvents === 'none') return;
    if (r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight + 4000) return;
    var m = Math.min(r.width, r.height);
    if (e.tagName === 'INPUT' && e.type === 'range') { if (r.height < 44) out.push([e.id || e.className, Math.round(r.width), Math.round(r.height)]); return; }
    if (m < 44) out.push([(e.id || '') + '|' + (e.className || e.tagName) + '|' + ((e.textContent || '').trim().slice(0, 14)), Math.round(r.width), Math.round(r.height)]);
  });
  return out;
})()
"""
s = Session(W, H, dpr=1)
bad = {}
try:
    s.open(); s.sleep(400); s.js(SEED)
    s.page.click('#sp-start'); s.sleep(900)
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)
    for sc in SCREENS:
        s.js('ORB.ui.go("%s")' % sc); s.sleep(1200)
        for _ in range(3):
            if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(200)
        r = s.js(JS)
        if r: bad[sc] = r
finally:
    s.close()
n = sum(len(v) for v in bad.values())
for sc, v in bad.items():
    print('==', sc, len(v))
    seen = set()
    for name, w, h in v:
        k = (name.split('|')[0] or name.split('|')[1], w, h)
        if k in seen: continue
        seen.add(k); print('   %4dx%-4d %s' % (w, h, name))
print('TOTAL <44px:', n)
