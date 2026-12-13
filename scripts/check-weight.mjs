/* check-weight.mjs — وزن الصفحات: بيقيس حجم HTML وCSS وJS بعد gzip لكل
   صفحة رئيسية، عشان أي زيادة تبان قبل النشر (٨٨٢).
   التشغيل: node scripts/check-weight.mjs */
import fs from 'node:fs';
import zlib from 'node:zlib';

const PAGES = ['index.html', 'places.html', 'trips.html', 'brief.html', 'place/Q1004589.html'];

/* بنجمع كل ملف CSS وJS اللي الصفحة بتستدعيه، ونقيسه بعد gzip. */
function assetsOf(html) {
  const found = [];
  const pattern = /(?:href|src)="([^"]+\.(?:css|js))"/g;
  let match = pattern.exec(html);
  while (match) {
    found.push(match[1]);
    match = pattern.exec(html);
  }
  return found;
}

function gzipSize(path) {
  return zlib.gzipSync(fs.readFileSync(path), { level: 9 }).length;
}

let worst = 0;
PAGES.forEach(function (page) {
  const html = fs.readFileSync(page, 'utf8');
  const base = page.indexOf('/') === -1 ? '' : '../';
  const assets = assetsOf(html).map(function (asset) {
    return asset.indexOf('http') === 0 ? asset : base + asset;
  });
  /* صفحة المعالم بتحمّل بياناتها من JSON بعد أول رسم، فبنحسبها معاها. */
  const extra = page === 'places.html' && fs.existsSync('data/places.json') ? ['data/places.json'] : [];
  const total = gzipSize(page) + assets.concat(extra).reduce(function (sum, asset) {
    return fs.existsSync(asset) ? sum + gzipSize(asset) : sum;
  }, 0);
  worst = Math.max(worst, total);
  console.log(page + ' · ' + (total / 1024).toFixed(1) + ' ك.ب (gzip) · ' + (assets.length + extra.length) + ' ملف');
});
console.log('أتقل صفحة: ' + (worst / 1024).toFixed(1) + ' ك.ب — الهدف أقل من ٢٠٠ ك.ب');
