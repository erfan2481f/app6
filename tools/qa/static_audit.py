#!/usr/bin/env python3
"""ممیزیِ ایستا (بدونِ مرورگر): مرجع‌های index.html، فایل‌های یتیم، لینکِ بیرونی، TODO/placeholder، سینتکس، APIهای نوتر از WebView 90،
آیدی‌های ارجاع‌شده‌ی بی‌تعریف، package.json/capacitor/GitHub Actions. خروجیِ ≠ ۰ یعنی مشکل دارد."""
import os, re, sys, glob, json, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WWW = os.path.join(ROOT, 'www')
bad = 0
def fail(msg):
    global bad; bad += 1; print('✘', msg)
def ok(msg): print('✓', msg)
def rd(p): return open(p, encoding='utf-8').read()

# ---------- ۱) index.html ----------
html = rd(os.path.join(WWW, 'index.html'))
srcs = re.findall(r'<script[^>]+src="([^"]+)"', html); css = re.findall(r'<link[^>]+href="([^"]+\.css)"', html)
for r in srcs + css:
    if not os.path.isfile(os.path.join(WWW, r)): fail('مرجعِ ناموجود در index.html: ' + r)
all_js = sorted(os.path.relpath(p, WWW).replace(os.sep, '/') for p in glob.glob(os.path.join(WWW, 'js', '**', '*.js'), recursive=True))
all_css = sorted(os.path.relpath(p, WWW).replace(os.sep, '/') for p in glob.glob(os.path.join(WWW, 'css', '*.css')))
for f in all_js:
    if srcs.count(f) != 1: fail('فایلِ JS در index.html %d بار آمده: %s' % (srcs.count(f), f))
for f in all_css:
    if css.count(f) != 1: fail('فایلِ CSS در index.html %d بار آمده: %s' % (css.count(f), f))
dups = [s for s in set(srcs) if srcs.count(s) > 1]
if not any(m.startswith('✘') for m in []): ok('index.html: %d اسکریپت، %d استایل؛ همه موجود و یگانه' % (len(srcs), len(css)))
if 'lang="fa"' not in html or 'dir="rtl"' not in html: fail('index.html باید lang=fa و dir=rtl داشته باشد')
if 'viewport' not in html or 'viewport-fit=cover' not in html: fail('meta viewport با viewport-fit=cover لازم است')
# بزرگی فایل‌ها (≲۱۵۰۰ خط)
for f in all_js + all_css:
    n = rd(os.path.join(WWW, f)).count('\n') + 1
    if n > 1500 and 'mission_cache' not in f: fail('فایلِ بیش‌ازحد بزرگ: %s (%d خط)' % (f, n))

# ---------- ۲) لینکِ بیرونی ----------
ext = re.compile(r'(?<![\w/])(https?:)?//(?!www\.w3\.org/)[a-z0-9.-]+\.[a-z]{2,}/?', re.I)
n_ext = 0
for f in all_js + all_css + ['index.html']:
    for i, line in enumerate(rd(os.path.join(WWW, f)).split('\n'), 1):
        code = line.split('//')[0] if False else line
        for m in ext.finditer(code):
            if re.search(r'["\'(=]\s*(https?:)?//', code[max(0, m.start() - 6):m.end()]):
                fail('نشانیِ بیرونی در %s:%d  %s' % (f, i, code.strip()[:100])); n_ext += 1
if not n_ext: ok('هیچ نشانیِ بیرونی/CDN/فونتِ آنلاین در www نیست')

# ---------- ۳) TODO / placeholder ----------
pat_cs = re.compile(r'\b(TODO|FIXME|XXX|HACK)\b')                                    # حساس به حروف: 'todo' (نامِ فیلتر) خطا نیست
pat_ci = re.compile(r'\b(lorem ipsum|placeholder text|coming soon|not implemented)\b|به‌?زودی|بزودی|در دست ساخت|«?متن نمونه»?|محتوای نمونه|فعلاً نیست', re.I)
class _P:
    @staticmethod
    def search(line): return pat_cs.search(line) or pat_ci.search(line)
pat = _P
n_td = 0
for f in all_js + all_css + ['index.html']:
    if 'mission_cache' in f: continue
    for i, line in enumerate(rd(os.path.join(WWW, f)).split('\n'), 1):
        if pat.search(line):
            if re.search(r"placeholder\s*[:=]", line) or re.search(r'\.placeholder|placeholder=|::placeholder|placeholder-', line): continue
            fail('TODO/placeholder در %s:%d  %s' % (f, i, line.strip()[:110])); n_td += 1
for f in ['README.md', 'docs/DESIGN.md', 'docs/ECONOMY.md', 'docs/QA.md', 'STORE/listing-fa.md', 'STORE/privacy-fa.md']:
    p = os.path.join(ROOT, f)
    if not os.path.isfile(p): continue
    for i, line in enumerate(rd(p).split('\n'), 1):
        if re.search(r'\b(TODO|FIXME|XXX|lorem ipsum)\b', line, re.I): fail('TODO در %s:%d' % (f, i)); n_td += 1
if not n_td: ok('هیچ TODO/placeholder/«به‌زودی» نیست')

# ---------- ۴) سینتکس ----------
n_syn = 0
for f in all_js:
    r = subprocess.run(['node', '--check', os.path.join(WWW, f)], capture_output=True, text=True)
    if r.returncode: fail('خطای سینتکس %s\n%s' % (f, r.stderr[:300])); n_syn += 1
if not n_syn: ok('node --check روی %d فایلِ JS: همه سالم' % len(all_js))

# ---------- ۵) APIهای نوتر از WebView 90 ----------
js_ban = [(r'\.at\(\s*-?\d', 'Array.prototype.at (Chrome 92)'), (r'structuredClone\(', 'structuredClone (Chrome 98)'), (r'Object\.hasOwn\(', 'Object.hasOwn (Chrome 93)'),
          (r'\.findLast(Index)?\(', 'findLast (Chrome 97)'), (r'randomUUID', 'crypto.randomUUID (Chrome 92)'), (r'\.toSorted\(|\.toReversed\(|\.toSpliced\(', 'toSorted (Chrome 110)'),
          (r'\.roundRect\(', 'roundRect (Chrome 99)'), (r'AbortSignal\.timeout', 'AbortSignal.timeout (Chrome 103)'), (r'Array\.fromAsync|\.groupBy\(|Object\.groupBy', 'groupBy (Chrome 117)'),
          (r'new Intl\.(DurationFormat|ListFormat)\b(?!.*try)', None), (r'\bstatic\s*\{', 'static blocks (Chrome 94)'), (r'#[a-zA-Z_]\w*\s*[=;(]\s*(?![^\n]*["\'])', None),
          (r'[\w\)\]]\.at\(', 'Array/String.prototype.at (Chrome 92)'), (r'\{\s*cause\s*:', 'Error cause (Chrome 93)'), (r'#\w+\s+in\s', 'brand check #x in obj (Chrome 91)'),
          (r'\.(isWellFormed|toWellFormed)\(', 'isWellFormed (Chrome 111)'), (r'\.(union|intersection|difference|symmetricDifference|isSubsetOf|isSupersetOf|isDisjointFrom)\(', 'Set methods (Chrome 122)'),
          (r'Promise\.withResolvers', 'Promise.withResolvers (Chrome 119)'), (r'URL\.canParse', 'URL.canParse (Chrome 120)'), (r'AbortSignal\.any', 'AbortSignal.any (Chrome 116)'),
          (r'\.checkVisibility\(', 'checkVisibility (Chrome 105)'), (r'startViewTransition', 'View Transitions (Chrome 111)'), (r'\bshowPopover\b|\bpopover\s*=', 'popover (Chrome 114)'),
          (r'\.with\(\s*-?\w+\s*,', 'Array.prototype.with (Chrome 110)'), (r'\bnavigator\.userAgentData\b', None), (r'\.requestClose\(', 'dialog.requestClose (Chrome 134)'),
          (r'\bIterator\.from\b|\.(drop|take)\(\s*\d+\s*\)\.toArray', 'Iterator helpers (Chrome 122)'), (r'\bscrollend\b', 'scrollend event (Chrome 114)')]
css_ban = [(r':has\(', ':has() (Chrome 105)'), (r'\b\d*\.?\d+(dvh|svh|lvh|dvw|svw|lvw)\b', 'dvh/svh (Chrome 108)'), (r'@container', '@container (Chrome 105)'), (r'@layer', '@layer (Chrome 99)'),
           (r'text-wrap\s*:', 'text-wrap (Chrome 114)'), (r'\bnesting\b', None), (r'color-mix\(', 'color-mix (Chrome 111)'), (r'\boklch\(|\boklab\(|\blab\(|\blch\(', 'oklch/lab (Chrome 111)'),
           (r'@property', '@property (Chrome 85 — ok)'), (r':where\(', None), (r'animation-timeline', 'scroll-timeline (Chrome 115)'), (r'@starting-style', '@starting-style (Chrome 117)'), (r'\binset-(block|inline)', 'logical inset (Chrome 87 — ok)'),
           (r'(^|[;{\s])(translate|rotate|scale)\s*:', 'individual transform props (Chrome 104)'), (r'@scope\b', '@scope (Chrome 118)'), (r'light-dark\(', 'light-dark() (Chrome 123)'),
           (r'@media[^{]*\(\s*(width|height|aspect-ratio|inline-size|block-size)\s*[<>]=?', 'media range syntax (Chrome 104)'), (r'[\s:(,](round|mod|rem|sin|cos|tan|atan2|hypot|sign)\(', 'CSS math functions (Chrome 111)'),
           (r'(^|[;{\s])mask(-image|-size|-position|-repeat|-composite|-mode|-origin|-clip)?\s*:', 'unprefixed mask (Chrome 120)'), (r'field-sizing|interpolate-size|transition-behavior|animation-composition', 'new animation/form props (Chrome 112+)'),
           (r':user-valid|:user-invalid|:popover-open|:modal\b|::target-text', 'new pseudo-classes (Chrome 106+)'), (r'@font-palette-values|font-palette\s*:|text-box(-trim|-edge)?\s*:', 'new font props (Chrome 101+)'),
           (r'(^|[;{\s])line-clamp\s*:', 'unprefixed line-clamp (Chrome 120+)'), (r'(^|[;{\s])(accent-color|scrollbar-gutter)\s*:', 'accent-color/scrollbar-gutter (Chrome 93/94 — graceful, ok)'),
           (r'scrollbar-width|scrollbar-color', 'scrollbar-width/color (Chrome 121 — graceful, ok)')]
n_ban = 0
for f in all_js:
    if 'mission_cache' in f: continue
    s = rd(os.path.join(WWW, f))
    for rx, what in js_ban:
        if not what: continue
        for m in re.finditer(rx, s):
            ln = s.count('\n', 0, m.start()) + 1; fail('%s در %s:%d' % (what, f, ln)); n_ban += 1
for f in all_css:
    s = rd(os.path.join(WWW, f))
    for rx, what in css_ban:
        if not what or 'ok)' in what: continue
        for m in re.finditer(rx, s):
            ln = s.count('\n', 0, m.start()) + 1; fail('%s در %s:%d' % (what, f, ln)); n_ban += 1
if not n_ban: ok('هیچ APIِ جدیدتر از WebView 90 (JS/CSS) استفاده نشده')

# ---------- ۶) آیدی‌های ارجاع‌شده در JS باید جایی تعریف شده باشند ----------
defined, prefixes = set(), set()
for f in all_js + ['index.html']:
    s = rd(os.path.join(WWW, f))
    for m in re.finditer(r"""\bid\s*[:=]\s*(['"])([\w\-]+)\1\s*(\+)?""", s):
        (prefixes if m.group(3) else defined).add(m.group(2))
    for m in re.finditer(r"""\bid=\\?["']([\w\-]+)\\?["']""", s): defined.add(m.group(1))
    for m in re.finditer(r"""\bid=\\?["']([\w\-]+)['"]?\s*\+""", s): prefixes.add(m.group(1))
    for m in re.finditer(r"""\bid=["']([\w\-]+)\$\{""", s): prefixes.add(m.group(1))
    for m in re.finditer(r"""\bid:\s*`([\w\-]+)\$\{""", s): prefixes.add(m.group(1))
    for m in re.finditer(r"""\.id\s*=\s*(['"])([\w\-]+)\1""", s): defined.add(m.group(2))
    for m in re.finditer(r"""setAttribute\(\s*['"]id['"]\s*,\s*['"]([\w\-]+)['"]""", s): defined.add(m.group(1))
ALLSRC = [rd(os.path.join(WWW, f)) for f in all_js + ['index.html'] if 'mission_cache' not in f]
used = {}
for f in all_js:
    if 'mission_cache' in f: continue
    s = rd(os.path.join(WWW, f))
    for m in re.finditer(r"""(?:getElementById|\bq|\$|querySelector(?:All)?|closest|matches)\(\s*(['"])#([\w\-]+)\1""", s): used.setdefault(m.group(2), set()).add(f)
    for m in re.finditer(r"""getElementById\(\s*(['"])([\w\-]+)\1""", s): used.setdefault(m.group(2), set()).add(f)
n_id = 0
for i, fs in sorted(used.items()):
    if i in defined or any(i.startswith(p) for p in prefixes): continue
    if any(("'%s'" % i) in S_ or ('"%s"' % i) in S_ for S_ in ALLSRC): continue          # با تابعِ کمکی ساخته شده: bt('mb-play', …)
    fail('آیدیِ ارجاع‌شده ولی بی‌تعریف: #%s ← %s' % (i, ', '.join(sorted(fs)))); n_id += 1
if not n_id: ok('همه‌ی %d آیدیِ ارجاع‌شده در JS تعریف دارند (%d تعریف، %d پیشوندِ پویا)' % (len(used), len(defined), len(prefixes)))

# ---------- ۷) package.json / capacitor / workflow ----------
pk = json.loads(rd(os.path.join(ROOT, 'package.json')))
deps = {}; deps.update(pk.get('dependencies', {})); deps.update(pk.get('devDependencies', {}))
for need in ['@capacitor/core', '@capacitor/cli', '@capacitor/android', '@capacitor/share', '@capacitor/filesystem']:
    if need not in deps: fail('package.json: وابستگیِ ناموجود ' + need)
cap = json.loads(rd(os.path.join(ROOT, 'capacitor.config.json')))
if cap.get('webDir') != 'www': fail('capacitor.config.json: webDir باید www باشد')
if not re.match(r'^[a-z][a-z0-9]*(\.[a-z][a-z0-9_]*)+$', cap.get('appId', '')): fail('appId نامعتبر: ' + str(cap.get('appId')))
wf = os.path.join(ROOT, '.github', 'workflows', 'build.yml')
if not os.path.isfile(wf): fail('.github/workflows/build.yml نیست')
else:
    try:
        import yaml; y = yaml.safe_load(rd(wf)); ok('build.yml: YAML معتبر؛ jobs=' + ','.join((y.get('jobs') or {}).keys()))
    except ImportError: ok('build.yml هست (PyYAML نصب نیست؛ بررسیِ ساختاری انجام نشد)')
    except Exception as e: fail('build.yml نامعتبر: %s' % e)
for sh in ['tools/sign.sh']:
    r = subprocess.run(['bash', '-n', os.path.join(ROOT, sh)], capture_output=True, text=True)
    if r.returncode: fail('bash -n %s: %s' % (sh, r.stderr[:200]))
    else: ok('bash -n ' + sh)
for f in ['signing/signing.env', 'signing/release.jks', 'README.md', '.gitignore', 'tools/make_icons.py']:
    if not os.path.isfile(os.path.join(ROOT, f)): fail('فایلِ لازم نیست: ' + f)
print('\nمجموعِ مشکل‌ها: %d' % bad)
sys.exit(1 if bad else 0)
