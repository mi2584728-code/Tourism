/* build-tickets.mjs — صفحة أسعار التذاكر ومواعيد الزيارة (٥٠٦):
   بتقرا PLACE_INFO من js/data.js (hours / ticket / ticketDate / sources)
   وبتكتب tickets.html، فالصفحة بتتحدّث لوحدها مع أي تعديل في البيانات.
   التشغيل: node scripts/build-tickets.mjs */
import fs from 'node:fs';

const NAMES = {
  giza: 'الجيزة والأهرامات', luxor: 'الأقصر', aswan: 'أسوان', cairo: 'القاهرة',
  alex: 'الإسكندرية', sea: 'البحر الأحمر', sinai: 'سيناء', siwa: 'سيوة'
};

const src = fs.readFileSync('js/data.js', 'utf8');
const parts = src.split(/\n  ([a-z_]+): \{/).slice(1);
const rows = [];

for (let i = 0; i < parts.length; i += 2) {
  const key = parts[i];
  const body = parts[i + 1].split(/\n  \},/)[0];
  const field = function (name) {
    return (body.match(new RegExp(name + ":\\s*'([^']*)'")) || [])[1] || '';
  };
  const sources = [];
  const re = /label:\s*'([^']*)',\s*url:\s*'([^']*)'/g;
  let m;
  while ((m = re.exec(body)) !== null) { sources.push({ label: m[1], url: m[2] }); }
  rows.push({ key: key, name: NAMES[key] || key, hours: field('hours'),
    ticket: field('ticket'), date: field('ticketDate'), sources: sources });
}

/* المدى في نص عربي بيتقلب (بيتقري من الكبير للصغير)، فبنعزله في bdi dir=ltr. */
function bdiRanges(text) {
  /* LRM حوالين الشرطة ضروري: من غيره الأرقام العربية بتقلب الترتيب جوه bdi. */
  return String(text).replace(/([\u0660-\u0669]+(?::[\u0660-\u0669]+)?)\s*–\s*([\u0660-\u0669]+(?::[\u0660-\u0669]+)?)/g,
    '<bdi dir="ltr">$1\u200e–\u200e$2</bdi>');
}

const table = rows.map(function (r) {
  return '      <tr><th scope="row">' + r.name + '</th>' +
    '<td data-label="المواعيد">' + bdiRanges(r.hours) + '</td>' +
    '<td data-label="التذاكر">' + bdiRanges(r.ticket) + '</td>' +
    '<td data-label="آخر مراجعة">' + r.date + '</td></tr>';
}).join('\n');

const sourceList = rows.filter(function (r) { return r.sources.length; }).map(function (r) {
  return '      <li>' + r.name + ': ' + r.sources.map(function (s) {
    return '<a href="' + s.url + '" target="_blank" rel="noopener noreferrer">' + s.label + '</a>';
  }).join(' · ') + '</li>';
}).join('\n');

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>أسعار تذاكر المعالم ومواعيد الزيارة · مصر ٣٦٠</title>
  <meta name="description" content="أسعار تذاكر ${rows.length} مناطق سياحية في مصر ومواعيد الزيارة، كل رقم جنبه تاريخ مراجعته ومصدره. الأسعار تقديرية وبتتغير كل موسم.">
  <link rel="stylesheet" href="style.min.css">
  <link rel="icon" href="assets/icons/icon-192.png">
</head>
<body class="doc">
  <header class="doc-head">
    <a class="back" href="./">رجوع للمشهد</a>
    <h1>أسعار التذاكر والمواعيد</h1>
    <p>كل رقم جنبه تاريخ مراجعته ومصدره. الأسعار تقديرية وبتتغيّر مع الموسم.</p>
  </header>
  <main class="legal">
    <section>
      <h2>الجدول</h2>
      <div class="tickets-wrap">
        <table class="tickets-table">
          <thead><tr><th scope="col">المنطقة</th><th scope="col">المواعيد</th><th scope="col">التذاكر</th><th scope="col">آخر مراجعة</th></tr></thead>
          <tbody>
${table}
          </tbody>
        </table>
      </div>
      <p>السعر المصري والأجنبي مختلفين، والطالب له سعر تالت في أغلب المواقع. لو الرقم مكتوب «تقديري» أو «بدون رقم مؤكد» فمعناه إننا مش لاقيين مصدر رسمي محدّث، وبنكتبها كده بدل ما نخترع رقم.</p>
      <h2>المصادر</h2>
      <ul>
${sourceList}
      </ul>
      <p>بتتراجع إزاي: الخطوات في <a href="docs/data-review.md">دليل مراجعة البيانات</a>، ولو لقيت رقم غلط <a href="contribute.html">بلّغ عنه</a>.</p>
    </section>
  </main>
  <footer class="doc-foot">
    <a href="./">المشهد</a> · <a href="places.html">كل المعالم</a> · <a href="trips.html">رحلات جاهزة</a> · <a href="about.html">عن المشروع</a> · <a href="pages.html">كل الصفحات</a>
  </footer>
<style>
/* جدول التذاكر (٥٠٦): بيتقلب لكروت على الموبايل عشان الأرقام تبان من غير سحب أفقي. */
.tickets-wrap { overflow-x: auto; }
.tickets-table { width: 100%; border-collapse: collapse; font-size: 15px; }
.tickets-table th, .tickets-table td { padding: 10px 12px; border-bottom: 1px solid rgba(246, 241, 230, 0.18); text-align: start; vertical-align: top; }
.tickets-table thead th { background: rgba(246, 241, 230, 0.06); font-size: 13.5px; color: var(--gold); }
@media (max-width: 700px) {
  .tickets-table thead { display: none; }
  .tickets-table tr { display: grid; gap: 4px; padding: 12px 0; border-bottom: 1px solid rgba(246, 241, 230, 0.18); }
  .tickets-table th, .tickets-table td { border: 0; padding: 0; }
  .tickets-table td::before { content: attr(data-label); color: var(--gold); font-size: 12.5px; margin-inline-end: 6px; }
}
</style>
<script>
/* نسخة نصية بلينك (٨٣٦): ?plain=1 بتفتح الصفحة نص بس. */
if (location.search.indexOf("plain=1") !== -1) { document.body.classList.add("plain-mode"); }
</script>
</body>
</html>
`;
fs.writeFileSync('tickets.html', html);
console.log('✓ tickets.html — ' + rows.length + ' منطقة');
