"""ورقِ تماس: چند اسکرین‌شات را کنار هم می‌چسباند تا یک‌جا بررسی شوند. استفاده: sheet.py out.png a.png b.png c.png ..."""
import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert('RGB') for f in files]
h = 1000
ims = [im.resize((int(im.width * h / im.height), h), Image.LANCZOS) for im in ims]
W = sum(i.width for i in ims) + 10 * (len(ims) - 1)
sheet = Image.new('RGB', (W, h), (30, 30, 30)); x = 0
for im in ims:
    sheet.paste(im, (x, 0)); x += im.width + 10
sheet.save(out)
print(out, sheet.size)
