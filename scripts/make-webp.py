# make-webp.py — بيحوّل صور المعالم لـwebp (٨٦٨): نفس المقاس، جودة ٧٥،
# وبيتخطى أي صورة اتعملت قبل كده. التشغيل: python3 scripts/make-webp.py
import os
import glob
from PIL import Image

SRC = 'assets/places'
OUT = os.path.join(SRC, 'webp')
os.makedirs(OUT, exist_ok=True)

made = 0
skipped = 0
saved = 0
for path in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
    name = os.path.splitext(os.path.basename(path))[0] + '.webp'
    target = os.path.join(OUT, name)
    if os.path.exists(target) and os.path.getmtime(target) >= os.path.getmtime(path):
        skipped += 1
        continue
    with Image.open(path) as image:
        image = image.convert('RGB')
        image.save(target, 'WEBP', quality=75, method=4)
    saved += os.path.getsize(path) - os.path.getsize(target)
    made += 1

print('اتعملت:', made, '· اتخطت:', skipped, '· توفير:', round(saved / 1e6, 1), 'ميجا')
