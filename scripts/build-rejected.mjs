/* build-rejected.mjs — قايمة الصور المرفوضة وأسبابها (٨٤٠):
   نفس قاعدة الفحص في check-content (BAD_PHOTO)، بس هنا بنكتب كل صورة اترفضت
   واسم الملف اللي خلاها تترفض، عشان القرار يبقى موثّق ومش تقديري.
   التشغيل: node scripts/build-rejected.mjs */
import fs from 'node:fs';

const meta = JSON.parse(fs.readFileSync('data/raw/photo-meta.json', 'utf8'));
const places = JSON.parse(fs.readFileSync('data/places-build.json', 'utf8'));
const nameOf = new Map(places.map(function (p) { return [p.id, p.ar]; }));
const BAD = /plan|map|logo|drawing|timEA|painting|engraving|sketch|\.png|\.svg/i;

const rows = Object.keys(meta).filter(function (id) {
  return BAD.test(meta[id].title || '');
}).map(function (id) {
  return { id: id, name: nameOf.get(id) || id, title: meta[id].title,
    reason: /map/i.test(meta[id].title) ? 'خريطة' :
      /plan/i.test(meta[id].title) ? 'مخطط/رسم هندسي' :
      /logo/i.test(meta[id].title) ? 'شعار' :
      /drawing|engraving|sketch/i.test(meta[id].title) ? 'رسم أو نقش' :
      /painting/i.test(meta[id].title) ? 'لوحة فنية' : 'صيغة مش صورة فوتوغرافية' };
});

const md = '# صور مرفوضة وأسبابها\n\n' +
  'قاعدة المشروع: كارت الصورة لازم يكون المكان نفسه. الصور اللي تحت اترفضت لأن اسم ملفها على كومنز بيقول إنها خريطة أو مخطط أو شعار أو رسم، مش صورة للمكان. المكان بيفضل على الموقع بصفحة، بس من غير كارت صورة.\n\n' +
  'القاعدة نفسها شغالة كحارس في `scripts/check-content.mjs` (قسم ١) — أي صورة بالشكل ده بتوقف النشر.\n\n' +
  'المجموع: ' + rows.length + ' صورة مرفوضة من ' + Object.keys(meta).length + ' صورة.\n\n' +
  '| المكان | ملف كومنز | السبب |\n| --- | --- | --- |\n' +
  rows.map(function (r) {
    return '| ' + r.name + ' (`' + r.id + '`) | ' + r.title.replace(/^File:/, '') + ' | ' + r.reason + ' |';
  }).join('\n') + '\n';

fs.writeFileSync('docs/rejected-photos.md', md);
console.log('✓ docs/rejected-photos.md — ' + rows.length + ' صورة مرفوضة');
