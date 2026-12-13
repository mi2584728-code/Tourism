/* build-timeline.mjs — بيبني صفحة «مصر عبر الزمن».
   التواريخ من data/raw/timeline.json، وكل تاريخ متأكد منه من ويكيداتا (خاصية P571 إنشاء أو P1619 تاريخ افتتاح).
   الصور والأسماء من js/places.js. مفيش تاريخ مكتوب بالإيد هنا. */

import fs from 'node:fs';

const PLACES = new Function(
  fs.readFileSync('js/places.js', 'utf8').replace('const PLACES', 'var PLACES') + '; return PLACES;'
)();
const TIMELINE = JSON.parse(fs.readFileSync('data/raw/timeline.json', 'utf8'));

const byId = {};
PLACES.forEach(function (place) {
  byId[place.id] = place;
});

function ar(n) {
  return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[Number(d)]; });
}

function card(item) {
  const place = byId[item.qid] || {};
  const photo = place.photo
    ? '<img src="' + place.photo + '" alt="' + item.name + '" width="480" height="320" loading="lazy">'
    : '';
  const gov = place.gov ? '<span class="tl-gov">' + place.gov + '</span>' : '';
  const link = place.page ? '<a class="tl-more" href="' + place.page + '">صفحة المكان</a>' : '';
  const source = 'https://www.wikidata.org/wiki/' + item.qid;
  return '<li class="tl-item">'
    + '<div class="tl-year">' + item.label + '</div>'
    + '<div class="tl-card">' + photo
    + '<div class="tl-body"><h3>' + item.name + '</h3>' + gov
    + '<div class="tl-links">' + link
    + ' <a href="' + source + '" target="_blank" rel="noopener">التاريخ من ويكيداتا</a></div></div>'
    + '</div></li>';
}

const items = TIMELINE.slice().sort(function (a, b) { return a.year - b.year; });
const oldest = items[0];
const newest = items[items.length - 1];

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>مصر عبر الزمن: ${ar(items.length)} محطة من هرم زوسر إلى ${newest.name} · مصر ٣٦٠</title>
  <meta name="description" content="خط زمني لمصر من هرم زوسر لحد القرن العشرين: ${ar(items.length)} محطة، كل تاريخ متأكد منه من ويكيداتا ومكتوب جنبه مصدره.">
  <link rel="icon" href="assets/icons/icon-192.png">
  <link rel="preload" as="font" type="font/woff2" href="assets/fonts/Amiri-700-arabic.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="assets/fonts/IBMPlexSansArabic-400-arabic.woff2" crossorigin>
  <link rel="stylesheet" href="css/fonts.css">
  <link rel="stylesheet" href="css/site.css">
  <link rel="stylesheet" href="css/trips.css">
</head>
<body>

<a class="skip-link" href="#main">تخطَّ إلى المحتوى الأساسي</a>

<header class="site-head" id="siteHead">
  <div class="wrap">
    <a class="brand" href="./">مصر ٣٦٠ <span>EGYPT 360</span></a>
    <nav class="nav" aria-label="التنقل الأساسي">
      <a href="brief.html">مصر بإيجاز</a>
      <a href="places.html">كل المعالم</a>
      <a href="trips.html">رحلات جاهزة</a>
      <a href="experience.html">التجربة 3D</a>
    </nav>
    <a class="head-cta" href="experience.html?plan=giza,cairo&amp;days=3">ابنِ خطتك</a>
    <details class="menu">
      <summary aria-label="القائمة"><svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true"><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M1 2h16M1 7h16M1 12h16"/></g></svg></summary>
      <nav class="menu-panel" aria-label="قائمة الموبايل">
        <a href="brief.html">مصر بإيجاز</a>
        <a href="places.html">كل المعالم</a>
        <a href="trips.html">رحلات جاهزة</a>
        <a href="experience.html">التجربة 3D</a>
      </nav>
    </details>
  </div>
</header>

<section class="trip-hero">
  <img src="assets/heroes/wide/karnak.webp" alt="معبد الكرنك" width="1600" height="461">
  <div class="wrap">
    <p class="eyebrow">خط زمني</p>
    <h1>مصر عبر الزمن.</h1>
    <p>${ar(items.length)} محطة من ${oldest.name} لحد ${newest.name}. كل تاريخ هنا متأكد منه من ويكيداتا ومكتوب جنبه مصدره، والتواريخ القديمة تقديرية بالسنة مش باليوم.</p>
  </div>
</section>

<main class="wrap trip-wrap" id="main">
  <article class="trip-doc">
    <div class="trip-doc-head">
      <p class="kicker">الخط الزمني</p>
      <h2>من الأقدم للأحدث</h2>
      <p>اضغط على أي محطة تروح لصفحة المكان وتعرف موقعه ومواعيده.</p>
    </div>
    <ol class="timeline">
${items.map(function (item) { return '      ' + card(item); }).join('\n')}
    </ol>
    <p class="tl-note">التواريخ من بيانات ويكيداتا (خاصية تاريخ الإنشاء أو الافتتاح). التاريخ الهجري مش مستخدم هنا، والتواريخ قبل الميلاد مكتوب عليها «ق.م».</p>
  </article>
</main>

<footer class="site-foot">
  <div class="wrap">
    <div class="foot-note">
      <span>الصور من ويكيميديا كومنز بتراخيص حرة، وكل صورة مذكور مصوّرها وترخيصها في صفحة الحقوق.</span>
      <span>الأسعار تقديرية وبتتغير — راجع المصدر الرسمي قبل السفر.</span>
    </div>
  </div>
</footer>

<nav class="mobile-bar" aria-label="اختصارات">
  <a class="primary" href="experience.html?plan=giza,cairo&amp;days=3">ابنِ خطتك</a>
  <a href="places.html">كل المعالم</a>
</nav>

</body>
</html>
`;

fs.writeFileSync('timeline.html', html);
console.log('timeline.html · ' + items.length + ' محطة · من ' + oldest.name + ' لـ' + newest.name);
