#!/usr/bin/env python3
"""ممیزی CSS: کلاس‌هایی که در JS/HTML استفاده شده‌اند ولی در هیچ فایل CSS تعریف نشده‌اند."""
import re, sys, glob, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www')
css = ''
for f in glob.glob(os.path.join(root, 'css', '*.css')):
    css += open(f, encoding='utf-8').read() + '\n'
defined = set(re.findall(r'\.(-?[A-Za-z_][\w-]*)', re.sub(r'/\*.*?\*/', '', css, flags=re.S)))
used = {}
pat_class = re.compile(r"""class\s*:\s*(['"`])((?:(?!\1).)*)\1""")
pat_cl = re.compile(r"""classList\.(?:add|remove|toggle|contains)\(\s*(['"])([^'"]+)\1""")
pat_cn = re.compile(r"""className\s*=\s*(['"])([^'"]*)\1""")
pat_html = re.compile(r'class="([^"]*)"')
for f in sorted(glob.glob(os.path.join(root, 'js', '**', '*.js'), recursive=True)) + [os.path.join(root, 'index.html')]:
    if 'mission_cache' in f: continue
    src = open(f, encoding='utf-8').read()
    for rx in (pat_class, pat_cl, pat_cn):
        for m in rx.finditer(src):
            for tok in m.group(2).split():
                if re.fullmatch(r'-?[A-Za-z_][\w-]*', tok): used.setdefault(tok, set()).add(os.path.relpath(f, root))
    if f.endswith('.html'):
        for m in pat_html.finditer(src):
            for tok in m.group(1).split(): used.setdefault(tok, set()).add('index.html')
missing = {k: v for k, v in used.items() if k not in defined}
if '--json' in sys.argv:
    import json; print(json.dumps({k: sorted(v) for k, v in missing.items()}, ensure_ascii=False, indent=1))
else:
    byfile = {}
    for k, v in sorted(missing.items()):
        for f in v: byfile.setdefault(f, []).append(k)
    for f, ks in sorted(byfile.items()): print(f + ': ' + ' '.join(ks))
    print('\nمجموع کلاسِ تعریف‌نشده:', len(missing))
sys.exit(1 if missing else 0)
