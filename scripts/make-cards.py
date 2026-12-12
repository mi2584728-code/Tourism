#!/usr/bin/env python3
"""بيولّد نسخة WebP صغيرة (٣٢٠ بكسل) لكل صورة معلم، بتتستخدم في كروت صفحة المعالم.
التشغيل: python3 scripts/make-cards.py
"""
from PIL import Image
import os
import glob

SOURCE = 'assets/places'
TARGET = 'assets/places/card'
WIDTH = 320
QUALITY = 58


def main():
    os.makedirs(TARGET, exist_ok=True)
    total = 0
    for path in sorted(glob.glob(os.path.join(SOURCE, '*.jpg'))):
        out = os.path.join(TARGET, os.path.basename(path)[:-4] + '.webp')
        if not os.path.exists(out):
            image = Image.open(path).convert('RGB')
            width, height = image.size
            height = max(1, int(height * WIDTH / width))
            image.resize((WIDTH, height), Image.LANCZOS).save(out, 'WEBP', quality=QUALITY, method=4)
        total += os.path.getsize(out)
    print('cards:', len(glob.glob(os.path.join(TARGET, '*.webp'))), 'MB:', round(total / 1e6, 1))


if __name__ == '__main__':
    main()
