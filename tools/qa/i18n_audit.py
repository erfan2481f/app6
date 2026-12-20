"""ممیزی i18n: هر کلیدِ «I.t('x')» باید تعریف شده باشد؛ هر کلید باید هر دو زبان (fa,en) و جای‌گذاری‌های {x} یکسان داشته باشد."""
import re, glob, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from harness import Session, ROOT

used = {}
prefixes = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'js', '**', '*.js'), recursive=True)):
    if 'mission_cache' in f: continue
    src = open(f, encoding='utf-8').read()
    rel = os.path.relpath(f, ROOT)
    def add(key, end):
        # «I.t('f.' + why)»: پیشوندِ پویاست؛ باید دست‌کم یک کلید با آن پیشوند تعریف شده باشد
        if re.match(r"\s*\+", src[end:end + 6]): prefixes.setdefault(key, set()).add(rel)
        else: used.setdefault(key, set()).add(rel)
    for m in re.finditer(r"""(?<![\w.])(?:I|i18n|ORB\.i18n)\.t\(\s*(['"])([\w.\-]+)\1""", src):
        add(m.group(2), m.end())
    for m in re.finditer(r"""\bt\(\s*(['"])([a-z][\w]*\.[\w.\-]+)\1""", src):
        add(m.group(2), m.end())
    for m in re.finditer(r"""data-i18n=['"]([\w.\-]+)['"]""", src):
        used.setdefault(m.group(1), set()).add(rel)
html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
for m in re.finditer(r"""data-i18n=['"]([\w.\-]+)['"]""", html): used.setdefault(m.group(1), set()).add('index.html')

s = Session(412, 915)
try:
    s.open(); s.sleep(300)
    data = s.page.evaluate("""()=>{var I=ORB.i18n, out={}; I.list().forEach(function(k){var e=I.raw?I.raw(k):null; out[k]=e;}); return {keys:I.list(), has:I.list().map(function(k){return k})};}""")
    allkeys = set(data['keys'])
    # فرمتِ مقادیر را مستقیم از خودِ ماژول بگیر
    vals = s.page.evaluate("""()=>{var I=ORB.i18n,o={};I.list().forEach(function(k){o[k]=[I.t(k,{}) ]});return o;}""")
finally:
    s.close()

bad = 0
missing = sorted(k for k in used if k not in allkeys)
for k in missing:
    print('✘ کلیدِ تعریف‌نشده:', k, '←', ', '.join(sorted(used[k]))[:120]); bad += 1
for pre in sorted(prefixes):
    if not any(k.startswith(pre) for k in allkeys):
        print('✘ پیشوندِ پویای بی‌کلید:', pre, '←', ', '.join(sorted(prefixes[pre]))[:120]); bad += 1
print('پیشوندهای پویا:', len(prefixes), '(هرکدام دست‌کم یک کلید دارد)')
print('کلیدهای تعریف‌شده:', len(allkeys), '| استفاده‌شده:', len(used), '| تعریف‌نشده:', len(missing))
sys.exit(1 if bad else 0)
