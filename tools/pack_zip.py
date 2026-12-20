#!/usr/bin/env python3
"""ساخت ZIPِ تحویلی — فایل‌ها «مستقیم در ریشه‌ی ZIP» (نه داخلِ یک پوشه‌ی دیگر) تا با کشیدن‌ورها در مخزنِ خصوصیِ گیت‌هاب آماده باشد.

استفاده:  python3 tools/pack_zip.py [مسیرِ خروجی]      (پیش‌فرض: /mnt/user-data/outputs/orbigami-project.zip)
فقط stdlib. پوشه‌های کَش/ساخت (node_modules, android, out, __pycache__ …) و فایل‌های موقت وارد نمی‌شوند.
پس از ساخت: سلامتِ ZIP، وجودِ فایل‌های الزامی و نبودنِ پوشه‌ی والد را بررسی و فهرستِ خلاصه چاپ می‌کند."""
import os, sys, zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/mnt/user-data/outputs/orbigami-project.zip'
SKIP_DIRS = {'__pycache__', 'node_modules', '.git', 'android', 'out', '.pytest_cache', '.idea', '.vscode'}
SKIP_EXT = {'.pyc', '.pyo', '.log', '.tmp', '.swp'}
SKIP_NAMES = {'.DS_Store', 'Thumbs.db'}
REQUIRED = ['www/index.html', 'package.json', 'capacitor.config.json', '.gitignore', '.github/workflows/build.yml',
            'tools/make_icons.py', 'tools/sign.sh', 'signing/signing.env', 'signing/release.jks', 'README.md',
            'docs/DESIGN.md', 'docs/PROGRESS.md', 'docs/ECONOMY.md', 'docs/QA.md',
            'STORE/listing-fa.md', 'STORE/privacy-fa.md', 'STORE/icon-512.png']


def collect():
    out = []
    for dp, dns, fns in os.walk(ROOT):
        dns[:] = sorted(d for d in dns if d not in SKIP_DIRS)
        for fn in sorted(fns):
            if fn in SKIP_NAMES or os.path.splitext(fn)[1].lower() in SKIP_EXT: continue
            full = os.path.join(dp, fn)
            out.append((os.path.relpath(full, ROOT).replace(os.sep, '/'), full))
    out.sort()
    return out


def main():
    files = collect()
    names = {n for n, _ in files}
    missing = [r for r in REQUIRED if r not in names]
    if missing:
        print('✘ فایل‌های الزامیِ گم‌شده:', missing); sys.exit(2)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    if os.path.exists(OUT): os.remove(OUT)
    with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name, full in files:
            zi = zipfile.ZipInfo.from_file(full, name)
            zi.compress_type = zipfile.ZIP_DEFLATED
            mode = 0o755 if name.endswith('.sh') else 0o644
            zi.external_attr = (0o100000 | mode) << 16
            with open(full, 'rb') as f:
                z.writestr(zi, f.read(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(OUT) as z:
        bad = z.testzip()
        if bad: print('✘ فایلِ خراب در ZIP:', bad); sys.exit(3)
        zn = z.namelist()
        tops = sorted({n.split('/')[0] for n in zn})
        assert '.github/workflows/build.yml' in zn, 'build.yml در ریشه نیست'
        assert not any(n.startswith('orbigami') for n in zn), 'پوشه‌ی والد در ZIP است'
        raw = sum(i.file_size for i in z.infolist())
    print('✔ %s  |  %d فایل  |  %.1f MB (فشرده) از %.1f MB' % (OUT, len(zn), os.path.getsize(OUT) / 1048576, raw / 1048576))
    print('سطحِ اول:', ', '.join(tops))


if __name__ == '__main__':
    main()
