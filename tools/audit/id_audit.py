#!/usr/bin/env python3
"""ممیزی آیدی: هر «#id» که JS با آن کار می‌کند باید در HTML یا هنگام ساختِ پویا (h({id:…})) تعریف شده باشد."""
import re, glob, os, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www')
defined, prefixes, used = set(), set(), {}
files = sorted(glob.glob(os.path.join(root, 'js', '**', '*.js'), recursive=True)) + [os.path.join(root, 'index.html')]
for f in files:
    if 'mission_cache' in f: continue
    src = open(f, encoding='utf-8').read(); rel = os.path.relpath(f, root)
    for m in re.finditer(r"""\bid\s*[:=]\s*(['"])([\w-]+)\1\s*(\+)?""", src):
        (prefixes if m.group(3) else defined).add(m.group(2))
    for m in re.finditer(r"""id=["']([\w-]+)["']""", src): defined.add(m.group(1))
    # الگوی  id: 'abc-' + x   یا  id: `abc-${x}`
    for m in re.finditer(r"""\bid\s*:\s*`([\w-]*)\$\{""", src): prefixes.add(m.group(1))
    for m in re.finditer(r"""\.id\s*=\s*(['"])([\w-]+)\1""", src): defined.add(m.group(2))
    for m in re.finditer(r"""\b(?:bt|tool|btn|mk|act)\(\s*(['\"])([\w-]+)\1""", src): defined.add(m.group(2))   # توابعِ کمکی که آیدی را آرگومانِ اول می‌گیرند
    for m in re.finditer(r"""(?:querySelector(?:All)?|\bq|\$|closest|matches)\(\s*(['"`])([^'"`]*)\1""", src):
        for t in re.findall(r'#([A-Za-z][\w-]*)', m.group(2)): used.setdefault(t, set()).add(rel)
    for m in re.finditer(r"""getElementById\(\s*(['"])([\w-]+)\1""", src): used.setdefault(m.group(2), set()).add(rel)
    for m in re.finditer(r"""\b(?:q|\$)\(\s*(['"])#([\w-]+)\1\s*\+""", src): pass
missing = {}
for k, fs in used.items():
    if k in defined: continue
    if any(k.startswith(p) for p in prefixes if p): continue
    missing[k] = fs
for k, fs in sorted(missing.items()): print('✘ #%s ← %s' % (k, ', '.join(sorted(fs))))
print('آیدی تعریف‌شده:', len(defined), '| پیشوندِ پویا:', len(prefixes), '| استفاده‌شده:', len(used), '| ناموجود:', len(missing))
sys.exit(1 if missing else 0)
