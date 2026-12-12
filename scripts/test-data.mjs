/* test-data.mjs — اختبارات بيانات الموقع (بتشتغل من غير متصفح).
   التشغيل: node scripts/test-data.mjs
   بترجع كود خروج 1 لو فيه أي فشل. */
import fs from 'node:fs';

const source = fs.readFileSync('js/places.js', 'utf8');
const places = JSON.parse(source.slice(source.indexOf('['), source.lastIndexOf(']') + 1));
const sitemap = fs.readFileSync('sitemap.xml', 'utf8');

let failed = 0;

function check(name, condition, detail) {
  if (!condition) {
    failed++;
    console.log('✗ ' + name + (detail ? ' — ' + detail : ''));
  }
}

const ids = new Set();
places.forEach(function (place) {
  check('id موجود', !!place.id, place.ar);
  check('مفيش تكرار في الـid', !ids.has(place.id), place.id);
  ids.add(place.id);
  check('اسم عربي', !!place.ar, place.id);
  check('إحداثيات', typeof place.lat === 'number' && typeof place.lng === 'number', place.id);
  check('صفحة موجودة', fs.existsSync(place.page), place.page);
  check('الصفحة في sitemap', sitemap.indexOf(place.page) !== -1, place.page);
  if (place.photo) {
    check('الصورة موجودة', fs.existsSync(place.photo), place.photo);
    check('ترخيص مذكور', !!place.license, place.id);
    const card = place.photo.replace('/places/', '/places/card/').replace(/\.jpg$/, '.webp');
    check('نسخة الكارت موجودة', fs.existsSync(card), card);
  }
});

const shell = ['index.html', 'places.html', 'privacy.html', 'credits.html', 'offline.html', '404.html', 'style.css', 'manifest.webmanifest', 'sw.js'];
shell.forEach(function (file) {
  check('ملف أساسي موجود', fs.existsSync(file), file);
});

// فحص لينكات التراخيص في ملف بيانات الصور
const metaPath = 'data/raw/photo-meta.json';
if (fs.existsSync(metaPath)) {
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  let badLinks = 0;
  Object.keys(meta).forEach(function (id) {
    const url = meta[id].licenseUrl || '';
    // أي لينك ترخيص لازم يكون https ومن دومين معروف، ومفيش لينكات مكسورة بالـhttp
    const ok = !url || /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//.test(url);
    if (!ok) {
      badLinks++;
      check('لينك ترخيص سليم', false, id + ' → ' + url);
    }
  });
  console.log('تراخيص: ' + Object.keys(meta).length + ' · لينكات غريبة: ' + badLinks);
}

console.log('أماكن: ' + places.length + ' · فشل: ' + failed);
process.exit(failed ? 1 : 0);
