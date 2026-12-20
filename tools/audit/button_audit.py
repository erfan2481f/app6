#!/usr/bin/env python3
"""ممیزی دکمه: هر h('button', {...}) باید رویداد (on:) داشته باشد، یا در فهرستِ «گیرنده‌ی جداگانه» باشد؛ دکمه‌های index.html باید آیدی و گیرنده داشته باشند."""
import re, glob, os, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www')
# دکمه‌هایی که گیرنده‌شان با addEventListener/ORB.input.hold/کلیکِ والد جداگانه بسته می‌شود (به‌صورت دستی تأیید شده)
SEPARATE = {"id: 'in-next'", "'aria-label': 'play'", "class: 'btn btn-sm btn-terra' }", "class: cls, id, 'aria-label': label", "id: 'sb-rew'", "role: 'switch'"}
bad = 0; total = 0
def match_brace(s, i):
    d = 0; q = None; esc = False
    while i < len(s):
        c = s[i]
        if q:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == q: q = None
        else:
            if c in '\'"`': q = c
            elif c == '{': d += 1
            elif c == '}':
                d -= 1
                if d == 0: return i
        i += 1
    return -1
for f in sorted(glob.glob(os.path.join(root, 'js', '**', '*.js'), recursive=True)):
    if 'mission_cache' in f: continue
    src = open(f, encoding='utf-8').read(); rel = os.path.relpath(f, root)
    for m in re.finditer(r"""h\(\s*['"]button['"]\s*,\s*\{""", src):
        total += 1
        j = match_brace(src, m.end() - 1)
        body = src[m.end() - 1:j + 1]
        if re.search(r"\bon\s*:|onclick|\.\.\.", body): continue
        if any(k in body for k in SEPARATE): continue
        print('✘ دکمه‌ی بدون رویداد: %s:%d  %s' % (rel, src.count('\n', 0, m.start()) + 1, body[:90].replace('\n', ' '))); bad += 1
html = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
alljs = '\n'.join(open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(root, 'js', '**', '*.js'), recursive=True) if 'mission_cache' not in f)
for m in re.finditer(r'<button[^>]*>', html):
    total += 1
    idm = re.search(r'id="([\w-]+)"', m.group(0))
    if not idm: print('✘ دکمه‌ی HTML بدون id:', m.group(0)); bad += 1; continue
    if idm.group(1) not in alljs: print('✘ دکمه‌ی HTML بدون گیرنده:', idm.group(1)); bad += 1
print('کل دکمه‌های بررسی‌شده:', total, '| مشکل:', bad)
sys.exit(1 if bad else 0)
