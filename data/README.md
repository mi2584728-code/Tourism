# بيانات المعالم

- `raw/wikidata-places.json` و`raw/root-*.json`: نتيجة استعلامات Wikidata زي ما هي.
- `raw/places-merged.json`: المعالم بعد الدمج (٩١٥ معلم، منهم ٧٣٠ ليهم صورة).
- `raw/photo-meta.json`: رخصة كل صورة واسم المصور ورابط النسخة المصغرة من Wikimedia Commons.

## إزاي تتحدث
```
node scripts/fetch-places.mjs      # يجيب/يحدّث قايمة المعالم (بيكمل من حيث وقف)
node scripts/fetch-photos.mjs      # رخصة + تحميل الصور (بيكمل من حيث وقف)
python3 scripts/optimize-photos.py # تصغير الصور لـ٥٢٠ بكسل
node scripts/build-places.mjs      # يطلع js/places.js وصفحات المعالم
```
كل السكربتات بتحترم حدود Wikimedia (فاصل صغير بين الطلبات، وإعادة محاولة عند 429).
