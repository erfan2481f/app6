#!/usr/bin/env python3
"""ممیزیِ هدفِ لمس برای صفحه‌ی بازی (مأموریت اردو، روزانه، بی‌پایان) + منوی مکث + نتیجه.
استفاده: python3 tools/qa/touch_audit_play.py [W H]"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(sys.argv[1]) if len(sys.argv) > 1 else 360
H = int(sys.argv[2]) if len(sys.argv) > 2 else 640
JS = r"""
(function(){
  var out = [], sel = 'button, a[href], input, select, textarea, [role=button]';
  document.querySelectorAll(sel).forEach(function(e){
    var r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
    var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || cs.pointerEvents === 'none') return;
    if (e.closest('.hide, [hidden]')) return;
    if (r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight) return;
    var m = Math.min(r.width, r.height);
    if (m < 44) out.push([(e.id || '') + '|' + (e.className || e.tagName) + '|' + ((e.textContent || '').trim().slice(0, 14)), Math.round(r.width), Math.round(r.height)]);
  });
  return out;
})()
"""
s = Session(W, H, dpr=1)
bad = {}
def audit(tag):
    r = s.js(JS)
    if r: bad[tag] = r
try:
    s.open(); s.sleep(400); s.js(SEED)
    s.page.click('#sp-start'); s.sleep(900)
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)
    for tag, js in [('camp 1-1', 'ORB.play.startCamp(1,1)'), ('camp 2-5', 'ORB.play.startCamp(2,5)'),
                    ('daily', 'ORB.play.startDaily()'), ('endless', 'ORB.play.startEndless()')]:
        s.js(js); s.sleep(2200)
        for _ in range(3):
            if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)
        audit(tag)
        s.js('ORB.play.pause()'); s.sleep(700); audit(tag + ' / pause')
        s.js('ORB.ui.closeAllModals()'); s.sleep(300)
        s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(700)
        for _ in range(2):
            if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(250)
    print('errors:', s.jserrors())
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
