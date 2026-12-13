/* ==========================================================================
   build-govs.mjs — بيبني صفحة لكل محافظة من بيانات js/places.js.
   الصفحة فيها: صورة غلاف، نبذة مكتوبة بإيدنا، أهم ٦ معالم بصورهم،
   معلومات الوصول والتوقيت، وروابط للرحلات ولقايمة المعالم الكاملة.
   ========================================================================== */
import fs from 'node:fs';

const raw = fs.readFileSync('js/places.js', 'utf8');
const PLACES = JSON.parse(raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1));

const GOVS = [
  {
    slug: 'cairo',
    name: 'القاهرة',
    hero: 'assets/heroes/wide/islamic.webp',
    title: 'القاهرة: ألف سنة من العمارة في شارع واحد',
    intro: 'القاهرة مش بس المتاحف. المدينة نفسها متحف مفتوح: شارع المعز بيجمع مدارس ومساجد وقصور من عصور مختلفة، والفسطاط فيها أقدم آثار إسلامية في مصر، وفي نفس المدينة كنائس قبطية قديمة وحارات ضيقة لسه ساكنة.',
    highlights: ['Q312342', 'Q201219', 'Q2422298', 'Q4164858', 'Q1277350', 'Q915413'],
    arrive: 'مطار القاهرة الدولي على بعد ٤٥ دقيقة للتحرير في الأوقات الهادية، وأطول في الزحمة. المترو بيوصلك لأغلب المناطق السياحية، والتطبيقات بتغطي الباقي.',
    when: 'الشتاء (نوفمبر–مارس) أحسن للمشي في الأماكن المفتوحة. الصيف حر، فخليك على الصبح بدري أو بعد العصر.',
    trips: ['trips.html#d3', 'trips.html#d5']
  },
  {
    slug: 'giza',
    name: 'الجيزة',
    hero: 'assets/heroes/wide/pyramids.webp',
    title: 'الجيزة: الأهرامات مش آخر الحكاية',
    intro: 'هضبة الجيزة فيها الأهرامات وأبو الهول، وعلى بعد نص ساعة فيه سقارة ودهشور: أول هرم حجري في التاريخ، وأول هرم كامل، وأهرامات فيها انحناءات وألوان لسه باينة. تقدر تزور التلات مناطق في يوم واحد لو بدأت بدري.',
    highlights: ['Q37200', 'Q130958', 'Q192134', 'Q685414', 'Q135332', 'Q6753132'],
    arrive: 'هضبة الأهرامات على ٤٥ دقيقة من وسط القاهرة، ومترو الجيزة بيوصلك لحد الجيزة، ومنها عربية قصيرة. سقارة ودهشور محتاجين عربية بتوصل في نفس اليوم.',
    when: 'من أكتوبر لأبريل الجو حلو للمشي في الهضبة. الصيف افتح بدري مع الفتحة، وخد مياه وقبعة.',
    trips: ['trips.html#d3', 'trips.html#d5']
  },
  {
    slug: 'luxor',
    name: 'الأقصر',
    hero: 'assets/heroes/wide/luxor.webp',
    title: 'الأقصر: أكبر متحف مفتوح في العالم',
    intro: 'الأقصر مدينة على ضفتين. البر الشرقي فيه الكرنك ومعبد الأقصر، والبر الغربي فيه المقابر والمعابد الجنائزية. الفرق بينهم مش جغرافي بس: كل ضفة بتحكي جانب مختلف من مصر القديمة.',
    highlights: ['Q522862', 'Q319841', 'Q133423', 'Q373909', 'Q750209', 'Q311581'],
    arrive: 'مطار الأقصر الدولي قريب من المدينة، والقطار من القاهرة بياخد ليلة. التنقل بين الضفتين بمعدية أو عربية على الكوبري.',
    when: 'من أكتوبر لأبريل الجو معقول للمشي في المقابر والمعابد. الصيف شديد الحر، فابدأ يومك مع الفجر.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'aswan',
    name: 'أسوان',
    hero: 'assets/heroes/wide/aswan.webp',
    title: 'أسوان: النيل هنا أهدى',
    intro: 'أسوان غير عن باقي مصر. النيل عريض، والبيوت النوبية ملوّنة، والجزيرات في وسط المياه. من هنا تروح أبو سمبل ومعبد فيلة، وفي نفس الوقت تقدر تقعد على النيل من غير خطة.',
    highlights: ['Q134140', 'Q1503673', 'Q735438', 'Q1476222', 'Q1626365', 'Q2152707'],
    arrive: 'مطار أسوان الدولي، أو قطار من الأقصر (حوالي ٣ ساعات). أبو سمبل رحلة يوم كامل بتبدأ الفجر.',
    when: 'نوفمبر–فبراير أحسن جو. الصيف حر جدًا في الصعيد، وأبو سمبل بيبقى أصعب في عز الحر.',
    trips: ['trips.html#d7']
  },
  {
    slug: 'red-sea',
    name: 'البحر الأحمر',
    hero: 'assets/heroes/wide/hurghada.webp',
    title: 'البحر الأحمر: شعاب قريبة من الشط',
    intro: 'البحر الأحمر مش بس شرم والغردقة. الشعاب بتبدأ قريب من الشط، وفيها محميات وجزر وشعاب مشهورة عالميًا في الغوص. على نفس الساحل فيه أديرة قديمة في الصحرا الشرقية.',
    highlights: ['Q335216', 'Q2538716', 'Q2088356', 'Q488773', 'Q310751', 'Q28419476'],
    arrive: 'مطارات الغردقة ومرسى علم وشرم. التنقل بين المدن على الساحل بالعربية أو الباصات.',
    when: 'الغوص حلو طول السنة. الشتاء أهدى وأرخص، والصيف مناسب للعيلة والبحر.',
    trips: ['trips.html#d5']
  }
];

const header = fs.readFileSync('index.html', 'utf8');
const siteHeader = header.slice(header.indexOf('<header class="site-head"'), header.indexOf('</header>') + 9);
const siteFooter = header.slice(header.indexOf('<footer class="site-foot"'), header.indexOf('</footer>') + 9);

function findPlace(id) {
  return PLACES.find(function (p) { return p.id === id && p.photo; }) || null;
}

// أرقام عربية-هندية زي باقي الموقع.
function arabicNumber(n) {
  return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
}

function card(place) {
  return '<a class="gov-card" href="../' + place.page + '">'
    + '<img src="../' + place.photo + '" alt="' + place.ar + '" loading="lazy" decoding="async" width="480" height="320">'
    + '<span class="gov-card-name">' + place.ar + '</span>'
    + '<span class="gov-card-type">' + (place.types || []).join(' · ') + '</span>'
    + '</a>';
}

let made = 0;
GOVS.forEach(function (gov) {
  const all = PLACES.filter(function (p) { return p.gov === gov.name; });
  const picked = gov.highlights.map(findPlace).filter(Boolean).slice(0, 6);
  const tripLinks = gov.trips.map(function (href, i) {
    return '<a class="btn btn-line dark" href="' + href + '">' + (i === 0 ? 'شوف رحلة جاهزة' : 'رحلة تانية') + '</a>';
  }).join('\n      ');

  const html = '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n'
    + '  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + '  <title>' + gov.title + ' · مصر ٣٦٠</title>\n'
    + '  <meta name="description" content="' + gov.intro.slice(0, 150) + '">\n'
    + '  <link rel="icon" href="../assets/icons/icon-192.png">\n'
    + '  <link rel="preload" as="font" type="font/woff2" href="../assets/fonts/Amiri-700-arabic.woff2" crossorigin>\n'
    + '  <link rel="stylesheet" href="../css/fonts.css">\n'
    + '  <link rel="stylesheet" href="../css/site.css">\n'
    + '  <link rel="stylesheet" href="../css/trips.css">\n'
    + '  <link rel="stylesheet" href="../css/gov.css">\n'
    + '</head>\n<body>\n\n'
    + siteHeader.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
    + '<section class="trip-hero">\n'
    + '  <img src="../' + gov.hero + '" alt="' + gov.name + '" width="1600" height="1067">\n'
    + '  <div class="wrap">\n'
    + '    <p class="eyebrow">محافظة ' + gov.name + '</p>\n'
    + '    <h1>' + gov.title + '</h1>\n'
    + '    <p>' + gov.intro + '</p>\n'
    + '  </div>\n</section>\n\n'
    + '<main class="wrap trip-wrap">\n'
    + '  <section>\n'
    + '    <div class="trip-doc-head"><p class="kicker">أهم اللي تشوفه</p><h2>ستة أماكن تبدأ بيها</h2></div>\n'
    + '    <div class="gov-grid">\n      ' + picked.map(card).join('\n      ') + '\n    </div>\n'
    + '    <p class="check-count">في ' + gov.name + ' ' + arabicNumber(all.length) + ' معلم موثق على الموقع. <a href="../places.html?gov=' + encodeURIComponent(gov.name) + '">شوف القايمة كلها</a>.</p>\n'
    + '  </section>\n\n'
    + '  <section class="gov-info">\n'
    + '    <div><h3>إزاي توصل</h3><p>' + gov.arrive + '</p></div>\n'
    + '    <div><h3>امتى تروح</h3><p>' + gov.when + '</p></div>\n'
    + '  </section>\n\n'
    + '  <div class="trip-actions">\n      ' + tripLinks + '\n      <a class="btn btn-line dark" href="../places.html?gov=' + encodeURIComponent(gov.name) + '">كل معالم ' + gov.name + '</a>\n  </div>\n'
    + '</main>\n\n'
    + siteFooter.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
    + '<nav class="mobile-bar" aria-label="اختصارات">\n  <a class="primary" href="../trips.html#d3">ابنِ خطتك</a>\n  <a href="../places.html">كل المعالم</a>\n</nav>\n'
    + '</body>\n</html>\n';

  fs.writeFileSync('gov/' + gov.slug + '.html', html);
  made++;
  console.log(gov.name, '→ gov/' + gov.slug + '.html', '· معالم:', all.length, '· مختار:', picked.length);
});
console.log('صفحات محافظات:', made);
