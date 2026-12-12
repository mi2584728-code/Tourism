# بنصغّر صور المعالم ونضغطها عشان الصفحة تفضل خفيفة.
# بيشتغل على assets/places/*.jpg وبيتخطى أي صورة متعالجة قبل كده.
import os
from PIL import Image

FOLDER = 'assets/places'
MAX_WIDTH = 520
QUALITY = 68

total_before = 0
total_after = 0
count = 0
for name in sorted(os.listdir(FOLDER)):
    if not name.lower().endswith('.jpg'):
        continue
    path = os.path.join(FOLDER, name)
    before = os.path.getsize(path)
    try:
        image = Image.open(path).convert('RGB')
    except Exception as error:
        print('skip', name, error)
        continue
    if image.width > MAX_WIDTH:
        height = round(image.height * MAX_WIDTH / image.width)
        image = image.resize((MAX_WIDTH, height), Image.LANCZOS)
    image.save(path, 'JPEG', quality=QUALITY, optimize=True, progressive=True)
    after = os.path.getsize(path)
    total_before += before
    total_after += after
    count += 1

print('processed', count, 'photos')
print('before', round(total_before / 1048576, 1), 'MB -> after', round(total_after / 1048576, 1), 'MB')
