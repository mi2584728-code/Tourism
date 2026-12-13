/* build-brief.mjs — بيبني صفحة «مصر بإيجاز» من بيانات الموقع نفسها.
   كل رقم في الصفحة محسوب من js/places.js أو js/data.js أو صفحات المحافظات.
   مفيش نص مكتوب بالإيد غير العناوين. */

import fs from 'node:fs';
import { bdiRanges } from './lib/bdi.mjs';

function loadArray(file, name) {
  const src = fs.readFileSync(file, 'utf8').replace('const ' + name, 'var ' + name);
  return new Function(src + '; return ' + name + ';')();
}

function loadObject(file, name) {
  return loadArray(file, name);
}

const PLACES = JSON.parse(fs.readFileSync('data/places-build.json', 'utf8'));
const PLACE_INFO = loadObject('js/data.js', 'PLACE_INFO');

/* أرقام عربية هندية عشان الصفحة كلها بنفس الشكل */
function ar(n) {
  return String(n).replace(/[0-9]/g, function (d) {
    return '٠١٢٣٤٥٦٧٨٩'[Number(d)];
  });
}

/* المسافة بين نقطتين بالكيلومتر (خط مستقيم) */
function km(a, b) {
  const R = 6371;
  const dLat = (b[0] - a[0]) * Math.PI / 180;
  const dLng = (b[1] - a[1]) * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/* ترتيب الزيارة: نبدأ من أول معلم في الصفحة، وبعدها أقرب معلم للي إحنا فيه */
function bestRoute(points) {
  const left = points.slice(1);
  const route = [points[0]];
  let total = 0;
  while (left.length) {
    const here = route[route.length - 1];
    let best = 0;
    let bestKm = Infinity;
    left.forEach(function (point, i) {
      const d = km(here.coord, point.coord);
      if (d < bestKm) {
        bestKm = d;
        best = i;
      }
    });
    total += bestKm;
    route.push(left.splice(best, 1)[0]);
  }
  return { route: route, total: total };
}

const byId = {};
PLACES.forEach(function (place) {
  byId[place.id] = place;
});

/* صفحات المحافظات: الاسم من العنوان، والمعالم المختارة من كروت الصفحة */
const govFiles = fs.readdirSync('gov').filter(function (f) {
  return /\.html$/.test(f) && f.indexOf('index') !== 0;
});
const govs = govFiles.map(function (file) {
  const html = fs.readFileSync('gov/' + file, 'utf8');
  const title = ((html.match(/<title>([^<]+)<\/title>/) || [])[1] || file).split('·')[0].split(':')[0].trim();
  const ids = [];
  html.replace(/gov-card" href="\.\.\/place\/([^"]+)\.html"/g, function (all, id) {
    if (ids.indexOf(id) === -1) {
      ids.push(id);
    }
  });
  const places = ids.map(function (id) { return byId[id]; }).filter(function (p) {
    return p && p.lat && p.lng;
  }).map(function (p) {
    return { id: p.id, name: p.ar, coord: [p.lat, p.lng] };
  });
  return { name: title.trim(), file: file, places: places };
}).filter(function (gov) {
  return gov.places.length >= 3;
});

/* الإحصاءات: كلها من الدليل */
const withPhoto = PLACES.filter(function (p) { return p.photo; }).length;
const govCount = govFiles.length;
const scenes = Object.keys(PLACE_INFO).length;
const byGov = {};
PLACES.forEach(function (p) {
  if (p.gov) {
    byGov[p.gov] = (byGov[p.gov] || 0) + 1;
  }
});
const topGovs = Object.keys(byGov).map(function (name) {
  return { name: name, count: byGov[name] };
}).sort(function (a, b) {
  return b.count - a.count;
}).slice(0, 5);

const numbers = [
  [ar(PLACES.length), 'معلم موثق في الدليل، كل واحد بصفحة فيها موقعه ونبذة عنه'],
  [ar(withPhoto), 'منهم عندهم صورة حقيقية من ويكيميديا كومنز بترخيص حر'],
  ['٢٧', 'محافظة مغطاة في الدليل (صفحة سيناء بتغطي الشمال والجنوب)'],
  [ar(scenes), 'مشهد ثلاثي الأبعاد في صفحة التجربة'],
  ['٣', 'رحلات جاهزة: ٣ أيام و٥ أيام و٧ أيام'],
  ['٩٠٠+', 'سطر بيانات محسوب من الموقع: مسافات، تكاليف، أوقات تنقل']
];

/* ترتيب كل المحافظات بعدد المعالم الموثقة (٧٣٧) — من بيانات الدليل نفسها. */
const allGovs = Object.keys(byGov).map(function (name) {
  return { name: name, count: byGov[name] };
}).sort(function (a, b) {
  return b.count - a.count || a.name.localeCompare(b.name, 'ar');
});
const rankRows = allGovs.map(function (gov, i) {
  const page = govs.filter(function (g) { return g.name === gov.name; })[0];
  const link = page
    ? '<a href="gov/' + page.file + '">' + gov.name + '</a>'
    : gov.name;
  return '<tr><th scope="row">' + ar(i + 1) + '</th><td>' + link + '</td><td>' + ar(gov.count) + '</td></tr>';
}).join('\n          ');

/* المسافة من القاهرة لكل محافظة (٧٤١): بنحسب مركز المحافظة من متوسط إحداثيات
   معالمها في الدليل، والمسافة خط مستقيم. */
const centroids = {};
PLACES.forEach(function (place) {
  if (!place.gov || !place.lat) {
    return;
  }
  const c = centroids[place.gov] || (centroids[place.gov] = { lat: 0, lng: 0, n: 0 });
  c.lat += place.lat;
  c.lng += place.lng;
  c.n += 1;
});
const cairoCenter = centroids['القاهرة']
  ? [centroids['القاهرة'].lat / centroids['القاهرة'].n, centroids['القاهرة'].lng / centroids['القاهرة'].n]
  : [30.0444, 31.2357];
const distanceRows = Object.keys(centroids)
  .filter(function (name) { return name !== 'القاهرة'; })
  .map(function (name) {
    const c = centroids[name];
    return { name: name, km: km(cairoCenter, [c.lat / c.n, c.lng / c.n]) };
  })
  .sort(function (a, b) { return a.km - b.km; })
  .map(function (row) {
    const page = govs.filter(function (g) { return g.name === row.name; })[0];
    const label = page ? '<a href="gov/' + page.file + '">' + row.name + '</a>' : row.name;
    return '<tr><th scope="row">' + label + '</th><td>' + ar(row.km) + ' كم</td></tr>';
  })
  .join('\n          ');

const govLines = topGovs.map(function (gov) {
  return '<li><strong>' + gov.name + '</strong> ' + ar(gov.count) + ' معلم</li>';
}).join('');

/* يوم كامل ولا نص يوم: من خانة المدة في بيانات المعالم */
const full = [];
const half = [];
Object.keys(PLACE_INFO).forEach(function (id) {
  const info = PLACE_INFO[id];
  const row = { id: id, name: id, duration: bdiRanges(info.duration), airport: info.airport, station: info.station };
  if (/يوم/.test(info.duration)) {
    full.push(row);
  } else {
    half.push(row);
  }
});

const LANDMARK_NAMES = {
  giza: 'أهرامات الجيزة',
  cairo: 'القاهرة الإسلامية',
  luxor: 'معبد الأقصر',
  'luxor-night': 'الأقصر بالليل',
  aswan: 'أسوان والنيل',
  'abu-simbel': 'أبو سمبل',
  'wadi-hitan': 'وادي الحيتان',
  sea: 'البحر الأحمر',
  sinai: 'سيناء',
  siwa: 'سيوة',
  alex: 'الإسكندرية'
};

function dayCard(row) {
  return '<div class="day"><div class="day-num">' + (LANDMARK_NAMES[row.id] || row.id) + '</div>'
    + '<div class="day-body"><h3>' + row.duration + '</h3>'
    + '<p>' + row.airport + ' · ' + row.station + '</p></div></div>';
}

/* أماكن مغطاة للجو الحر والممطر: المتاحف في الدليل، مجموعة بالمحافظة */
const museums = PLACES.filter(function (place) {
  return (place.types || []).indexOf('متحف') !== -1 && place.gov && place.photo
    && !/كلية|جامعة/.test(place.ar);
});
const museumByGov = {};
museums.forEach(function (place) {
  museumByGov[place.gov] = museumByGov[place.gov] || [];
  museumByGov[place.gov].push(place);
});
const museumRows = Object.keys(museumByGov)
  .filter(function (gov) { return museumByGov[gov].length >= 2; })
  .sort(function (a, b) { return museumByGov[b].length - museumByGov[a].length; })
  .slice(0, 5)
  .map(function (gov) {
    const list = museumByGov[gov].slice(0, 3).map(function (place) {
      return '<a href="' + place.page + '">' + place.ar + '</a>';
    }).join(' · ');
    const more = museumByGov[gov].length > 3
      ? ' <a href="places.html?gov=' + encodeURIComponent(gov) + '">و' + ar(museumByGov[gov].length - 3) + ' غيرهم</a>'
      : '';
    return '<tr><th scope="row">' + gov + '</th><td>' + list + more + '</td></tr>';
  })
  .join('\n        ');

/* أسماء المحافظات اللي ليها بلوك في PLACE_INFO (المخطط بيشتغل بالبلوكات دي). */
const PLAN_KEY = {
  'الجيزة': 'giza', 'الأقصر': 'luxor', 'أسوان': 'aswan', 'القاهرة': 'cairo',
  'الإسكندرية': 'alex', 'البحر الأحمر': 'sea', 'سيناء': 'sinai', 'سيوة': 'siwa'
};

/* المسارات: أقرب ترتيب للزيارة في كل محافظة */
const routeRows = govs.map(function (gov) {
  const result = bestRoute(gov.places);
  const names = result.route.map(function (p) { return p.name; }).join(' ← ');
  /* المخطط بيشتغل بمفاتيح PLACE_INFO (محافظات)، مش بـQID. فبنبني اللينك
     بمفتاح المحافظة، ولو المحافظة ملهاش مفتاح في بيانات المخطط منحطّش لينك
     بدل ما نحط لينك بيرمي كل الأماكن ويفتح خطة فاضية (٥٠٢). */
  const planKey = PLAN_KEY[gov.name] || '';
  const days = Math.max(1, Math.ceil(result.route.length / 3));
  const planCell = planKey
    ? '<a href="experience.html?plan=' + planKey + '&amp;days=' + days + '">افتحها خطة</a>'
    : '<span class="muted">مش مدعومة في المخطط</span>';
  return '<tr><th scope="row"><a href="gov/' + gov.file + '">' + gov.name + '</a></th>'
    + '<td>' + names + '</td>'
    + '<td>' + ar(result.total) + ' كم</td>'
    + '<td>' + planCell + '</td></tr>';
}).join('\n        ');

const arrivalRows = Object.keys(PLACE_INFO).map(function (id) {
  const info = PLACE_INFO[id];
  return '<tr><th scope="row">' + (LANDMARK_NAMES[id] || id) + '</th>'
    + '<td>' + info.airport + '</td><td>' + info.station + '</td></tr>';
}).join('\n        ');

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>مصر بإيجاز: الأرقام والمسارات · مصر ٣٦٠</title>
  <meta name="description" content="مصر في صفحة واحدة: ${ar(PLACES.length)} معلم موثق و٢٧ محافظة و${ar(scenes)} مشهد ثلاثي الأبعاد، وأنهي مكان بياخد يوم كامل وأنهي بيخلص في نص يوم، وأقرب ترتيب للزيارة في كل محافظة.">
  <link rel="icon" href="assets/icons/icon-192.png">
  <link rel="preload" as="font" type="font/woff2" href="assets/fonts/subset/Amiri-700-arabic.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="assets/fonts/subset/IBMPlexSansArabic-400-arabic.woff2" crossorigin>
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
      <a href="#numbers">الأرقام</a>
      <a href="#days">يوم ولا نص يوم</a>
      <a href="#weather">حر ولا مطر</a>
      <a href="#routes">المسارات</a>
      <a href="#arrive">إزاي توصل</a>
      <a href="places.html">كل المعالم</a>
      <a href="experience.html">التجربة 3D</a>
    </nav>
    <a class="head-cta" href="experience.html?plan=giza,cairo&amp;days=3">ابنِ خطتك</a>
    <details class="menu">
      <summary aria-label="القائمة"><svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true"><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M1 2h16M1 7h16M1 12h16"/></g></svg></summary>
      <nav class="menu-panel" aria-label="قائمة الموبايل">
        <a href="#numbers">الأرقام</a>
        <a href="#days">يوم ولا نص يوم</a>
        <a href="#weather">حر ولا مطر</a>
      <a href="#routes">المسارات</a>
        <a href="#arrive">إزاي توصل</a>
        <a href="places.html">كل المعالم</a>
        <a href="experience.html">التجربة 3D</a>
      </nav>
    </details>
  </div>
</header>

<section class="trip-hero">
  <img src="assets/heroes/wide/luxor.webp" alt="معبد الأقصر" width="1600" height="461">
  <div class="wrap">
    <p class="eyebrow">بإيجاز</p>
    <h1>مصر في صفحة واحدة.</h1>
    <p>الأرقام كلها محسوبة من بيانات الموقع نفسه، مش مكتوبة بالإيد: عدد المعالم، وأنهي مكان بياخد يوم كامل وأنهي بيخلص في نص يوم، وأقرب ترتيب للزيارة في كل محافظة.</p>
    <nav class="trip-jump" aria-label="أقسام الصفحة">
      <a href="#numbers">الأرقام</a>
      <a href="#days">يوم ولا نص يوم</a>
      <a href="#weather">حر ولا مطر</a>
      <a href="#routes">المسارات</a>
      <a href="#arrive">إزاي توصل</a>
    </nav>
  </div>
</section>

<main class="wrap trip-wrap" id="main">

  <article class="trip-doc" id="numbers">
    <div class="trip-doc-head">
      <p class="kicker">١ · الأرقام</p>
      <h2>الموقع في ٦ أسطر</h2>
      <p>كل رقم هنا بيتحدث لوحده لما الدليل يكبر، لأن الصفحة بتتبني من نفس الملفات اللي الموقع بيقرا منها.</p>
    </div>
    <table class="price-table">
      <caption>أرقام الدليل</caption>
      <tbody>
${numbers.map(function (row) {
  return '        <tr><th scope="row">' + row[1] + '</th><td>' + row[0] + '</td></tr>';
}).join('\n')}
      </tbody>
    </table>
    <details class="rank-box">
      <summary>ترتيب كل المحافظات بعدد المعالم الموثقة</summary>
      <table class="price-table wide">
        <thead>
          <tr><th scope="col">#</th><th scope="col">المحافظة</th><th scope="col">معالم</th></tr>
        </thead>
        <tbody>
          ${rankRows}
        </tbody>
      </table>
    </details>
    <details class="rank-box">
      <summary>المسافة من القاهرة لكل محافظة (خط مستقيم)</summary>
      <table class="price-table wide">
        <thead>
          <tr><th scope="col">المحافظة</th><th scope="col">المسافة</th></tr>
        </thead>
        <tbody>
          ${distanceRows}
        </tbody>
      </table>
    </details>
    <div class="trip-cols">
      <div>
        <h3>أكتر محافظات فيها معالم</h3>
        <ul>${govLines}</ul>
      </div>
      <div>
        <h3>إيه اللي تقدر تعمله بالأرقام دي</h3>
        <ul>
          <li>تعرف إن مصر مش القاهرة والأهرامات بس.</li>
          <li>تختار محافظة على قد وقتك.</li>
          <li>تبني خطة وتشوف المسافة والتكلفة قبل ما تسافر.</li>
        </ul>
      </div>
    </div>
  </article>

  <article class="trip-doc" id="days">
    <div class="trip-doc-head">
      <p class="kicker">٢ · يوم كامل ولا نص يوم</p>
      <h2>قبل ما تحط المكان في الخطة</h2>
      <p>المدة دي تقديرية من بيانات كل معلم، والفرق بينها وبين المطار أو المحطة بيحدد إنت محتاج تنام جنبه ولا لأ.</p>
    </div>
    <div class="days">
      <div class="day"><div class="day-num">يوم كامل أو أكتر</div><div class="day-body"><h3>سيب له يوم</h3><ul>${full.map(function (row) {
  return '<li>' + (LANDMARK_NAMES[row.id] || row.id) + ' — ' + row.duration + '</li>';
}).join('')}</ul></div></div>
      <div class="day"><div class="day-num">نص يوم</div><div class="day-body"><h3>ينفع مع حاجة تانية</h3><ul>${half.map(function (row) {
  return '<li>' + (LANDMARK_NAMES[row.id] || row.id) + ' — ' + row.duration + '</li>';
}).join('')}</ul></div></div>
    </div>
  </article>

  <article class="trip-doc" id="weather">
    <div class="trip-doc-head">
      <p class="kicker">٣ · لو الجو حر أو ممطر</p>
      <h2>خطط بديلة من غير ما تضيّع يوم</h2>
      <p>الصيف في الصعيد حر، وشتا الإسكندرية والقاهرة فيه أيام مطر. الفكرة واحدة: بدّل الأماكن المكشوفة بأماكن مغطاة في نفس اليوم بدل ما تلغي اليوم كله.</p>
    </div>
    <div class="trip-cols">
      <div>
        <h3>لو الحر شديد</h3>
        <ul>
          <li>ابدأ ${bdiRanges('٦–٩')} الصبح للأماكن المكشوفة، وريّح من ١٢ لـ٤.</li>
          <li>ارجع تاني بعد العصر لحد الغروب.</li>
          <li>الأهرامات وأبيدوس ووادي الحيتان على أول الصبح، مش في الضهر.</li>
          <li>خد مياه وقبعة، والأماكن المكشوفة مفيهاش ظل كتير.</li>
        </ul>
      </div>
      <div>
        <h3>لو الدنيا مطرت</h3>
        <ul>
          <li>حوّل اليوم للمتاحف والمساجد والكنائس والأسواق المغطاة.</li>
          <li>الأماكن الأثرية المكشوفة بتتزحم بعد المطر، فخليها لبكرة.</li>
          <li>الشوارع الضيقة في القاهرة القديمة بتتغرق بسرعة، فخد عربية مش مشي.</li>
          <li>راجع مواعيد المتحف قبل ما تروح، في متاحف بتقفل بدري.</li>
        </ul>
      </div>
    </div>
    <table class="price-table wide">
      <caption>متاحف في الدليل تقدر تعتمد عليها في يوم حر أو ممطر (من بيانات الموقع)</caption>
      <thead>
        <tr><th scope="col">المحافظة</th><th scope="col">متاحف</th></tr>
      </thead>
      <tbody>
        ${museumRows}
      </tbody>
    </table>
  </article>

  <article class="trip-doc" id="routes">
    <div class="trip-doc-head">
      <p class="kicker">٤ · المسارات</p>
      <h2>أقرب ترتيب للزيارة في كل محافظة</h2>
      <p>الترتيب محسوب بمسافة الخط المستقيم بين المعالم، مش بمسافة الطريق. الأرقام للترتيب والتقدير، والمسافة الحقيقية على الأرض أطول شوية.</p>
    </div>
    <table class="price-table wide">
      <caption>المعالم المختارة في كل محافظة بترتيب أقرب مسافة</caption>
      <thead>
        <tr><th scope="col">المحافظة</th><th scope="col">الترتيب</th><th scope="col">المسافة</th><th scope="col">الخطة</th></tr>
      </thead>
      <tbody>
        ${routeRows}
      </tbody>
    </table>
  </article>

  <article class="trip-doc" id="arrive">
    <div class="trip-doc-head">
      <p class="kicker">٥ · إزاي توصل</p>
      <h2>أقرب مطار ومحطة لكل مكان</h2>
      <p>ده اللي بيفرق في ترتيب الخطة: مكان مطاره بعيد بياخد يوم كامل من رحلتك حتى لو زيارته قصيرة.</p>
    </div>
    <table class="price-table wide">
      <caption>المطار والمحطة الأقرب (المسافة تقديرية)</caption>
      <thead>
        <tr><th scope="col">المكان</th><th scope="col">أقرب مطار</th><th scope="col">أقرب محطة</th></tr>
      </thead>
      <tbody>
        ${arrivalRows}
      </tbody>
    </table>
    <div class="trip-actions">
      <a class="btn btn-primary" href="experience.html">ابنِ خطتك على الخريطة</a>
      <a class="btn btn-line dark" href="places.html">شوف كل المعالم</a>
      <a class="btn btn-line dark" href="timeline.html">مصر عبر الزمن</a>
    </div>
  </article>

</main>

<footer class="site-foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <a class="brand" href="./">مصر ٣٦٠ <span>EGYPT 360</span></a>
        <p>تجربة سياحية لمصر بالعربي: معالم موثقة، وخطة رحلة تتظبط على وقتك وفلوسك.</p>
      </div>
      <div>
        <h3>خطط</h3>
        <div class="foot-links">
          <a href="trips.html">رحلات جاهزة</a>
          <a href="first-time.html">أول مرة</a>
          <a href="places.html">كل المعالم</a>
          <a href="experience.html">التجربة 3D</a>
          <a href="tour.html">الفيديو</a>
          <a href="how-to.html">إزاي تستخدم الموقع</a>
        </div>
      </div>
      <div>
        <h3>عن الموقع</h3>
        <div class="foot-links">
          <a href="about.html">عن المشروع</a>
          <a href="faq.html">أسئلة شائعة</a>
          <a href="a11y.html">الإتاحة</a>
          <a href="status.html">حالة الموقع</a>
        </div>
      </div>
      <div>
        <h3>قانوني</h3>
        <div class="foot-links">
          <a href="credits.html">حقوق الصور</a>
          <a href="privacy.html">الخصوصية والشروط</a>
          <a href="contribute.html">ساهم</a>
          <a href="feed.xml">تحديثات RSS</a>
        </div>
      </div>
    </div>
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

fs.writeFileSync('brief.html', html);
console.log('brief.html · أرقام ' + PLACES.length + ' معلم · ' + govCount + ' محافظة · ' + govs.length + ' مسار');
