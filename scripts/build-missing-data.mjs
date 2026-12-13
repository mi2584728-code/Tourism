/* build-missing-data.mjs — بيكتب docs/missing-data.md: كل معلم ناقصه حاجة،
   واللي ناقص إيه بالظبط، عشان نعرف نكمّل ولا نستنى مصدر (٨٤١ + ٨٦٢).
   التشغيل: node scripts/build-missing-data.mjs */
import fs from 'node:fs';

const source = fs.readFileSync('data/places-build.json', 'utf8');
const places = JSON.parse(source.slice(source.indexOf('['), source.lastIndexOf(']') + 1));

const rows = places.map(function (place) {
  const missing = [];
  if (!place.photo) { missing.push('صورة'); }
  if (!place.gov) { missing.push('محافظة'); }
  if (!place.desc) { missing.push('وصف'); }
  return { place: place, missing: missing };
}).filter(function (row) { return row.missing.length > 0; });

const count = function (label) {
  return rows.filter(function (row) { return row.missing.indexOf(label) !== -1; }).length;
};

const lines = [
  '# المعالم الناقصة بياناتها',
  '',
  'الملف ده بيتولّد أوتوماتيك من `scripts/build-missing-data.mjs`.',
  'المقصود: تسجيل اللي مش متوفر بدل تخمينه (٨٦٢)، وقايمة شغل واضحة (٨٤١).',
  '',
  'الإجمالي: ' + places.length + ' معلم · ناقص بيانات: ' + rows.length,
  '',
  '- ناقصها صورة: ' + count('صورة'),
  '- ناقصها محافظة: ' + count('محافظة'),
  '- ناقصها وصف: ' + count('وصف'),
  '',
  '## التفاصيل',
  '',
  '| المعلم | الناقص | صفحة ويكيداتا |',
  '| --- | --- | --- |'
].concat(rows.map(function (row) {
  return '| ' + row.place.ar + ' | ' + row.missing.join('، ') + ' | [' + row.place.id +
    '](https://www.wikidata.org/wiki/' + row.place.id + ') |';
}));

fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/missing-data.md', lines.join('\n') + '\n');
console.log('docs/missing-data.md · ناقص بيانات:', rows.length, 'من', places.length);
