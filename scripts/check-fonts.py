# check-fonts.py — بيتأكد إن كل حرف مستخدم في الصفحات موجود في الخطوط
# المصغّرة، عشان أي نص جديد ما يطلعش مربعات فاضية.
# التشغيل: python3 scripts/check-fonts.py
import glob
import re
import sys
from fontTools.ttLib import TTFont

# العربي من النسخ المصغّرة، واللاتيني من ملفات *-latin الأصلية.
FONTS = [
    'assets/fonts/subset/Amiri-400-arabic.woff2',
    'assets/fonts/subset/Amiri-700-arabic.woff2',
    'assets/fonts/subset/IBMPlexSansArabic-400-arabic.woff2',
    'assets/fonts/subset/IBMPlexSansArabic-600-arabic.woff2',
] + sorted(glob.glob('assets/fonts/*-latin.woff2'))

covered = set()
for path in FONTS:
    font = TTFont(path)
    covered.update(font.getBestCmap().keys())

def is_arabic(code):
    return 0x0600 <= code <= 0x06FF or 0xFB50 <= code <= 0xFDFF or 0xFE70 <= code <= 0xFEFF

# العربي لازم يكون في الخط المصغّر (وإلا يبقى مربع فاضي). أي محرف تاني
# (أسماء مصورين يونانية أو عبرية أو سلافية) بيرجع لخط النظام وده مقبول.
missing = {}
other_scripts = 0
for path in glob.glob('*.html') + glob.glob('place/*.html') + glob.glob('gov/*.html'):
    text = open(path, encoding='utf-8').read()
    text = re.sub(r'<script[\s\S]*?</script>', ' ', text)
    text = re.sub(r'<[^>]+>', ' ', text)
    for char in set(text):
        if char.isspace() or ord(char) in covered:
            continue
        if is_arabic(ord(char)):
            missing.setdefault(char, path)
        else:
            other_scripts += 1

if missing:
    for char, path in list(missing.items())[:10]:
        print('✗ محرف مش موجود في الخطوط: %r (أول مرة في %s)' % (char, path))
    print('✗ %d محرف ناقص — شغّل python3 scripts/subset-fonts.py' % len(missing))
    sys.exit(1)

print('✓ كل الحروف العربية المستخدمة موجودة في الخطوط المصغّرة (%d محرف في الخطوط · %d محرف أجنبي بيرجع لخط النظام)' % (len(covered), other_scripts))

# الحارس التاني: أي خط في <link rel="preload"> لازم يكون نفس الملف اللي
# الـCSS بيطلبه فعلًا — وإلا الصفحة بتنزّل نسختين (حصل فعلًا مع النسخ المصغّرة).
import re as _re

css_urls = set()
for css_path in ['style.css', 'css/fonts.css']:
    css_text = open(css_path, encoding='utf-8').read()
    for match in _re.finditer(r"url\('([^']+\.woff2)'\)", css_text):
        css_urls.add(match.group(1).replace('../', ''))

mismatch = []
for path in glob.glob('*.html') + glob.glob('place/*.html') + glob.glob('gov/*.html'):
    text = open(path, encoding='utf-8').read()
    for match in _re.finditer(r'<link[^>]+rel="preload"[^>]+>', text):
        tag = match.group(0)
        if 'woff2' not in tag:
            continue
        href = _re.search(r'href="([^"]+)"', tag)
        if not href:
            continue
        target = href.group(1).replace('../', '')
        if target not in css_urls:
            mismatch.append((path, target))

if mismatch:
    for path, target in mismatch[:5]:
        print('✗ preload لخط مش اللي الـCSS بيطلبه: %s في %s' % (target, path))
    print('✗ %d preload مش مطابق' % len(mismatch))
    sys.exit(1)

print('✓ كل preload للخطوط مطابق للي الـCSS بيطلبه')
