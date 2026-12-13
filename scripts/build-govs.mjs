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
    slug: 'alexandria',
    name: 'الإسكندرية',
    hero: 'assets/heroes/wide/alexandria.webp',
    title: 'الإسكندرية: مدينة على البحر من أكتر من ألفين سنة',
    intro: 'الإسكندرية مدينة ساحلية طويلة على البحر المتوسط، فيها آثار يونانية ورومانية جنب مباني حديثة. المكتبة الجديدة والقلعة وعمود السواري والمسرح الروماني كلهم في نفس المدينة، والكورنيش بيمشي مع الساحل.',
    highlights: ['Q501851', 'Q1938065', 'Q492487', 'Q12192976', 'Q2671839', 'Q1350295'],
    arrive: 'مطار برج العرب غرب المدينة، والقطار من القاهرة أسهل وأرخص. جوه المدينة الترام والميكروباصات، والتطبيقات بتغطي الباقي.',
    when: 'من مايو لأكتوبر البحر أحلى. الشتاء بارد وممطر بس المدينة هادية وأرخص.',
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
  },
  {
    slug: 'sinai',
    name: 'سيناء',
    govs: ['جنوب سيناء', 'شمال سيناء'],
    eyebrow: 'جنوب سيناء وشمال سيناء',
    hero: 'assets/heroes/wide/sinai.webp',
    title: 'سيناء: جبل وبحر في نفس الرحلة',
    intro: 'سيناء حاجتين في مكان واحد: جبال فيها دير سانت كاترين ومسارات مشي قديمة، وساحل على البحر الأحمر فيه شعاب رأس محمد. اللي بيحب الهدوء والمشي بيلاقي هنا الاتنين، والمسافة بينهم مش كبيرة.',
    highlights: ['Q185362', 'Q1028367', 'Q933219', 'Q1462523', 'Q20400305', 'Q9285798'],
    arrive: 'مطار شرم الشيخ بيغطي جنوب سيناء، ومنه ساعات لدهب ونويبع. ومن القاهرة في باصات لشرم بتمر على نفق أحمد حمدي.',
    when: 'من أكتوبر لأبريل الجو مناسب للجبال والمشي. البحر حلو طول السنة، والصيف موسم الغطس.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'fayoum',
    name: 'الفيوم',
    hero: 'assets/heroes/wide/hitan.webp',
    title: 'الفيوم: منخفض فيه مية وتاريخ',
    intro: 'الفيوم منخفض بعيد عن زحمة القاهرة، فيه بحيرة قارون وآثار من عصور مصرية قديمة ويونانية ورومانية. الحياة فيه ماشية على الزراعة والصيد، والمدينة نفسها هادية.',
    highlights: ['Q11944146', 'Q56924', 'Q688720', 'Q657455', 'Q1399125', 'Q7303115'],
    arrive: 'الفيوم على ساعتين من القاهرة بالعربية، وفي مواصلات من الجيزة. جوه المحافظة التنقل بالعربية أو التوك توك.',
    when: 'من أكتوبر لأبريل الجو لطيف. الصيف حر، والربيع حلو للطيور والمشي.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'matrouh',
    name: 'مطروح',
    hero: 'assets/heroes/wide/siwa.webp',
    title: 'مطروح: سيوة والبحر في محافظة واحدة',
    intro: 'مطروح ساحلها طويل على البحر المتوسط، وفي نفس المحافظة واحة سيوة في قلب الصحرا. الساحل رملة بيضا ومية فيروزي، وسيوة عالم تاني: بساتين نخيل وآثار قديمة وبحيرات ملح.',
    highlights: ['Q12218198', 'Q14209830', 'Q12218163', 'Q4843911', 'Q12238614', 'Q14207392'],
    arrive: 'مطار مرسى مطروح بيوصل للساحل، وسيوة ليها مطار صغير. الطريق من القاهرة لمطروح ساحلي طويل، وسيوة أبعد جوّه الصحرا.',
    when: 'الصيف (يونيو–سبتمبر) موسم الساحل. سيوة أحسن من أكتوبر لأبريل لأن الحرارة أقل.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'new-valley',
    name: 'الوادي الجديد',
    hero: 'assets/heroes/wide/desert.webp',
    title: 'الوادي الجديد: واحات وصحرا مفتوحة',
    intro: 'الوادي الجديد أكبر محافظات مصر مساحة وأقلها زحمة. فيه واحات الخارجة والداخلة والفرافرة، ومعبد هيبس، ومحمية الصحراء البيضاء اللي تكويناتها الطباشيرية بتبان زي جبل تلج.',
    highlights: ['Q4115642', 'Q12244492', 'Q2556953', 'Q1015386', 'Q647638', 'Q14300376'],
    arrive: 'الطريق من أسيوط أو المنيا للخارجة طويل بس مستقيم، وفي مطار صغير للخارجة. التنقل بين الواحات بالعربية.',
    when: 'من أكتوبر لأبريل، والليل في الصحرا بارد. الصيف حرارته عالية جدًا.',
    trips: ['trips.html#d5']
  },
  {
    slug: 'minya',
    name: 'المنيا',
    hero: 'assets/heroes/wide/minya.webp',
    title: 'المنيا: عاصمة أخناتون ومقابر منقورة في الجبل',
    intro: 'المنيا فيها حاجة مش موجودة في مكان تاني بنفس الشكل: تل العمارنة، المدينة اللي بناها أخناتون لما نقل عاصمته بعيد عن طيبة، ومقابر بني حسن المنقورة في الجبل على الضفة الشرقية. ومعاهم آثار يونانية ورومانية زي أوكسيرينخوس وأنتينوبوليس، ودير أبو فانا اللي لسه شغال لحد النهارده.',
    highlights: ['Q5736', 'Q817286', 'Q622640', 'Q124281', 'Q378253', 'Q11256333'],
    arrive: 'المنيا على الطريق الصحراوي الغربي جنوب القاهرة، وفي قطارات من القاهرة. تل العمارنة ومقابر بني حسن الاتنين على شريط واحد جنوب المدينة، فتقدر تعملهم في يوم واحد بعربية.',
    when: 'من أكتوبر لأبريل الجو معقول للمشي في الجبل. الصيف حر، والمقابر جوه الجبل بتبقى أبرد من برّا.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'sohag',
    name: 'سوهاج',
    hero: 'assets/heroes/wide/sohag.webp',
    title: 'سوهاج: أبيدوس، أقدس مكان في مصر القديمة',
    intro: 'أبيدوس في سوهاج مش مكان عادي. المصريين القدماء كانوا بيعتبروها مقر أوزيريس، وكانوا بيروحوها حج. معبد سيتي الأول فيها فيه قايمة الملوك منقوشة على الحيطة، وجنبه الأوزيريون اللي المية الأرضية بتغرق أرضه. وفي نفس المحافظة ديرين قبطيين قدام بعض: الأبيض والأحمر.',
    highlights: ['Q192268', 'Q2033435', 'Q202661', 'Q7304611', 'Q749187', 'Q61685729'],
    arrive: 'سوهاج على النيل في الصعيد، وفيها مطار وقطارات من القاهرة. أبيدوس قريبة من جرجا على الضفة الغربية، والديرين الأبيض والأحمر على الضفة الشرقية.',
    when: 'من أكتوبر لـمارس أحسن جو. الصيف حرارته عالية، فابدأ يومك بدري.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'qena',
    name: 'قنا',
    hero: 'assets/heroes/wide/qena.webp',
    title: 'قنا: دندرة، المعبد اللي سقفه لسه فيه لون',
    intro: 'معبد دندرة في قنا من أحسن المعابد المحفوظة في مصر. السقف فيه نقوش فلكية ووشوش وألوان لسه باينة، ومحمول على أعمدة بحتش. المحافظة فيها كمان قفط ونقادة وسومينو، وقصر الأمير يوسف كمال.',
    highlights: ['Q29019', 'Q935454', 'Q1479250', 'Q23952057', 'Q118640137', 'Q12204370'],
    arrive: 'قنا على النيل شمال الأقصر، ودندرة على الضفة التانية من النيل قصاد المدينة. القطار من القاهرة للأقصر بيعدّي على قنا، وأقرب مطار هو مطار الأقصر.',
    when: 'من أكتوبر لأبريل. المعبد مفتوح بالنهار، وبيبقى هادي في الصبح بدري.',
    trips: ['trips.html#d5', 'trips.html#d7']
  },
  {
    slug: 'beheira',
    name: 'البحيرة',
    hero: 'assets/heroes/wide/beheira.webp',
    title: 'البحيرة: رشيد وأديرة وادي النطرون',
    intro: 'البحيرة بتجمع حاجتين مختلفين. رشيد على مصب النيل: مدينة فيها بيوت قديمة بطراز خاص ومسجد العباسي اللي مناره باين من بعيد. ووادي النطرون في الصحرا: أديرة قبطية قديمة لسه شغالة زي دير الأنبا مقار ودير البراموس. وفي المحافظة كمان مواقع من أقدم فترات الزراعة في مصر.',
    highlights: ['Q109255932', 'Q45108397', 'Q3320218', 'Q4120046', 'Q1885762', 'Q12242807'],
    arrive: 'دمنهور عاصمة المحافظة وعلى الطريق بين القاهرة والإسكندرية. رشيد على ساحل البحر المتوسط عند مصب النيل، ووادي النطرون على الطريق الصحراوي بين القاهرة والإسكندرية.',
    when: 'من نوفمبر لأبريل الجو حلو. الصيف حر ورطب على الساحل.',
    trips: ['trips.html#d3', 'trips.html#d5']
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
  const names = gov.govs || [gov.name];
  const all = PLACES.filter(function (p) { return names.indexOf(p.gov) !== -1; });
  const placesGov = names[0];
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
    + '    <p class="eyebrow">' + (gov.eyebrow || ('محافظة ' + gov.name)) + '</p>\n'
    + '    <h1>' + gov.title + '</h1>\n'
    + '    <p>' + gov.intro + '</p>\n'
    + '  </div>\n</section>\n\n'
    + '<main class="wrap trip-wrap">\n'
    + '  <section>\n'
    + '    <div class="trip-doc-head"><p class="kicker">أهم اللي تشوفه</p><h2>ستة أماكن تبدأ بيها</h2></div>\n'
    + '    <div class="gov-grid">\n      ' + picked.map(card).join('\n      ') + '\n    </div>\n'
    + '    <p class="check-count">في ' + gov.name + ' ' + arabicNumber(all.length) + ' معلم موثق على الموقع. <a href="../places.html?gov=' + encodeURIComponent(placesGov) + '">شوف القايمة كلها</a>.</p>\n'
    + '  </section>\n\n'
    + '  <section class="gov-info">\n'
    + '    <div><h3>إزاي توصل</h3><p>' + gov.arrive + '</p></div>\n'
    + '    <div><h3>امتى تروح</h3><p>' + gov.when + '</p></div>\n'
    + '  </section>\n\n'
    + '  <div class="trip-actions">\n      ' + tripLinks + '\n      <a class="btn btn-line dark" href="../places.html?gov=' + encodeURIComponent(placesGov) + '">كل معالم ' + gov.name + '</a>\n  </div>\n'
    + '  <section class="gov-links">\n'
    + '    <p class="kicker">محافظات تانية</p>\n'
    + '    <div class="gov-chips">' + GOVS.filter(function (g) { return g.slug !== gov.slug; })
          .map(function (g) { return '<a href="' + g.slug + '.html">' + g.name + '</a>'; }).join('') + '</div>\n'
    + '  </section>\n'
    + '</main>\n\n'
    + siteFooter.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
    + '<nav class="mobile-bar" aria-label="اختصارات">\n  <a class="primary" href="../trips.html#d3">ابنِ خطتك</a>\n  <a href="../places.html">كل المعالم</a>\n</nav>\n'
    + '</body>\n</html>\n';

  fs.writeFileSync('gov/' + gov.slug + '.html', html);
  made++;
  console.log(gov.name, '→ gov/' + gov.slug + '.html', '· معالم:', all.length, '· مختار:', picked.length);
});
console.log('صفحات محافظات:', made);

// ---------- صفحة فهرس: كل المحافظات في مكان واحد ----------
const indexCards = GOVS.map(function (gov) {
  const names = gov.govs || [gov.name];
  const count = PLACES.filter(function (p) { return names.indexOf(p.gov) !== -1; }).length;
  return '<a class="gov-index-card" href="' + gov.slug + '.html">'
    + '<img src="../assets/heroes/gov-card/' + gov.slug + '.webp" alt="' + gov.name + '" loading="lazy" decoding="async" width="480" height="320">'
    + '<span class="gov-index-body"><h3>' + gov.name + '</h3>'
    + '<span>' + arabicNumber(count) + ' معلم موثق</span></span></a>';
}).join('\n      ');

const indexHtml = '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n'
  + '  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n'
  + '  <title>محافظات مصر · مصر ٣٦٠</title>\n'
  + '  <meta name="description" content="صفحة لكل محافظة مصرية فيها أهم المعالم بالصور، وإزاي توصل، وامتى تزور.">\n'
  + '  <link rel="icon" href="../assets/icons/icon-192.png">\n'
  + '  <link rel="preload" as="font" type="font/woff2" href="../assets/fonts/Amiri-700-arabic.woff2" crossorigin>\n'
  + '  <link rel="stylesheet" href="../css/fonts.css">\n'
  + '  <link rel="stylesheet" href="../css/site.css">\n'
  + '  <link rel="stylesheet" href="../css/trips.css">\n'
  + '  <link rel="stylesheet" href="../css/gov.css">\n'
  + '</head>\n<body>\n\n'
  + siteHeader.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
  + '<section class="trip-hero plain">\n  <div class="wrap">\n'
  + '    <p class="eyebrow">خريطة الوجهات</p>\n'
  + '    <h1>مصر مش محافظة واحدة.</h1>\n'
  + '    <p>من سينا لأسوان، ومن البحر المتوسط للوادي الجديد. كل محافظة ليها صفحة فيها أهم معالمها بالصور، وإزاي توصل، وامتى تزور. اختار اللي يناسبك وابدأ منها.</p>\n'
  + '  </div>\n</section>\n\n'
  + '<main class="wrap trip-wrap">\n  <section>\n'
  + '    <div class="gov-index-grid">\n      ' + indexCards + '\n    </div>\n'
  + '    <p class="check-count">بندّي تفاصيل أكتر لكل معلم على حدة في <a href="../places.html">قايمة المعالم</a>، ولو مش عارف تبدأ منين شوف <a href="../trips.html">الرحلات الجاهزة</a>.</p>\n'
  + '  </section>\n</main>\n\n'
  + siteFooter.replace(/href="(?!http|#|\.\.)/g, 'href="../') + '\n\n'
  + '<nav class="mobile-bar" aria-label="اختصارات">\n  <a class="primary" href="../trips.html#d3">ابنِ خطتك</a>\n  <a href="../places.html">كل المعالم</a>\n</nav>\n'
  + '</body>\n</html>\n';

fs.writeFileSync('gov/index.html', indexHtml);
console.log('فهرس المحافظات → gov/index.html');
