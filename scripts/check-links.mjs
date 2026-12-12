/* فحص اللينكات: كل لينك داخلي لازم يلاقي ملفه، وكل لينك خارجي لازم يرد.
   التشغيل: node scripts/check-links.mjs */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const pages = fs.readdirSync(root).filter(function (name) {
  return name.endsWith('.html');
});

const internal = new Set();
const external = new Set();

pages.forEach(function (name) {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  // preconnect/dns-prefetch بتشاور على دومين مش صفحة، فمش بنفحصها
  const body = html.replace(/<link[^>]*(?:preconnect|dns-prefetch)[^>]*>/g, '');
  const links = body.match(/(?:href|src)="([^"]+)"/g) || [];
  links.forEach(function (attr) {
    const url = attr.slice(attr.indexOf('"') + 1, -1);
    if (!url || url.startsWith('#') || url.startsWith('data:') || url.startsWith('mailto:')) {
      return;
    }
    if (/^https?:/.test(url)) {
      external.add(url);
      return;
    }
    internal.add(path.join(root, url.split('#')[0].split('?')[0]));
  });
});

let missing = 0;
internal.forEach(function (file) {
  if (!fs.existsSync(file)) {
    console.log('ناقص: ' + path.relative(root, file));
    missing += 1;
  }
});
console.log('لينكات داخلية: ' + internal.size + ' · ناقصة: ' + missing);

const list = Array.from(external);
let dead = 0;
for (let i = 0; i < list.length; i += 8) {
  const batch = list.slice(i, i + 8);
  const results = await Promise.all(batch.map(async function (url) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': 'TourismProject/1.0 (link check)' }
      });
      return { url: url, status: res.status };
    } catch (error) {
      return { url: url, status: 0 };
    }
  }));
  results.forEach(function (row) {
    if (row.status >= 400 || row.status === 0) {
      console.log('ميت: ' + row.status + ' ' + row.url);
      dead += 1;
    }
  });
}
console.log('لينكات خارجية: ' + list.length + ' · ميتة: ' + dead);
