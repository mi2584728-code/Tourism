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

// فحص صفحات HTML: لينكات داخلية، عنوان ووصف، alt لكل صورة، ومفيش سكربت خارجي
const pages = ['index.html', 'places.html', 'privacy.html', 'credits.html', 'offline.html', '404.html'];
pages.forEach(function (file) {
  if (!fs.existsSync(file)) {
    return;
  }
  const html = fs.readFileSync(file, 'utf8');
  check('عنوان الصفحة', /<title>[^<]{5,}<\/title>/.test(html), file);
  check('وصف الصفحة', /<meta name="description"/.test(html), file);
  check('لغة عربية واتجاه RTL', html.indexOf('lang="ar"') !== -1 && html.indexOf('dir="rtl"') !== -1, file);

  const externalScripts = html.match(/<script[^>]+src="https?:\/\/[^"]+"/g) || [];
  check('مفيش سكربت خارجي', externalScripts.length === 0, file + ': ' + externalScripts.join(' '));

  const images = html.match(/<img[^>]*>/g) || [];
  images.forEach(function (tag) {
    check('صورة ليها alt', /alt="[^"]+"/.test(tag), file + ': ' + tag.slice(0, 60));
  });

  const links = html.match(/href="([^"#][^"]*)"/g) || [];
  links.forEach(function (link) {
    const target = link.slice(6, -1).split('?')[0].split('#')[0];
    if (!target || /^(https?:|mailto:|tel:|data:)/.test(target)) {
      return;
    }
    const path = target.replace(/^\.\//, '');
    check('رابط داخلي موجود', fs.existsSync(path) || fs.existsSync(path + 'index.html'), file + ' → ' + target);
  });
});

console.log('أماكن: ' + places.length + ' · فشل: ' + failed);
process.exit(failed ? 1 : 0);
