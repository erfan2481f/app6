"""رفت‌وبرگشتِ ذخیره با رابطِ واقعی: ساندباکس (افزودن جرم + اسلات)، جعبه‌ی موزیکال، فروشگاه، تنظیمات، پروفایل، چند مأموریت.
بعد وضعیتِ زنده را ذخیره و دوباره بارگذاری می‌کنیم؛ اعتبارسنج‌ها نباید هیچ داده‌ی واقعی را تغییر دهند.
اجرا: python3 tools/qa/save_roundtrip.py"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session
from smoke_seed import SEED

CANON = """
function canon(v){return JSON.stringify(v,function(k,x){if(x&&typeof x==='object'&&!Array.isArray(x)){return Object.keys(x).sort().reduce(function(o,key){o[key]=x[key];return o;},{});}return x;});}
"""
DIFF = """
function diff(a,b,p,out){out=out||[];p=p||'';if(out.length>14)return out;
 var ao=a&&typeof a==='object'&&!Array.isArray(a), bo=b&&typeof b==='object'&&!Array.isArray(b);
 if(ao&&bo){var ks={};Object.keys(a).concat(Object.keys(b)).forEach(function(k){ks[k]=1;});Object.keys(ks).forEach(function(k){diff(a[k],b[k],p+'.'+k,out);});}
 else if(Array.isArray(a)&&Array.isArray(b)){for(var i=0;i<Math.max(a.length,b.length);i++)diff(a[i],b[i],p+'['+i+']',out);}
 else if(JSON.stringify(a)!==JSON.stringify(b))out.push(p+': '+JSON.stringify(a)+' -> '+JSON.stringify(b));
 return out;}
"""

s = Session(412, 915)
bad = 0
def check(name, ok, extra=''):
    global bad
    print(('  ✔ ' if ok else '  ✘ ') + name + (' — ' + str(extra) if extra and not ok else ''))
    if not ok: bad += 1

try:
    s.open()
    s.js(SEED)
    s.page.click('#sp-start'); s.sleep(900)
    # --- ساندباکس: ورود، افزودن چند جرم با لمس، ذخیره در اسلات، خروج (ذخیره‌ی آخرین صحنه)
    s.js("ORB.ui.go('sandbox')"); s.sleep(1200)
    box = s.js("(function(){var r=document.querySelector('#sb-cv').getBoundingClientRect();return [r.left,r.top,r.width,r.height];})()")
    for i, (fx, fy) in enumerate([(.3, .3), (.7, .4), (.5, .7), (.25, .75)]):
        x, y = box[0] + box[2] * fx, box[1] + box[3] * fy
        s.page.mouse.move(x, y); s.page.mouse.down(); s.sleep(60); s.page.mouse.move(x + 25, y + 10, steps=3); s.page.mouse.up(); s.sleep(200)
    s.sleep(800)
    s.page.click('#sb-menu'); s.sleep(500)
    s.page.click('#sbm-t-slot'); s.sleep(300)
    if s.js("!!document.querySelector('#sbs-save-0')"):
        s.page.click('#sbs-save-0'); s.sleep(400)
    s.page.keyboard.press('Escape'); s.sleep(300)
    s.js("ORB.ui.closeAllModals && ORB.ui.closeAllModals()"); s.sleep(200)
    s.js("ORB.ui.go('home')"); s.sleep(700)
    sb = s.js("(function(){var b=ORB.store.state.sb;return {last:!!(b.last&&b.last.b),n:b.last&&b.last.b?b.last.b.length:-1,slot:!!b.slots[0]};})()")
    print('  ساندباکس:', sb)
    check('آخرین صحنه‌ی ساندباکس ذخیره شد', sb['last'] and sb['n'] > 0)
    # --- جعبه‌ی موزیکال: چند لمس
    s.js("ORB.ui.go('musicbox')"); s.sleep(1200)
    mb = s.js("(function(){var r=document.querySelector('#mb-cv').getBoundingClientRect();return [r.left,r.top,r.width,r.height];})()")
    for fx, fy in [(.5, .15), (.5, .3), (.8, .5), (.2, .6)]:
        s.page.mouse.click(mb[0] + mb[2] * fx, mb[1] + mb[3] * fy); s.sleep(250)
    s.sleep(900)
    s.js("ORB.ui.go('home')"); s.sleep(700)
    print('  جعبه:', s.js("JSON.stringify(ORB.store.state.box)")[:160])
    # --- فروشگاه/پروفایل/تنظیمات با API (همان مسیرِ منطق)
    s.js("""(function(){var S=ORB.store.state,sh=ORB.shop;ORB.shop.offers().forEach(function(o){sh.buyOffer(o.id);});
      sh.buyCons('hint3');sh.buyCons('shield1');S.profile.name='نیلوفر';S.settings.sfx=.4;S.settings.reduceMotion=true;S.settings.textScale=1.15;
      S.flags.egg=S.flags.egg||{};S.flags.egg.ta=1;S.tips.sbTap=1;ORB.store.touch();})()""")
    # --- چند مأموریت کمپین با حل ذخیره‌شده (منطق خالص، رابطِ واقعی را به‌روز می‌کند)
    s.js("""(function(){var RL=ORB.rules;for(var k=0;k<6;k++){var nx=RL.nextMission();if(!nx||nx.locked)break;RL.complete(RL.campMission(nx.w,nx.i),{mode:'camp',w:nx.w,i:nx.i,stars:1+(k%3),dust:1,launches:1+k});}
      ORB.quests.refresh();ORB.achievements.check(true);ORB.daily.process();if(ORB.daily.canClaim())ORB.daily.claim();ORB.store.saveNow();})()""")
    s.sleep(400)
    # --- رفت‌وبرگشت
    res = s.js("""(function(){""" + CANON + DIFF + """
      var A=JSON.parse(JSON.stringify(ORB.store.state));
      var stored=localStorage.getItem('orbigami.save');
      var S0=JSON.parse(stored);
      var d1=diff(S0,A);                       // آنچه روی دیسک رفته با وضعیتِ زنده
      localStorage.setItem('orbigami.save',JSON.stringify(A)); ORB.store.load();
      var B=JSON.parse(JSON.stringify(ORB.store.state));
      var d2=diff(A,B);                        // بعد از بارگذاری
      localStorage.setItem('orbigami.save',JSON.stringify(B)); ORB.store.load();
      var C=JSON.parse(JSON.stringify(ORB.store.state)); var d3=diff(B,C);   // ایدمپوتنت
      var code=ORB.store.exportCode(); var okImp=ORB.store.importCode(code).ok; var D=JSON.parse(JSON.stringify(ORB.store.state)); var d4=diff(C,D);
      return {d1:d1,d2:d2,d3:d3,d4:d4,okImp:okImp,verr:ORB.store.vErrors,keys:Object.keys(A).length,size:stored.length};})()""")
    print('  اندازه‌ی ذخیره: %d بایت، %d کلید سطح‌بالا' % (res['size'], res['keys']))
    check('ذخیره‌ی روی دیسک = وضعیتِ زنده', not res['d1'], res['d1'][:5])
    check('بارگذاری هیچ داده‌ی واقعی را تغییر نمی‌دهد', not res['d2'], res['d2'][:8])
    check('بارگذاریِ دوباره ایدمپوتنت است', not res['d3'], res['d3'][:5])
    check('export → import یکسان است', res['okImp'] and not res['d4'], res['d4'][:5])
    check('هیچ اعتبارسنجی پرتاب نکرد', not res['verr'], res['verr'])
    # صفحه‌های اصلی بعد از بارگذاریِ دوباره بی‌خطا باز می‌شوند
    for scr in ['home', 'journey', 'sandbox', 'album', 'more', 'shop', 'quests', 'achievements', 'profile', 'settings', 'musicbox', 'workshop', 'daily']:
        try:
            s.js("ORB.ui.go(%s)" % json.dumps(scr)); s.sleep(350)
        except Exception as e:
            check('باز شدنِ ' + scr, False, e)
    errs = s.jserrors()
    check('بدونِ خطای JS', not errs, errs[:4])
finally:
    s.close()
print('\nنتیجه:', 'همه‌چیز درست' if not bad else '%d مشکل' % bad)
sys.exit(1 if bad else 0)
