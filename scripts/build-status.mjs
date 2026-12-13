/* build-status.mjs — لوحة حالة المحتوى (٦٩٨):
   بتقرا data/places-build.json وتحسب نسبة الاكتمال (صورة، وصف، إحداثيات، اسم إنجليزي)
   وبتكتب الأرقام في status.html بين علامتين، فالأرقام بتتحدّث مع البيانات.
   التشغيل: node scripts/build-status.mjs */
import fs from 'node:fs';

const places = JSON.parse(fs.readFileSync('data/places-build.json', 'utf8'));
const total = places.length;
const AR = function (n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
const pct = function (n) { return AR(Math.round((n / total) * 100)); };

const rows = [
  ['صورة حقيقية', places.filter(function (p) { return p.photo; }).length],
  ['وصف عربي', places.filter(function (p) { return p.full; }).length],
  ['إحداثيات على الخريطة', places.filter(function (p) { return p.lat && p.lng; }).length],
  ['اسم إنجليزي', places.filter(function (p) { return p.en; }).length],
  ['صفحة على الموقع', places.filter(function (p) { return p.page !== false; }).length]
];

const html = '<table class="status-table"><caption>اكتمال المحتوى من ' + AR(total) + ' معلم</caption><tbody>' +
  rows.map(function (row) {
    return '<tr><th scope="row">' + row[0] + '</th><td>' + AR(row[1]) + ' (' + pct(row[1]) + '٪)</td></tr>';
  }).join('') + '</tbody></table>';

const file = 'status.html';
let page = fs.readFileSync(file, 'utf8');
const START = '<!-- status:content:start -->';
const END = '<!-- status:content:end -->';

if (page.indexOf(START) === -1) {
  /* أول مرة: بنحط العلامات جوه قسم الحالة. */
  const anchor = '<p class="place-note">الفحص بيتم من جهازك، فلو النت عندك واقف كله هيبان أحمر.</p>';
  page = page.replace(anchor, anchor + '\n      ' + START + END, 1);
}
page = page.replace(new RegExp(START + '[\\s\\S]*?' + END), START + '\n      ' + html + '\n      ' + END);
fs.writeFileSync(file, page);
console.log('✓ status.html — ' + rows.map(function (r) { return r[0] + ' ' + r[1]; }).join(' · '));
