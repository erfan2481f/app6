#!/usr/bin/env python3
"""دورِ ۳ — نشتِ منابع و کندیِ پردازنده (Chrome headless، نه گوشیِ واقعی):
 الف) ۳۰ چرخه‌ی «ورود/خروج» به بازی، ساندباکس، جعبه‌ی موزیکال و همه‌ی صفحه‌ها؛ بعد از GCِ اجباری شمارِ گره‌های DOM، شنونده‌های رویداد،
    پشته‌ی JS، شنونده‌های روی window/document/body، بازه‌های زمانی (setInterval)، حلقه‌های هم‌زمانِ rAF و AudioContext بین چرخه‌ی ۶ و ۳۰ نباید بالا بروند.
 ب) همان صحنه‌های سنگین با ۴× و ۶× کندیِ CPU (معادلِ تقریبیِ گوشی‌های میان‌رده/ضعیف): فاصله‌ی فریم‌ها و هزینه‌ی JS.
استفاده: python3 tools/qa/leak_perf.py [leak|perf]    (بدونِ آرگومان هر دو)"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

W = int(os.environ.get('W', 412)); H = int(os.environ.get('H', 915)); DPR = float(os.environ.get('DPR', 2))
VARIANT = os.environ.get('VARIANT', '')
MODE = sys.argv[1] if len(sys.argv) > 1 else 'all'
CYCLES = int(os.environ.get('CYCLES', 30))
RATES = [int(x) for x in os.environ.get('RATES', '1,4,6').split(',')]
QUALITY = os.environ.get('QUALITY', 'auto')                 # auto: حاکمِ کیفیت فرصت دارد جا بیفتد؛ high: بدترین حالتِ خام
SETTLE = int(os.environ.get('SETTLE', 24))                # ثانیه‌ی صبر پیش از اندازه‌گیری در حالتِ auto با CPUِ کُند
SCENES = os.environ.get('SCENES', 'home,play,sb,mb').split(',')

INIT = r"""
(function () {
  var L = { win: 0, doc: 0, body: 0, html: 0 }, ids = new WeakMap(), nid = 1, keys = new WeakMap();
  function idOf(f) { var k = ids.get(f); if (!k) { k = nid++; ids.set(f, k); } return k; }
  function bucket(t) { return t === window ? 'win' : t === document ? 'doc' : (document.body && t === document.body) ? 'body' : t === document.documentElement ? 'html' : null; }
  function cap(o) { return (o === true || (o && o.capture)) ? 1 : 0; }
  var add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, opt) {
    var b = bucket(this);
    if (b && fn && !(opt && opt.once)) { var key = type + '|' + cap(opt) + '|' + idOf(fn), s = keys.get(this); if (!s) { s = {}; keys.set(this, s); } if (!s[key]) { s[key] = 1; L[b]++; } }
    return add.apply(this, arguments);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opt) {
    var b = bucket(this);
    if (b && fn) { var key = type + '|' + cap(opt) + '|' + idOf(fn), s = keys.get(this); if (s && s[key]) { delete s[key]; L[b]--; } }
    return rem.apply(this, arguments);
  };
  var raf = window.requestAnimationFrame, calls = {}, maxConc = 0, last = -1;
  window.requestAnimationFrame = function (cb) {
    return raf.call(window, function (ts) {
      if (ts !== last) { calls = {}; last = ts; } calls[ts] = (calls[ts] || 0) + 1; if (calls[ts] > maxConc) maxConc = calls[ts];
      cb(ts);
    });
  };
  var si = window.setInterval, ci = window.clearInterval, live = {};
  window.setInterval = function (fn, ms) { var id = si.apply(window, arguments); live[id] = 1; return id; };
  window.clearInterval = function (id) { delete live[id]; return ci.call(window, id); };
  var AC = window.AudioContext || window.webkitAudioContext, acN = 0;
  if (AC) { var W = function () { acN++; return new AC(arguments[0]); }; W.prototype = AC.prototype; window.AudioContext = W; }
  /* اندازه‌گیریِ فریم */
  var fr = [], cost = [], on = false, lastTs = 0, curTs = -1, curCost = 0, cbs = 0, nFrames = 0, rafw = window.requestAnimationFrame;
  window.requestAnimationFrame = function (cb) {
    return rafw.call(window, function (ts) {
      var a = performance.now();
      try { cb(ts); } finally {
        if (on) {
          var d = performance.now() - a; cbs++;
          if (ts === curTs) curCost += d;             /* چند فراخوانیِ rAF در یک فریم = یک فریم */
          else { if (curTs >= 0) cost.push(curCost); curTs = ts; curCost = d; nFrames++; if (lastTs) fr.push(ts - lastTs); lastTs = ts; }
        }
      }
    });
  };
  window.__lk = {
    snap: function () { return { L: JSON.parse(JSON.stringify(L)), iv: Object.keys(live).length, conc: maxConc, ac: acN }; },
    resetConc: function () { maxConc = 0; },
    startF: function () { fr = []; cost = []; lastTs = 0; curTs = -1; curCost = 0; cbs = 0; nFrames = 0; on = true; },
    stopF: function () {
      on = false; if (curTs >= 0) cost.push(curCost); var f = fr.slice().sort(function (a, b) { return a - b; }), c = cost.slice().sort(function (a, b) { return a - b; }), n = f.length;
      var p = function (a, q) { return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : 0; };
      var sum = f.reduce(function (x, y) { return x + y; }, 0);
      return { n: n, fps: n ? +(1000 / (sum / n)).toFixed(1) : 0, p50: +p(f, .5).toFixed(1), p95: +p(f, .95).toFixed(1), max: +(f[n - 1] || 0).toFixed(1), jank: n ? +(100 * f.filter(function (x) { return x > 50; }).length / n).toFixed(1) : 0,
               jsAvg: +(c.reduce(function (x, y) { return x + y; }, 0) / Math.max(1, c.length)).toFixed(2), jsP95: +p(c, .95).toFixed(2), cbPerFrame: +(cbs / Math.max(1, nFrames)).toFixed(2) };
    }
  };
})();
"""

s = Session(W, H, dpr=DPR)
s.page.add_init_script(INIT)
cdp = s.ctx.new_cdp_session(s.page)
fails = []


def check(label, cond, extra=''):
    print(('  ✔ ' if cond else '  ✘ ') + label + ((' — ' + str(extra)) if extra and not cond else ''), flush=True)
    if not cond: fails.append(label)


def close_modals():
    for _ in range(3):
        if s.js('ORB.ui.hasModal()'): s.js('ORB.ui.closeAllModals()'); s.sleep(200)


def metrics():
    s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(1500); close_modals(); s.js('window.__lk.resetConc()'); s.sleep(2000)     # حالتِ پایدار: حلقه‌های هم‌زمانِ rAF
    d = s.js('window.__lk.snap()')
    cdp.send('HeapProfiler.collectGarbage'); cdp.send('HeapProfiler.collectGarbage'); s.sleep(200)
    m = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
    return {'nodes': int(m.get('Nodes', 0)), 'lst': int(m.get('JSEventListeners', 0)), 'heapMB': round(m.get('JSHeapUsedSize', 0) / 1048576, 2),
            'docN': s.js('document.getElementsByTagName("*").length'), 'win': d['L']['win'], 'doc': d['L']['doc'], 'body': d['L']['body'], 'html': d['L']['html'], 'iv': d['iv'], 'conc': d['conc'], 'ac': d['ac']}


def cycle(i):
    s.js('ORB.play.startCamp(1,2)'); s.sleep(650); close_modals()
    s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(250); close_modals()
    for scr in ('sandbox', 'musicbox'):
        s.js('ORB.ui.go(%s)' % json.dumps(scr)); s.sleep(450); close_modals()
        s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(200)
    for scr in ('shop', 'album', 'quests', 'achievements', 'profile', 'settings', 'journey', 'workshop', 'daily', 'more', 'home'):
        s.js('ORB.ui.go(%s)' % json.dumps(scr)); s.sleep(90); close_modals()


def leak():
    print('— الف) نشتِ منابع: %d چرخه (بازی/ساندباکس/جعبه/۱۱ صفحه)' % CYCLES)
    base = None
    s.js('window.__lk.resetConc()')
    for i in range(1, CYCLES + 1):
        cycle(i)
        if i == 6:
            base = metrics(); print('   چرخه‌ی ۶ :', base, flush=True)
        elif i in (20, 40, 60) and i < CYCLES:
            m_ = metrics(); print('   چرخه‌ی %d: heap=%.2fMB nodes=%d listeners=%d' % (i, m_['heapMB'], m_['nodes'], m_['lst']), flush=True)
    end = metrics(); print('   چرخه‌ی %d:' % CYCLES, end, flush=True)
    d = lambda k: end[k] - base[k]
    check('گره‌های DOM (پس از GC) رشد نمی‌کنند (≤ +۵٪)', end['nodes'] <= base['nodes'] * 1.05 + 20, (base['nodes'], end['nodes']))
    check('گره‌های زنده‌ی صفحه رشد نمی‌کنند', end['docN'] <= base['docN'] + 30, (base['docN'], end['docN']))
    check('شنونده‌های رویداد (پس از GC) رشد نمی‌کنند (≤ +۵٪)', end['lst'] <= base['lst'] * 1.05 + 20, (base['lst'], end['lst']))
    check('شنونده‌های روی window/document/body/html ثابت‌اند', all(d(k) == 0 for k in ('win', 'doc', 'body', 'html')), {k: d(k) for k in ('win', 'doc', 'body', 'html')})
    check('بازه‌های زمانیِ setInterval باقی‌مانده رشد نمی‌کنند', d('iv') <= 0, (base['iv'], end['iv']))
    check('حلقه‌های هم‌زمانِ rAF رشد نمی‌کنند', end['conc'] <= base['conc'], (base['conc'], end['conc']))
    check('فقط یک AudioContext ساخته شده', end['ac'] <= 1, end['ac'])
    check('پشته‌ی JS (پس از GC) رشدِ معنادار ندارد (≤ +۳MB)', end['heapMB'] - base['heapMB'] <= 3.0, (base['heapMB'], end['heapMB']))


def perf():
    print('— ب) کندیِ CPU: فاصله‌ی فریم‌ها (p50/p95) و هزینه‌ی JS')
    rows = []
    def settle(rate):
        if QUALITY == 'auto' and rate > 1: s.sleep(SETTLE * 1000)
    def pm():
        return {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
    def measure(name, secs):
        m0 = pm(); s.js('window.__lk.startF()'); s.sleep(int(secs * 1000)); r = s.js('window.__lk.stopF()'); r['name'] = name; rows.append(r)
        m1 = pm(); dd = lambda k: (m1.get(k, 0) - m0.get(k, 0)) * 1000.0 / max(1, secs)
        r['main'] = {'task': dd('TaskDuration'), 'script': dd('ScriptDuration'), 'layout': dd('LayoutDuration'), 'style': dd('RecalcStyleDuration')}
        r['lvl'] = s.js('ORB.perf.level()'); gs = s.js('ORB.perf._state()'); print('      ↳ حاکمِ کیفیت: پله %d (دقت ×%.2f)%s' % (r['lvl'], s.js('ORB.perf.scale()'), ' [قفل]' if gs.get('locked') else ''), flush=True)
        if os.environ.get('MAINSPLIT'): print('      ↳ main-thread ms/s: task=%.0f script=%.0f layout=%.0f style=%.0f' % (r['main']['task'], r['main']['script'], r['main']['layout'], r['main']['style']), flush=True)
        print('   %-30s fps=%5.1f  p50=%5.1fms  p95=%5.1fms  max=%6.1fms  >50ms=%4.1f%%  JS(avg/p95)=%5.2f/%5.2fms  rAF/فریم=%.2f' % (name, r['fps'], r['p50'], r['p95'], r['max'], r['jank'], r['jsAvg'], r['jsP95'], r['cbPerFrame']), flush=True)
        return r
    out = {}
    s.js('ORB.store.state.settings.quality = %s; ORB.ui.applySettings()' % json.dumps(QUALITY)); print('  کیفیتِ تصویر: %s' % QUALITY)
    for rate in RATES:
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
        print('  ── CPU ×%d' % rate, flush=True)
        if 'home' in SCENES:
            s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(900); close_modals()
            out[(rate, 'home')] = measure('home (پس‌زمینه‌ی زنده)', 3)
        if 'play' in SCENES:
            s.js('ORB.play.startCamp(5,16)'); s.sleep(2600); close_modals(); s.sleep(300)
            s.js('(function(){var ps=ORB.play.session();ps.S.aim.a=ps.m.sol.a;ps.S.aim.p=ps.m.sol.p;ps.dirty=true;})()'); s.sleep(300)
            settle(rate)
            out[(rate, 'aim')] = measure('play 5-16 (نشانه‌گیری)', 3)
            s.page.click('#pl-launch', force=True); s.sleep(300)
            out[(rate, 'fly')] = measure('play 5-16 (پرواز)', 4)
            s.js('ORB.ui.go("home",null,{replace:true})'); s.sleep(700); close_modals()
        if 'sb' in SCENES:
            s.js('ORB.ui.go("sandbox",null,{replace:true})'); s.sleep(900); close_modals()
            s.page.click('#sb-menu'); s.sleep(450); s.page.click('#sbp-swarm'); s.sleep(1500); close_modals()
            settle(rate)
            out[(rate, 'sb')] = measure('sandbox swarm', 4)
        if 'mb' in SCENES:
            s.js('ORB.ui.go("musicbox",null,{replace:true})'); s.sleep(900); close_modals()
            s.page.click('#mb-pre'); s.sleep(450); s.page.click('#mb-p-orrery'); s.sleep(1500); close_modals()
            settle(rate)
            out[(rate, 'mb')] = measure('musicbox orrery', 4)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
    if set(RATES) != {1, 4, 6} or set(SCENES) != {'home', 'play', 'sb', 'mb'}:
        print('— (اجرای ناقص/پروب: معیارها بررسی نشدند)'); return
    print('— معیارها (صادقانه: headless بدونِ GPU؛ گوشیِ واقعی با GPU احتمالاً سبک‌تر در رسم و سنگین‌تر در JS است)')
    for key, lab in (('fly', 'پرواز'), ('sb', 'ساندباکس'), ('mb', 'جعبه‌ی موزیکال'), ('home', 'خانه')):
        r1 = out[(1, key)]
        check('%s ×۱: ≥ ۵۵ فریم/ثانیه، p95 ≤ ۲۰ms و حاکمِ کیفیت دست نمی‌زند' % lab, r1['fps'] >= 55 and r1['p95'] <= 20 and (QUALITY != 'auto' or r1['lvl'] == 0), r1)
        r4, r6 = out[(4, key)], out[(6, key)]
        check('%s ×۴: p95 فریم ≤ ۴۰ms و ≤ ۵٪ فریم‌ها بالای ۵۰ms' % lab, r4['p95'] <= 40 and r4['jank'] <= 5, r4)
        check('%s ×۶: p50 فریم ≤ ۳۴ms (≥ ۳۰fps) و ≤ ۱۰٪ فریم‌ها بالای ۵۰ms' % lab, r6['p50'] <= 34 and r6['jank'] <= 10, r6)


try:
    s.open(); s.sleep(500); s.js(SEED); s.page.click('#sp-start'); s.sleep(1000); close_modals(); s.sleep(500)
    cdp.send('Performance.enable')
    if 'nograin' in VARIANT: s.page.add_style_tag(content='#app::after{display:none!important}')
    if 'nobg' in VARIANT: s.page.add_style_tag(content='#bg{display:none!important}')
    if 'noanim' in VARIANT: s.page.add_style_tag(content='*,*::before,*::after{animation:none!important}')
    if MODE in ('all', 'leak'): leak()
    if MODE in ('all', 'perf'): perf()
    errs = s.jserrors(); check('بدونِ خطای JS', not errs, errs[:4])
finally:
    s.close()
print('\nنتیجه:', 'همه‌چیز درست' if not fails else '%d مشکل: %s' % (len(fails), '؛ '.join(fails)))
sys.exit(1 if fails else 0)
