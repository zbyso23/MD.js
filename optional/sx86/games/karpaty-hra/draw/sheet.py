# A contact sheet of assets/sprites for looking at: python3 draw/sheet.py out.png prefix [...]   GPL-3.0-only.
import sys, glob, os
from PIL import Image, ImageDraw
here = os.path.dirname(__file__) + '/../assets/sprites/'
files = [f for p in sys.argv[2:] for f in sorted(glob.glob(here + p + '*.png'))]
ims = [Image.open(f).convert('RGBA') for f in files]
w, h = max(i.width for i in ims), max(i.height for i in ims)
cols = min(len(ims), 4)
k = 2 if w <= 200 else 1
S = Image.new('RGB', (cols * w * k, ((len(ims) + cols - 1) // cols) * (h * k + 16)), (58, 62, 76))
d = ImageDraw.Draw(S)
for n, (f, i) in enumerate(zip(files, ims)):
    x, y = n % cols * w * k, n // cols * (h * k + 16)
    i = i.resize((i.width * k, i.height * k), 0)
    S.paste(i, (x, y + 16), i)
    d.text((x + 4, y + 3), os.path.basename(f)[:-4], fill=(240, 220, 150))
    d.rectangle([x, y, x + w * k - 1, y + h * k + 15], outline=(30, 30, 40))
S.save(sys.argv[1])
