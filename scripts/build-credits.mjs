/* build-credits.mjs — بيبني credits.html من بيانات الصور (المصور + الترخيص + اللينك).
   التشغيل: node scripts/build-credits.mjs */
import fs from 'node:fs';

const source = fs.readFileSync('data/places-build.json', 'utf8');
const places = JSON.parse(source.slice(source.indexOf('['), source.lastIndexOf(']') + 1));

const rows = places
  .filter(function (place) {
    return place.photo;
  })
  .map(function (place) {
    return '<tr>' +
      '<td>' + place.ar + '</td>' +
      '<td>' + (place.artist || 'غير معروف') + '</td>' +
      '<td>' + (place.license || '') + '</td>' +
      '<td><a href="' + place.page + '">صفحة المكان</a></td>' +
      '</tr>';
  })
  .join('\n');

// صور المعالم الثمانية (assets/photos) ليها ملف تراخيص لوحده
const landmarkCredits = JSON.parse(fs.readFileSync('assets/photos/credits.json', 'utf8'))
  .concat(fs.existsSync('data/raw/hero-credits.json')
    ? JSON.parse(fs.readFileSync('data/raw/hero-credits.json', 'utf8'))
    : []);
/* عدد المصورين المختلفين في بيانات الصور (٣٣٢). */
const photographers = new Set(places.map(function (place) { return place.artist; }).filter(Boolean)).size;

const landmarkRows = landmarkCredits.map(function (row) {
  return '<tr>' +
    '<td>' + row.caption + '</td>' +
    '<td>' + row.author + '</td>' +
    '<td>' + row.license + '</td>' +
    '<td><a href="' + row.page + '">المصدر على كومنز</a></td>' +
    '</tr>';
}).join('\n');

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>حقوق الصور والمصورين — مصر ٣٦٠</title>
  <meta name="description" content="قايمة كل صور معالم مصر المستخدمة في الموقع مع اسم المصور والترخيص.">
  <link rel="stylesheet" href="style.css">
  <link rel="icon" href="assets/icons/icon-192.png">
</head>
<body class="page">
  <header class="page-head">
    <a class="back" href="./">رجوع للمشهد</a>
    <h1>حقوق الصور</h1>
    <p>كل الصور من ويكيميديا كومنز بتراخيص حرة، وده جدول بكل صورة ومصورها وترخيصها.</p>
  </header>

  <main class="credits">
    <p>عدد الصور: ${places.filter(function (p) { return p.photo; }).length + landmarkCredits.length}</p>

    <p class="thanks">شكر خاص لكل المصورين اللي صورهم هنا: كل صورة من ويكيميديا كومنز بترخيص حر،
    واسم المصور مكتوب جنبها. من غير شغلهم ده المشروع كان هيفضل رسومات بس.</p>

    <h2>المساهمون</h2>
    <table>
      <thead><tr><th>الدور</th><th>مين</th><th>الشكر على إيه</th></tr></thead>
      <tbody>
        <tr><td>الفكرة والكود والتصميم</td><td>محمد إبراهيم</td><td>كل ملفات المشروع من أول المصفوفات لآخر صفحة.</td></tr>
        <tr><td>مصورو ويكيميديا</td><td>${photographers} مصور</td><td>الصور الحقيقية بتراخيصها الحرة.</td></tr>
        <tr><td>ويكي بيانات</td><td>محررو Wikidata</td><td>أسماء المعالم وإحداثياتها وروابطها.</td></tr>
        <tr><td>ويكيبيديا العربية</td><td>محررو ويكيبيديا</td><td>أوصاف المعالم تحت رخصة CC BY-SA 4.0.</td></tr>
        <tr><td>مكتبة كيو آر</td><td>كود QR مكتوب بالإيد</td><td>من غير أي مكتبة خارجية.</td></tr>
      </tbody>
    </table>

    <p class="thanks">عايز تساهم بصورة أو تصحّح معلومة؟ كل الخطوات في <a href="contribute.html">صفحة المساهمة</a>.</p>

    <h2>صور المعالم الثمانية</h2>
    <table>
      <thead><tr><th>الصورة</th><th>المصور</th><th>الترخيص</th><th>المصدر</th></tr></thead>
      <tbody>
${landmarkRows}
      </tbody>
    </table>

    <h2>صور الأماكن</h2>
    <table>
      <thead>
        <tr><th>المكان</th><th>المصور</th><th>الترخيص</th><th>الصفحة</th></tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </main>

  <footer class="page-foot">
    <a href="./">الرئيسية</a>
    <a href="places.html">كل المعالم</a>
    <a href="privacy.html">الخصوصية والشروط</a>
  </footer>
</body>
</html>
`;

fs.writeFileSync('credits.html', html);
console.log('credits.html:', rows.split('\n').length, 'rows');
