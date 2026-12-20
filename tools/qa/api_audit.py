"""ممیزی API: هر «ORB.ماژول.عضو» (و نام‌های کوتاه مثل ui.go, A.sfx, I.t) در JS باید در اجرای واقعی موجود باشد."""
import re, glob, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session, ROOT

refs = {}   # (mod, member) -> [files]
for f in sorted(glob.glob(os.path.join(ROOT, 'js', '**', '*.js'), recursive=True)):
    if 'mission_cache' in f: continue
    src = open(f, encoding='utf-8').read()
    src_nc = re.sub(r'/\*.*?\*/', '', src, flags=re.S)
    src_nc = re.sub(r'(?m)^\s*//.*$', '', src_nc)
    rel = os.path.relpath(f, ROOT)
    aliases = {}
    for m in re.finditer(r'\b([A-Za-z_]\w*)\s*=\s*(?:G\.)?ORB\.(\w+)\s*(?=[,;\n])', src_nc):
        aliases[m.group(1)] = m.group(2)
    for m in re.finditer(r'\bORB\.(\w+)\.(\w+)', src_nc):
        refs.setdefault((m.group(1), m.group(2)), set()).add(rel)
    for al, mod in aliases.items():
        if len(al) > 3 or al in ('c', 'st', 's', 'e', 'x', 'n'): continue
        for m in re.finditer(r'(?<![\w.$])' + re.escape(al) + r'\.(\w+)', src_nc):
            refs.setdefault((mod, m.group(1)), set()).add(rel + ' (' + al + ')')

s = Session(412, 915)
try:
    s.open(); s.sleep(300)
    pairs = sorted(refs.keys())
    res = s.js("""(function(pairs){var out=[];pairs.forEach(function(p){var m=ORB[p[0]];if(m==null){out.push([p[0],p[1],'no-module']);return;}if(typeof m==='function'||typeof m==='object'){if(!(p[1] in Object(m)))out.push([p[0],p[1],'missing']);}});return out;})""", None) if False else s.page.evaluate("""pairs=>{var out=[];pairs.forEach(function(p){var m=ORB[p[0]];if(m==null){out.push([p[0],p[1],'no-module']);return;}if(!(p[1] in Object(m)))out.push([p[0],p[1],'missing']);});return out;}""", [list(p) for p in pairs])
finally:
    s.close()
# بعضی عضوها پویا یا اختیاری‌اند؛ فهرست را ببینید
bad = 0
for mod, mem, why in res:
    print('✘ %s.%s (%s)  ←  %s' % (mod, mem, why, ', '.join(sorted(refs[(mod, mem)]))[:140])); bad += 1
print('کل ارجاع:', len(refs), '| ناموجود:', bad)
sys.exit(1 if bad else 0)
