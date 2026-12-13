# subset-fonts.py — بيصغّر خطوط الموقع للرموز المستخدمة فعلًا (٨٨٤).
# الأصل بيفضل في assets/fonts، والنسخة الصغيرة في assets/fonts/subset.
# التشغيل: python3 scripts/subset-fonts.py
import glob
import os
import re
import subprocess

FONTS = [
    'Amiri-400-arabic', 'Amiri-700-arabic',
    'IBMPlexSansArabic-400-arabic', 'IBMPlexSansArabic-600-arabic',
]
SRC = 'assets/fonts'
OUT = os.path.join(SRC, 'subset')
os.makedirs(OUT, exist_ok=True)

# كل الحروف المستخدمة في الصفحات المبنية + محارف آمنة دايمًا موجودة.
chars = set('0123456789٠١٢٣٤٥٦٧٨٩ \n\t.,:;!?؟،؛«»"\'()[]{}<>-–—_/\\|@#%&*+=~^$…←→↑↓↔↗↘✓✗×·•')
for path in glob.glob('*.html') + glob.glob('place/*.html') + glob.glob('gov/*.html'):
    text = open(path, encoding='utf-8').read()
    text = re.sub(r'<script[\s\S]*?</script>', ' ', text)
    text = re.sub(r'<[^>]+>', ' ', text)
    chars.update(text)
text_file = '/tmp/subset-chars.txt'
open(text_file, 'w', encoding='utf-8').write(''.join(sorted(chars)))
print('محارف مستخدمة:', len(chars))

total_before = 0
total_after = 0
for name in FONTS:
    src = os.path.join(SRC, name + '.woff2')
    out = os.path.join(OUT, name + '.woff2')
    subprocess.run([
        'pyftsubset', src, '--output-file=' + out, '--flavor=woff2',
        '--text-file=' + text_file, '--layout-features=*', '--desubroutinize'
    ], check=True)
    total_before += os.path.getsize(src)
    total_after += os.path.getsize(out)
    print(name, os.path.getsize(src) // 1024, '→', os.path.getsize(out) // 1024, 'ك.ب')

print('الإجمالي', total_before // 1024, '→', total_after // 1024, 'ك.ب')
