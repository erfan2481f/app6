#!/usr/bin/env python3
# اوربیگامی — آیکن اختصاصی (فقط کتابخانه‌ی استاندارد پایتون).
# خورشیدِ کاغذیِ پرتودار + مدارِ بخیه‌ای + سیاره‌ی سفالی + هواپیمای کاغذی.
import math, struct, zlib, os, sys

STORE_MODE = len(sys.argv) > 1 and sys.argv[1] == '--store'      # python3 tools/make_icons.py --store STORE/icon-512.png
RES = sys.argv[1] if len(sys.argv) > 1 and not STORE_MODE else 'android/app/src/main/res'

def hexc(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))

NIGHT = hexc('1F2A4D'); NIGHT2 = hexc('2B3A6B')
CREAM = hexc('F4E9D4'); CREAM_D = hexc('D9C7A4'); CREAM_DD = hexc('B9A483')
GOLD = hexc('F2B33D'); GOLD_L = hexc('F8CF6E'); GOLD_D = hexc('E08F2A')
TERRA = hexc('D9694A'); TERRA_L = hexc('EA8D6E')
INK = hexc('0F1530')

SH = (0.022, 0.032)            # offset سایه
RAYS = 12

def tri_inside(px, py, a, b, c):
    d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1])
    d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1])
    d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])
    neg = (d1 < 0) or (d2 < 0) or (d3 < 0)
    pos = (d1 > 0) or (d2 > 0) or (d3 > 0)
    return not (neg and pos)

# --- هواپیمای کاغذی: مختصات محلی (نوک به +x) ---
PLANE_L = [(0.19, 0.0), (-0.11, -0.12), (-0.03, 0.006)]
PLANE_R = [(0.19, 0.0), (-0.03, 0.006), (-0.11, 0.12)]
PLANE_K = [(-0.03, 0.006), (-0.11, 0.0), (-0.10, 0.055)]
PA = math.radians(-42.0)                  # زاویه‌ی هواپیما روی مدار
PC = (0.50 * math.cos(PA), 0.50 * math.sin(PA))
PH = PA + math.radians(98.0)              # جهت نوک
PCOS, PSIN = math.cos(PH), math.sin(PH)

def plane_local(px, py, off=(0.0, 0.0)):
    x = px - PC[0] - off[0]; y = py - PC[1] - off[1]
    return (x * PCOS + y * PSIN, -x * PSIN + y * PCOS)

# --- سیاره‌ی سفالی ---
GA = math.radians(205.0)
GC = (0.50 * math.cos(GA), 0.50 * math.sin(GA))
STARS = [(-0.52, -0.40, .016), (0.30, -0.56, .012), (-0.10, -0.60, .010), (0.58, 0.18, .013),
         (-0.58, 0.20, .011), (0.12, 0.60, .012), (-0.34, 0.56, .009), (0.50, 0.52, .010),
         (-0.62, -0.02, .008), (0.62, -0.30, .009)]

def mix(c, d, a):
    return (c[0] + (d[0] - c[0]) * a, c[1] + (d[1] - c[1]) * a, c[2] + (d[2] - c[2]) * a)

def shade(x, y, bg):
    """رنگ یک نقطه در فضای هنر. خروجی (r,g,b,a) غیرپیش‌ضرب."""
    r = math.hypot(x, y)
    if bg:
        col = mix(NIGHT2, NIGHT, min(1.0, r / 1.15)); a = 1.0
    else:
        col = (0, 0, 0); a = 0.0

    def over(c, al):
        nonlocal col, a
        if bg:
            col = mix(col, c, al); return
        na = al + a * (1 - al)
        if na <= 0: return
        col = tuple((c[i] * al + col[i] * a * (1 - al)) / na for i in range(3)); a = na

    # ستاره‌های سوراخ‌شده
    for sx, sy, sr in STARS:
        if (x - sx) ** 2 + (y - sy) ** 2 < sr * sr: over(CREAM, 0.85)
    # سایه‌ها
    if r > 0.0:
        sx_, sy_ = x - SH[0], y - SH[1]
        rr = math.hypot(sx_, sy_)
        if rr < 0.40:
            ang = math.atan2(sy_, sx_)
            k = (ang / (2 * math.pi / RAYS)) % 1.0
            sec = int(round(ang / (2 * math.pi / RAYS)))
            phi = ang - sec * (2 * math.pi / RAYS)
            u, v = rr * math.cos(phi), rr * math.sin(phi)
            tip = 0.40 if sec % 2 == 0 else 0.35
            if rr < 0.27 or (0.2 <= u <= tip and abs(v) <= 0.075 * (tip - u) / (tip - 0.2)):
                over(INK, 0.38)
        if (x - GC[0] - SH[0]) ** 2 + (y - GC[1] - SH[1]) ** 2 < 0.075 ** 2: over(INK, 0.38)
        lx, ly = plane_local(x, y, SH)
        if tri_inside(lx, ly, *PLANE_L) or tri_inside(lx, ly, *PLANE_R) or tri_inside(lx, ly, *PLANE_K): over(INK, 0.40)
    # مدار بخیه‌ای
    if 0.488 <= r <= 0.512:
        ang = math.atan2(y, x)
        if int((ang + math.pi) / (2 * math.pi) * 30) % 2 == 0: over(CREAM, 0.92)
    # پرتوها
    if 0.2 <= r < 0.41:
        ang = math.atan2(y, x)
        sec = int(round(ang / (2 * math.pi / RAYS)))
        phi = ang - sec * (2 * math.pi / RAYS)
        u, v = r * math.cos(phi), r * math.sin(phi)
        tip = 0.40 if sec % 2 == 0 else 0.35
        if 0.2 <= u <= tip and abs(v) <= 0.075 * (tip - u) / (tip - 0.2):
            over(GOLD_D if sec % 2 == 0 else GOLD, 1.0)
    # دیسک خورشید
    if r < 0.27:
        over(GOLD, 1.0)
        if r < 0.20: over(GOLD_L, 1.0)
        if r < 0.115: over(GOLD, 1.0)
        if (x + 0.075) ** 2 + (y + 0.08) ** 2 < 0.05 ** 2: over(CREAM, 0.55)
    # سیاره
    gd = math.hypot(x - GC[0], y - GC[1])
    if gd < 0.075:
        over(TERRA, 1.0)
        if gd < 0.05: over(TERRA_L, 1.0)
    # هواپیما
    lx, ly = plane_local(x, y)
    if tri_inside(lx, ly, *PLANE_K): over(CREAM_DD, 1.0)
    if tri_inside(lx, ly, *PLANE_R): over(CREAM_D, 1.0)
    if tri_inside(lx, ly, *PLANE_L): over(CREAM, 1.0)
    return (col[0], col[1], col[2], a)

def render_master(N, bg, scale):
    """تصویر N×N با ابرنمونه‌برداری 2×2؛ خروجی لیست پیش‌ضرب‌شده‌ی (r,g,b,a) بین 0..1."""
    out = []
    S = 2
    for py in range(N):
        row = []
        for px in range(N):
            rs = gs = bs = as_ = 0.0
            for sy in range(S):
                for sx in range(S):
                    x = (((px + (sx + 0.5) / S) / N) * 2 - 1) / scale
                    y = (((py + (sy + 0.5) / S) / N) * 2 - 1) / scale
                    c = shade(x, y, bg)
                    al = c[3]
                    rs += c[0] * al; gs += c[1] * al; bs += c[2] * al; as_ += al
            n = S * S
            row.append((rs / n / 255.0, gs / n / 255.0, bs / n / 255.0, as_ / n))
        out.append(row)
    return out

def resample(master, N, M):
    if M == N: return master
    s = max(1, int(math.ceil(N / M)))
    out = []
    for j in range(M):
        row = []
        for i in range(M):
            r = g = b = a = 0.0
            for q in range(s):
                yy = min(N - 1, int((j + (q + 0.5) / s) * N / M))
                for p in range(s):
                    xx = min(N - 1, int((i + (p + 0.5) / s) * N / M))
                    c = master[yy][xx]
                    r += c[0]; g += c[1]; b += c[2]; a += c[3]
            n = s * s
            row.append((r / n, g / n, b / n, a / n))
        out.append(row)
    return out

def mask_value(i, j, M, shape):
    if shape == 'none': return 1.0
    cx = cy = (M - 1) / 2.0
    x = (i - cx) / (M / 2.0); y = (j - cy) / (M / 2.0)
    if shape == 'circle':
        d = (math.hypot(x, y) - 1.0) * (M / 2.0)
    else:  # rounded square
        rad = 0.22
        qx = abs(x) - (1 - rad); qy = abs(y) - (1 - rad)
        d = (math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - rad) * (M / 2.0)
    return max(0.0, min(1.0, 0.5 - d))

def png(path, img, shape='none'):
    M = len(img)
    raw = bytearray()
    for j in range(M):
        raw.append(0)
        for i in range(M):
            r, g, b, a = img[j][i]
            a *= mask_value(i, j, M, shape)
            if a <= 0:
                raw += bytes((0, 0, 0, 0)); continue
            raw += bytes((min(255, int(r / a * 255 + .5)) if a < 1 else min(255, int(r * 255 + .5)),
                          min(255, int(g / a * 255 + .5)) if a < 1 else min(255, int(g * 255 + .5)),
                          min(255, int(b / a * 255 + .5)) if a < 1 else min(255, int(b * 255 + .5)),
                          min(255, int(a * 255 + .5))))
    def ch(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', M, M, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(bytes(raw), 9)) + ch(b'IEND', b'')
    with open(path, 'wb') as f: f.write(data)

def main():
    fg_master = render_master(432, False, 1.0)       # لایه‌ی جلویی تطبیقی (ناحیه‌ی امن مرکزی)
    lg_master = render_master(192, True, 1.30)       # آیکن قدیمی با پس‌زمینه
    sizes = {'mdpi': (48, 108), 'hdpi': (72, 162), 'xhdpi': (96, 216), 'xxhdpi': (144, 324), 'xxxhdpi': (192, 432)}
    for dn, (a, f) in sizes.items():
        d = '%s/mipmap-%s' % (RES, dn)
        os.makedirs(d, exist_ok=True)
        lg = resample(lg_master, 192, a)
        png('%s/ic_launcher.png' % d, lg, 'square')
        png('%s/ic_launcher_round.png' % d, lg, 'circle')
        png('%s/ic_launcher_foreground.png' % d, resample(fg_master, 432, f), 'none')
    os.makedirs('%s/values' % RES, exist_ok=True)
    with open('%s/values/ic_launcher_background.xml' % RES, 'w') as fh:
        fh.write('<?xml version="1.0" encoding="utf-8"?><resources><color name="ic_launcher_background">#1F2A4D</color></resources>')
    os.makedirs('%s/mipmap-anydpi-v26' % RES, exist_ok=True)
    xml = ('<?xml version="1.0" encoding="utf-8"?><adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">'
           '<background android:drawable="@color/ic_launcher_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>')
    for n in ('ic_launcher', 'ic_launcher_round'):
        with open('%s/mipmap-anydpi-v26/%s.xml' % (RES, n), 'w') as fh: fh.write(xml)
    print('icons ok')

if __name__ == '__main__':
    if STORE_MODE:
        out = sys.argv[2] if len(sys.argv) > 2 else 'STORE/icon-512.png'
        os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
        png(out, render_master(512, True, 1.30), 'none'); print('store icon ok', out)
    else:
        main()
