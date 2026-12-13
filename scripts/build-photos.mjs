/* build-photos.mjs — بيبني photos.html: أفضل ١٠ صور من مصر، وكل صورة
   مكتوب تحتها المصوّر والترخيص ولينك المصدر على كومنز (٦٣٦).
   التشغيل: node scripts/build-photos.mjs */
import fs from 'node:fs';

const meta = JSON.parse(fs.readFileSync('data/raw/hero-meta.json', 'utf8'));

/* الصور المختارة بترتيب العرض، وكل واحدة ليها وصف قصير من عندنا. */
const picks = [
  ['pyramids', 'أهرامات الجيزة وأبو الهول'],
  ['islamic', 'القاهرة الإسلامية'],
  ['alexandria', 'الإسكندرية'],
  ['siwa', 'واحة سيوة'],
  ['hitan', 'وادي الحيتان في الفيوم'],
  ['karnak', 'معابد الكرنك'],
  ['abusimbel', 'معبدا أبو سمبل'],
  ['aswan', 'أسوان والنيل'],
  ['sinai', 'سيناء'],
  ['redsea', 'البحر الأحمر']
];

const cards = picks.map(function (pick, index) {
  const row = meta[pick[0]];
  if (!row) {
    return '';
  }
  return '<figure class="photo-card">' +
    '<picture><source type="image/webp" srcset="assets/heroes/wide/' + pick[0] + '.webp">' +
      '<img src="assets/heroes/wide/' + pick[0] + '.jpg" alt="' + pick[1] +
      '" width="960" height="540" loading="' + (index < 2 ? 'eager' : 'lazy') + '" decoding="async">' +
      '</picture>' +
    '<figcaption><strong>' + pick[1] + '</strong>' +
      '<span>' + row.artist + ' · ' + row.license + '</span>' +
      '<a href="' + row.page + '" target="_blank" rel="noopener noreferrer">المصدر على كومنز</a></figcaption>' +
    '</figure>';
}).filter(Boolean).join('\n      ');

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>أفضل ١٠ صور من مصر — مصر ٣٦٠</title>
<meta name="description" content="عشر صور من مصر بترخيص واضح: المصوّر والترخيص ولينك المصدر تحت كل صورة.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="stylesheet" href="style.css">
</head>
<body class="doc">
<a class="skip-link" href="#main">تخطَّ إلى المحتوى الأساسي</a>
<header class="doc-head">
  <a class="back" href="./">رجوع للمشهد</a>
  <h1>أفضل ١٠ صور من مصر</h1>
  <p>كل صورة هنا حرة الاستخدام بترخيصها، ومكتوب تحتها اسم المصوّر والترخيص.</p>
</header>
<main class="legal" id="main">
  <section class="photo-grid">
      ${cards}
  </section>
  <section>
    <h2>لو عايز تعيد استخدام صورة</h2>
    <ul>
      <li>اذكر اسم المصوّر والترخيص زي ما مكتوبين تحت الصورة.</li>
      <li>لو الترخيص CC BY-SA، أي تعديل لازم يطلع بنفس الترخيص.</li>
      <li>لينك المصدر على كومنز موجود تحت كل صورة، وفيه باقي التفاصيل.</li>
    </ul>
  </section>
</main>
<footer class="doc-foot">
  <a href="./">المشهد</a> · <a href="places.html">كل المعالم</a> · <a href="credits.html">حقوق كل الصور</a> · <a href="about.html">عن المشروع</a>
</footer>
</body>
</html>
`;

fs.writeFileSync('photos.html', html);
console.log('photos.html written · cards:', (cards.match(/photo-card/g) || []).length);
