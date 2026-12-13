/* بيبني ملف المعالم اللي الموقع بيقراه (js/places.js) وصفحة لكل معلم،
   من البيانات الخام اللي جت من Wikidata وWikimedia Commons. */
import fs from 'node:fs';
import { bdiRanges, isolateRanges } from './lib/bdi.mjs';

const places = JSON.parse(fs.readFileSync('data/raw/places-merged.json', 'utf8'));
// معالم محددة اتجابت لوحدها (scripts/fetch-extra.mjs) وبنضيفها للقايمة الكبيرة.
if (fs.existsSync('data/raw/places-extra.json')) {
  const extra = JSON.parse(fs.readFileSync('data/raw/places-extra.json', 'utf8'));
  const have = new Set(places.map(function (p) { return p.id; }));
  extra.forEach(function (p) { if (!have.has(p.id)) { places.push(p); } });
}
const photoMeta = fs.existsSync('data/raw/photo-meta.json')
  ? JSON.parse(fs.readFileSync('data/raw/photo-meta.json', 'utf8'))
  : {};
const extracts = fs.existsSync('data/raw/extracts.json')
  ? JSON.parse(fs.readFileSync('data/raw/extracts.json', 'utf8'))
  : {};

const GOVERNORATES = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'البحر الأحمر', 'البحيرة', 'الفيوم',
  'الغربية', 'الإسماعيلية', 'المنوفية', 'المنيا', 'القليوبية', 'الوادي الجديد',
  'الشرقية', 'سوهاج', 'جنوب سيناء', 'شمال سيناء', 'كفر الشيخ', 'مطروح', 'الأقصر',
  'قنا', 'أسوان', 'أسيوط', 'بني سويف', 'بورسعيد', 'دمياط', 'السويس'
];

const MARKAZ = {
  'القرنة': 'الأقصر', 'أرمنت': 'الأقصر', 'إسنا': 'الأقصر', 'البيبان': 'الأقصر',
  'حلوان': 'القاهرة', 'المعادي': 'القاهرة', 'مصر القديمة': 'القاهرة',
  'الواحات': 'الوادي الجديد', 'الداخلة': 'الوادي الجديد', 'الخارجة': 'الوادي الجديد',
  'أبو سمبل': 'أسوان', 'النوبة': 'أسوان', 'إدفو': 'أسوان', 'كوم أمبو': 'أسوان'
};

/* نصوص أجنبية جوه قوس (يوناني، قبطي، لاتيني) بتقلب اتجاه العربي حواليها،
   فبنعزلها بـbdi على صفحة المكان، وبنشيلها من كارت القايمة. */
const FOREIGN = /\(([^()]*[\u0370-\u03FF\u2C80-\u2CFF\u0041-\u024F][^()]*)\)/g;

function isolateForeign(text) {
  return text.replace(FOREIGN, function (match, inner) {
    return '(<bdi>' + inner + '</bdi>)';
  });
}

/* أرقام لاتينية في نص عربي بتتكسر مع اتجاه السطر، فبنحوّلها عربي-هندي. */
function arabicDigits(text) {
  return text
    .replace(/[0-9]/g, function (digit) {
      return '٠١٢٣٤٥٦٧٨٩'[Number(digit)];
    })
    /* نطاق أرقام زي ٢٥٠٣-٢٥١٠ بيتقلب في العربي، فبنعزله LTR عشان الترتيب
       يفضل زي المصدر. */
    .replace(/[٠-٩]+(?:[-–][٠-٩]+)+/g, function (range) {
      return '<bdi dir="ltr">' + range + '</bdi>';
    });
}

/* نقاط ثلاث لاتينية بتتحول لعلامة الحذف «…» عشان تبان كحرف واحد — بس مش
   جوه لينك أو كود، لأن هناك النقاط ليها معنى تاني. */
function oneEllipsis(text) {
  return text.split(/(\s+)/).map(function (token) {
    if (/https?:\/\/|www\.|\/|\.(com|org|net|eg)\b/i.test(token)) {
      return token;
    }
    return token.replace(/\.{3,}/g, '…');
  }).join('');
}

/* علامات التنصيص اللاتينية بتتقلب «» زي باقي الموقع. */
function arabicQuotes(text) {
  return text.replace(/"([^"]+)"/g, '«$1»');
}

/* قطع النص عند آخر كلمة كاملة بدل ما يقطع كلمة نصها. */
function clampWords(text, limit) {
  if (text.length <= limit) {
    return text;
  }
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(' ');
  return (space > 40 ? cut.slice(0, space) : cut).replace(/[،.؛:]$/, '') + '…';
}

function stripForeign(text) {
  return text.replace(FOREIGN, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([،.؛])/g, '$1')
    .trim();
}

function normalizeGovernorate(raw) {
  const text = raw || '';
  for (let i = 0; i < GOVERNORATES.length; i++) {
    if (text.indexOf(GOVERNORATES[i]) !== -1) {
      return GOVERNORATES[i];
    }
  }
  const markazKeys = Object.keys(MARKAZ);
  for (let i = 0; i < markazKeys.length; i++) {
    if (text.indexOf(markazKeys[i]) !== -1) {
      return MARKAZ[markazKeys[i]];
    }
  }
  return '';
}

const TYPE_MAP = {
  'متحف': 'متحف',
  'موقع أثري': 'أثري',
  'مقبرة': 'أثري',
  'معبد مصري': 'أثري',
  'هرم': 'أثري',
  'مسلة': 'أثري',
  'أطلال': 'أثري',
  'مسجد': 'ديني',
  'كنيسة': 'ديني',
  'دير': 'ديني',
  'قلعة': 'تحصين',
  'حصن': 'تحصين',
  'قصر': 'قصر',
  'واحة': 'طبيعة',
  'محمية طبيعية': 'طبيعة',
  'شط': 'طبيعة',
  'عين ساخنة': 'طبيعة',
  'كهف': 'طبيعة',
  'نصب تذكاري': 'نصب',
  'فنار': 'نصب',
  'معلم سياحي': 'معلم',
  'موقع تراث عالمي': 'تراث'
};




/* ملاحظات مشتقة من نوع المكان (٢٢٥–٢٢٧) + تاريخ آخر تحديث (٢٣٩). */
const DATA_REVIEW = 'ديسمبر ٢٠٢٦';

function photoTimeFor(types, gov) {
  if (types.indexOf('ديني') !== -1) {
    return 'وقت الغروب أو أول الليل، الإضاءة بتطلع تفاصيل النقوش.';
  }
  if (UPPER.indexOf(gov) !== -1) {
    return bdiRanges('أول الصبح (٦–٨) أو قبل الغروب بساعة، الشمس في الضهر قوية.');
  }
  return 'قبل الغروب بساعة (الساعة الذهبية) أو أول الصبح.';
}

function dressFor(types) {
  if (types.indexOf('ديني') !== -1) {
    return 'كتف وركبة مغطيين، والستات بحجاب جوه المسجد أو الدير.';
  }
  if (types.indexOf('طبيعة') !== -1) {
    return 'هدوم خفيفة وقبعة، والجو بيبرد بعد الغروب.';
  }
  return 'هدوم مريحة وحذاء للمشي، والأرض ترابية في الأغلب.';
}

function safetyFor(types, gov) {
  if (types.indexOf('طبيعة') !== -1 && (RED_SEA.indexOf(gov) !== -1 || COASTAL.indexOf(gov) !== -1)) {
    return 'السباحة في الأماكن المسموح بيها بس، وخد بالك من التيار والشعب المرجانية.';
  }
  if (UPPER.indexOf(gov) !== -1) {
    return 'اشرب مية كتير في الصيف، وتجنّب المشي وقت الضهر.';
  }
  if (types.indexOf('أثري') !== -1 || types.indexOf('تحصين') !== -1) {
    return 'سلالم وأرض غير مستوية، خد بالك من الأطفال ومتطلعش على حواف.';
  }
  return 'مكان عادي، خد بالك من متعلقاتك في الزحمة.';
}

/* حكاية المكان: أول جملتين من نص المصدر، من غير أي تأليف (٢١٦). */
function storyFor(full) {
  if (!full) { return ''; }
  const parts = full.split(/(?<=[.!؟])\s+/);
  const story = parts.slice(0, 2).join(' ');
  return story.length > 340 ? story.slice(0, 337) + '…' : story;
}

/* الخط الزمني: بنطلّع الجمل اللي فيها سنة من نص المصدر ونرتّبها (٢١٧). */
function timelineFor(full) {
  if (!full) { return []; }
  const parts = full.split(/(?<=[.!؟])\s+/);
  const yearPattern = /(?<!\d)(1[0-9]{3}|20[0-2][0-9]|[2-9][0-9]{2})(?!\d)/;
  const seen = {};
  const rows = [];
  parts.forEach(function (sentence) {
    const match = sentence.match(yearPattern);
    if (!match) { return; }
    const year = match[1];
    if (seen[year]) { return; }
    seen[year] = true;
    const bc = sentence.indexOf('ق.م') !== -1 || sentence.indexOf('قبل الميلاد') !== -1;
    rows.push({
      year: year,
      sort: Number(year) * (bc ? -1 : 1),
      text: sentence.length > 140 ? sentence.slice(0, 137) + '…' : sentence
    });
  });
  rows.sort(function (a, b) { return a.sort - b.sort; });
  return rows.slice(0, 8);
}

/* ---- تقديرات مشتقة من النوع والمحافظة (٢١٨–٢٢٤) ----
   كلها تقديرات مبنية على قواعد واضحة، وبتتكتب في الصفحة بكلمة «تقديري». */

const COASTAL = ['الإسكندرية', 'مطروح', 'بورسعيد', 'دمياط', 'كفر الشيخ', 'البحيرة', 'شمال سيناء'];
const RED_SEA = ['البحر الأحمر', 'جنوب سيناء'];
const UPPER = ['الأقصر', 'أسوان', 'قنا', 'سوهاج', 'أسيوط', 'المنيا', 'بني سويف', 'الوادي الجديد'];

function seasonFor(gov) {
  if (UPPER.indexOf(gov) !== -1) {
    return 'من نوفمبر لِفبراير، لأن الصيف في الصعيد بيعدّي ٤٠ درجة.';
  }
  if (RED_SEA.indexOf(gov) !== -1) {
    return 'من أكتوبر لأبريل، جو جاف وشمس هادية والبحر دافي.';
  }
  if (COASTAL.indexOf(gov) !== -1) {
    return 'من مارس لمايو ومن سبتمبر لنوفمبر، البحر المتوسط بيكسر الحر.';
  }
  return 'من أكتوبر لأبريل، الشتا في مصر معتدل والمشي في النهار مريح.';
}

const VISIT_MINUTES = {
  'أثري': [90, 150],
  'متحف': [60, 120],
  'ديني': [30, 60],
  'طبيعة': [90, 180],
  'قصر': [45, 75],
  'تحصين': [45, 90],
  'نصب': [15, 30],
  'تراث': [60, 120],
  'معلم': [30, 60]
};

function visitFor(types) {
  const range = VISIT_MINUTES[types[0]] || [30, 60];
  return 'من ' + range[0] + ' لـ ' + range[1] + ' دقيقة، حسب ما هتقف قد إيه في كل جزء.';
}

function crowdFor(types, gov) {
  const busyGov = ['القاهرة', 'الجيزة', 'الأقصر', 'أسوان', 'البحر الأحمر'];
  if (types.indexOf('أثري') !== -1 && busyGov.indexOf(gov) !== -1) {
    return 'مزدحم في الموسم (من أكتوبر لأبريل)، أهدى بكتير أول الصبح.';
  }
  if (types.indexOf('متحف') !== -1 || types.indexOf('تراث') !== -1) {
    return 'متوسط، والزحمة بتزيد في أجازات المدارس.';
  }
  return 'هادي في أغلب الأوقات.';
}

function accessFor(types) {
  if (types.indexOf('متحف') !== -1) {
    return 'مناسب غالبًا للكرسي المتحرك وكبار السن، اتأكد من المصعد قبل ما تروح.';
  }
  if (types.indexOf('أثري') !== -1 || types.indexOf('تحصين') !== -1) {
    return 'جزئيًا: أرض ترابية وسلالم، الكرسي المتحرك محتاج مرافق.';
  }
  if (types.indexOf('طبيعة') !== -1) {
    return 'صعب: المشي على رمل أو جبل، مش مناسب للكرسي المتحرك.';
  }
  return 'الدخول مستوي في الأغلب.';
}

function kidsFor(types) {
  if (types.indexOf('طبيعة') !== -1 || types.indexOf('متحف') !== -1) {
    return 'مناسب للأطفال، وفيه حاجات تشدّهم.';
  }
  if (types.indexOf('أثري') !== -1) {
    return 'ينفع من سن ٨ سنين، الأصغر بيملّ بسرعة.';
  }
  if (types.indexOf('ديني') !== -1) {
    return 'مسموح، بس المكان للصلاة والهدوء.';
  }
  return 'مناسب لعائلة صغيرة.';
}

const OCCASIONS = {
  'أثري': 'تاريخية',
  'متحف': 'تاريخية',
  'قصر': 'تاريخية',
  'تحصين': 'تاريخية',
  'طبيعة': 'طبيعة',
  'ديني': 'دينية',
  'نصب': 'تصوير',
  'تراث': 'عائلية',
  'معلم': 'عائلية'
};

function occasionsFor(types) {
  const tags = [];
  types.forEach(function (type) {
    const tag = OCCASIONS[type];
    if (tag && tags.indexOf(tag) === -1) { tags.push(tag); }
  });
  if (types.indexOf('متحف') !== -1 || types.indexOf('طبيعة') !== -1) { tags.push('عائلية'); }
  return tags;
}

/* المسافة بين نقطتين بالكيلومتر (نفس معادلة haversine المستخدمة في plan.js). */
function distanceKm(a, b) {
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

function nearbyFor(place, all) {
  const found = [];
  all.forEach(function (other) {
    if (other.id === place.id) { return; }
    const km = distanceKm(place, other);
    if (km <= 25) { found.push({ place: other, km: km }); }
  });
  found.sort(function (a, b) { return a.km - b.km; });
  return found.slice(0, 5);
}

/* معالم مصرية أصلها في مصر ومكانها الحالي بره البلد (متحف أو موقع اتنقل).
   بنقول للزائر هي فين بدل ما نشيل الصفحة. */
/* معالم اتوسمت غلط على ويكيداتا ومش سياحية (٨٤٧): بنسيب صفحتها للمراجعة،
   بس مش بنرشّحها في أي مكان على الموقع. القايمة في data/raw/low-tourism.json. */
const LOW_TOURISM = {};
if (fs.existsSync('data/raw/low-tourism.json')) {
  JSON.parse(fs.readFileSync('data/raw/low-tourism.json', 'utf8')).forEach(function (row) {
    LOW_TOURISM[row.id] = row.reason;
  });
}

const ABROAD = {
  Q1188062: 'المتحف البريطاني في لندن',
  Q1140249: 'مدينة مدريد في إسبانيا',
  Q496002: 'شمال السودان',
  Q1485667: 'شمال السودان قرب وادي حلفا'
};

const list = [];
places.forEach(function (place) {
  const gov = normalizeGovernorate(place.governorate);
  const meta = photoMeta[place.id] || null;
  const hasPhoto = meta && fs.existsSync('assets/places/' + place.id + '.jpg');
  const types = [];
  place.types.forEach(function (type) {
    const mapped = TYPE_MAP[type];
    if (mapped && types.indexOf(mapped) === -1) {
      types.push(mapped);
    }
  });
  /* حدود مصر: أي إحداثي بره البلد غالبًا قطعة اتنقلت لمتحف بره مصر (٨٤٣)،
     فبنعلّمها وما بنحطهاش على خريطة الموقع ولا في الخطة. */
  const outside = !(place.coord[0] >= 22 && place.coord[0] <= 31.7 &&
    place.coord[1] >= 24.6 && place.coord[1] <= 36.9);
  list.push({
    outside: outside,
    lowTourism: !!LOW_TOURISM[place.id],
    id: place.id,
    ar: place.nameAr || place.nameEn,
    en: place.nameEn || place.nameAr,
    gov: gov,
    types: types.length ? types : ['معلم'],
    lat: place.coord[0],
    lng: place.coord[1],
    photo: hasPhoto ? 'assets/places/' + place.id + '.jpg' : '',
    license: meta ? meta.license : '',
    artist: meta ? meta.artist : '',
    page: 'place/' + place.id + '.html',
    occ: occasionsFor(types.length ? types : ['معلم']),
    /* الأقواس الأول وبعدها الأرقام، عشان دالة الأرقام بتحط وسم bdi فيه
       علامات تنصيص ما تتقلبش لـ«». */
    /* الكارت بيوري ٩٠ حرف، فـ١٢٠ في الملف كفاية وبتوفّر نحو ٤٥ ك.ب من
       ملف القايمة اللي بيتحمّل على الموبايل. */
    desc: clampWords(arabicDigits(arabicQuotes(oneEllipsis(stripForeign(extracts[place.id] || '')))), 120),
    full: arabicDigits(arabicQuotes(oneEllipsis(isolateForeign(extracts[place.id] || ''))))
  });
});

list.sort(function (a, b) {
  if (!!b.photo !== !!a.photo) { return b.photo ? 1 : -1; }
  return a.gov.localeCompare(b.gov, 'ar') || a.ar.localeCompare(b.ar, 'ar');
});

fs.mkdirSync('js', { recursive: true });
const header = '/* places.js — مولّد آليًا من scripts/build-places.mjs. متعدلش الملف ده بإيدك. */\n';
/* البيانات نفسها بقت ملف JSON بيتحمّل بعد أول رسم، عشان صفحة القايمة تفضل
   خفيفة على الموبايل. js/places.js بقى محمّل صغير بيجيب الملف ويشغّل الواجهة. */
fs.mkdirSync('data', { recursive: true });
/* ملف البناء فيه كل حاجة (ومنه النص الكامل) للسكربتات التانية، وملف
   القايمة أخف عشان المتصفح. */
fs.writeFileSync('data/places-build.json', JSON.stringify(list));

/* النص الكامل بيتحط في صفحة المكان نفسه، فمش محتاجينه في ملف القايمة. */
fs.writeFileSync('data/places.json', JSON.stringify(list.map(function (place) {
  const copy = Object.assign({}, place);
  delete copy.full;
  return copy;
})));

const loader = header +
  '/* بيقرا بيانات المعالم من data/places.json بعد أول رسم للصفحة، وبعدين\n' +
  '   بيشغّل واجهة القايمة. البيانات مش جوه الملف عشان الصفحة تفضل خفيفة. */\n' +
  '(function () {\n' +
  '  fetch("data/places.json")\n' +
  '    .then(function (response) { return response.json(); })\n' +
  '    .then(function (data) {\n' +
  '      window.PLACES = data;\n' +
  '      const script = document.createElement("script");\n' +
  '      script.src = "js/min/places-ui.js";\n' +
  '      document.body.appendChild(script);\n' +
  '    })\n' +
  '    .catch(function () {\n' +
  '      const count = document.getElementById("placesCount");\n' +
  '      if (count) { count.textContent = "مش قادر أجيب بيانات المعالم دلوقتي — جرّب تحديث الصفحة."; }\n' +
  '    });\n' +
  '})();\n';
fs.writeFileSync('js/places.js', loader);

// ربط بعض صفحات المعالم بالمشهد ثلاثي الأبعاد بتاعها
const SCENE_LINKS = {
  Q3613336: 'giza',    // هضبة الجيزة
  Q319841: 'luxor',    // معبد الأقصر
  Q1503673: 'aswan',   // معبد فيلة
  Q2008735: 'siwa',    // سيوة
  Q185362: 'sinai',    // دير سانت كاترين
  Q312342: 'cairo'     // الجامع الأزهر
};
/* مولّد QR بيتحمّل من js/qr.js نفسه عشان نفس الكود يشتغل في المتصفح
   وفي البناء من غير تكرار (٣٧٠). */
const qrSource = fs.readFileSync('js/qr.js', 'utf8');
const qrApi = new Function(qrSource + '; return { qrSvg: qrSvg };')();

/* أيقونة لكل نوع مكان (٤٣٧) */
const TYPE_ICONS = {
  'أثري': '🏛',
  'ديني': '🕌',
  'طبيعي': '🌿',
  'متحف': '🖼',
  'معلم سياحي': '📍',
  'قلعة': '🏰',
  'سوق': '🛍',
  'شاطئ': '🏖'
};

fs.mkdirSync('place', { recursive: true });
const template = fs.readFileSync('scripts/place-template.html', 'utf8');
list.forEach(function (place) {
  /* الصورة بصيغة webp الأول (٨٦٨) وjpg كبديل للمتصفحات القديمة. */
  const webp = place.photo
    ? '../' + place.photo.replace('assets/places/', 'assets/places/webp/').replace(/\.jpg$/, '.webp')
    : '';
  const photo = place.photo
    ? '<picture><source type="image/webp" srcset="' + webp + '">' +
      '<img src="../' + place.photo + '" alt="' + place.ar + '" width="520" height="340" loading="lazy"></picture>'
    : '<p class="no-photo">مفيش صورة حرة متاحة للمكان ده لحد دلوقتي.</p>';
  /* سطر الحقوق ومعاه لينك تحميل الصورة (٦٥٥) — الرخصة حرة والتحميل مسموح بشرط ذكر المصدر. */
  const credit = place.photo
    ? '<p class="credit">الصورة: ' + (place.artist || 'غير معروف') + ' · ' + (place.license || 'رخصة غير معروفة')
      + ' · Wikimedia Commons · <a href="../' + place.photo + '" download>حمّل الصورة</a></p>'
    : '';
  const mapLink = 'https://www.google.com/maps/search/?api=1&query=' + place.lat + ',' + place.lng;
  const breadcrumbs = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'مصر ٣٦٠', item: 'https://mi2584728-code.github.io/Tourism/' },
      { '@type': 'ListItem', position: 2, name: 'كل المعالم', item: 'https://mi2584728-code.github.io/Tourism/places.html' },
      { '@type': 'ListItem', position: 3, name: place.ar }
    ]
  });
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: place.ar,
    alternateName: place.en,
    address: { '@type': 'PostalAddress', addressRegion: place.gov || 'مصر', addressCountry: 'EG' },
    geo: { '@type': 'GeoCoordinates', latitude: place.lat, longitude: place.lng },
    image: place.photo ? 'https://mi2584728-code.github.io/Tourism/' + place.photo : undefined
  });
  /* بيانات منظمة للأسئلة الشائعة (٢٤٢): كل إجابة مبنية على حقل موجود
     في البيانات نفسها (المحافظة، النوع، رخصة الصورة) — مفيش معلومة متألفة. */
  const faqItems = [];
  faqItems.push({
    '@type': 'Question',
    name: 'المكان ده فين في مصر؟',
    acceptedAnswer: {
      '@type': 'Answer',
      text: place.gov
        ? 'في محافظة ' + place.gov + '، وإحداثياته ' + place.lat.toFixed(3) + '، ' + place.lng.toFixed(3) + ' على الخريطة.'
        : 'إحداثياته ' + place.lat.toFixed(3) + '، ' + place.lng.toFixed(3) + ' على الخريطة.'
    }
  });
  if (place.types && place.types.length) {
    faqItems.push({
      '@type': 'Question',
      name: 'المكان ده نوعه إيه؟',
      acceptedAnswer: { '@type': 'Answer', text: 'مصنّف في قاعدة بياناتنا كـ' + place.types.join(' و') + '.' }
    });
  }
  if (place.photo) {
    faqItems.push({
      '@type': 'Question',
      name: 'الصورة اللي على الصفحة دي جاية منين؟',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'من ويكيميديا كومنز، تصوير ' + (place.artist || 'غير معروف') + '، ورخصتها ' + (place.license || 'غير معروفة') + '.'
      }
    });
  }
  const faqLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems
  });
  /* ملخص في سطر (٤١٧): أول جملة من النص المصدر نفسه، مش نص متألف. */
  const firstSentence = place.full
    ? clampWords(place.full.split(/(?<=[.!؟])\s/)[0] || '', 160)
    : '';
  const summary = firstSentence ? '<p class="place-summary">' + firstSentence + '</p>' : '';

  /* وسوم (٤٢٧) وأيقونة النوع (٤٣٧) */
  const typeIcon = (place.types || []).map(function (type) {
    return TYPE_ICONS[type] || '📍';
  })[0] || '📍';
  const tags = '<p class="place-tags">' + typeIcon + ' ' +
    (place.types || []).map(function (type) { return '<span class="tag">' + type + '</span>'; }).join('') +
    (place.gov ? '<span class="tag">' + place.gov + '</span>' : '') + '</p>';

  /* مؤشر «البيانات ناقصة» (٤٣١) */
  const missing = [];
  if (!place.photo) { missing.push('صورة'); }
  if (!place.gov) { missing.push('محافظة'); }
  if (!place.full) { missing.push('وصف'); }
  const lowNote = place.lowTourism
    ? '<p class="place-outside">المكان ده متوسّم على ويكيداتا كأثر، بس هو مش معلم سياحي. ' +
      'سايبين الصفحة للمراجعة ومش بنرشّحه في أي قايمة.</p>'
    : '';
  const outsideNote = place.outside
    ? (ABROAD[place.id]
      ? '<p class="place-outside">أصل المكان مصري، وهو دلوقتي في ' + ABROAD[place.id] +
        '. عشان كده مفيش له دبوس على خريطة مصر، بس حكايته مصرية زي ما هي.</p>'
      : '<p class="place-outside">الإحداثيات المسجّلة للمكان مش جوه مصر ومش مؤكدة، ' +
        'فمش ظاهر على خريطة الموقع ولا في الخطة لحد ما نلاقي مصدر يحدد مكانه.</p>')
    : '';
  const missingBadge = missing.length
    ? '<p class="place-missing">البيانات الناقصة هنا: ' + missing.join('، ') + ' — لو عندك مصدر، ابعت من صفحة «ساهم».</p>'
    : '<p class="place-complete">البيانات مكتملة: صورة ووصف ومحافظة.</p>';

  /* لينك ويكي (٤٣٥) وزرار الإبلاغ (٤٣٢) */
  const wikiLink = 'https://www.wikidata.org/wiki/' + place.id;
  const reportLink = 'https://github.com/mi2584728-code/Tourism/issues/new?title=' +
    encodeURIComponent('خطأ في صفحة: ' + place.ar) +
    '&body=' + encodeURIComponent('الصفحة: https://mi2584728-code.github.io/Tourism/place/' + place.id + '.html%0A%0Aالخطأ: ');

  /* QR لكل صفحة (٣٧٠) */
  const qr = qrApi.qrSvg('https://mi2584728-code.github.io/Tourism/place/' + place.id + '.html')
    .replace('width="undefined" height="undefined"', 'width="120" height="120"')
    .replace('aria-label="كود QR يفتح الخطة"', 'aria-label="كود QR يفتح صفحة المكان"');

  const about = place.full
    ? '<p class="place-about">' + bdiRanges(place.full) + '</p>'
    : '';
  const story = place.full
    ? '<section class="place-story"><h2>حكاية المكان</h2><p>' + bdiRanges(storyFor(place.full)) + '</p></section>'
    : '';

  const timeline = timelineFor(place.full);
  const timelineHtml = timeline.length
    ? '<section class="place-timeline"><h2>خط زمني</h2><ol>' + timeline.map(function (row) {
        return '<li><span class="tl-year">' + row.year + '</span><span class="tl-text">' + row.text + '</span></li>';
      }).join('') + '</ol></section>'
    : '';

  const facts = [
    ['أفضل وقت للزيارة', seasonFor(place.gov)],
    ['أحسن وقت تصوير', photoTimeFor(place.types, place.gov)],
    ['اللبس', dressFor(place.types)],
    ['تنبيه أمان', safetyFor(place.types, place.gov)],
    ['متوسط وقت الزيارة', visitFor(place.types)],
    ['الزحمة', crowdFor(place.types, place.gov)],
    ['المناسبة', occasionsFor(place.types).join(' · ') || 'عامة'],
    ['كرسي متحرك وكبار السن', accessFor(place.types)],
    ['الأطفال', kidsFor(place.types)],
    ['آخر تحديث للبيانات', DATA_REVIEW]
  ].map(function (row) {
    return '<div class="fact"><span class="fact-key">' + row[0] + '</span><span class="fact-val">' + row[1] + '</span></div>';
  }).join('');

  const near = nearbyFor(place, list).map(function (item) {
    return '<li><a href="' + item.place.id + '.html">' + item.place.ar + '</a>' +
      ' <span class="near-km">' + item.km.toFixed(1) + ' كم</span></li>';
  }).join('');
  const nearby = near
    ? '<section class="place-near"><h2>معالم قريبة من هنا</h2><ul>' + near + '</ul></section>'
    : '';

  const speak = '<p><button class="btn speak" type="button" data-speak="' +
    isolateRanges(place.ar + '. ' + (place.full || place.desc || '')).replace(/"/g, '&quot;').slice(0, 700) +
    '">اقرا الوصف بصوت عالي</button></p>';

  const scene = SCENE_LINKS[place.id]
    ? '<p><a class="btn" href="../index.html#' + SCENE_LINKS[place.id] + '">شوف المكان في المشهد ثلاثي الأبعاد</a></p>'
    : '';
  const html = template
    .replaceAll('{{TITLE}}', place.ar + ' · مصر ٣٦٠')
    .replaceAll('{{NAME}}', place.ar)
    .replaceAll('{{NAME_EN}}', place.en)
    .replaceAll('{{GOV}}', place.gov || 'مصر')
    .replaceAll('{{TYPES}}', place.types.join(' · '))
    .replaceAll('{{META}}', place.full
      ? place.full.replace(/\s+/g, ' ').slice(0, 150).trim()
      : place.ar + ' — ' + place.types.join(' · ') + ' في ' + (place.gov || 'مصر'))
    .replaceAll('{{PHOTO}}', photo)
    .replaceAll('{{CREDIT}}', credit)
    .replaceAll('{{LASTPLACE}}', JSON.stringify(JSON.stringify({ id: place.id, name: place.ar })))
    .replaceAll('{{MAP}}', mapLink)
    .replaceAll('{{ABOUT}}', about)
    .replaceAll('{{SOURCE}}', place.full
      ? '<p class="place-source">نص الوصف من ويكيبيديا العربية تحت رخصة <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ar" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · <a href="https://ar.wikipedia.org/wiki/Special:EntityPage/' + place.id + '" target="_blank" rel="noopener noreferrer">المقال الأصلي</a></p>'
      : '')
    .replaceAll('{{SPEAK}}', speak)
    .replaceAll('{{SUMMARY}}', summary)
    .replaceAll('{{TAGS}}', tags)
    .replaceAll('{{MISSING}}', lowNote + outsideNote + missingBadge)
    .replaceAll('{{WIKI}}', wikiLink)
    .replaceAll('{{REPORT}}', reportLink)
    .replaceAll('{{QR}}', qr)
    .replaceAll('{{STORY}}', story)
    .replaceAll('{{TIMELINE}}', timelineHtml)
    .replaceAll('{{FACTS}}', '<section class="place-facts"><h2>معلومات سريعة (تقديرية)</h2><div class="fact-grid">' + facts + '</div></section>')
    .replaceAll('{{NEARBY}}', nearby)
    .replaceAll('{{SCENE}}', scene)
    .replaceAll('{{OGIMAGE}}', place.photo ? 'https://mi2584728-code.github.io/Tourism/' + place.photo : 'https://mi2584728-code.github.io/Tourism/assets/icons/icon-512.png')
    .replaceAll('{{OGURL}}', 'https://mi2584728-code.github.io/Tourism/place/' + place.id + '.html')
    .replaceAll('{{JSONLD}}', jsonLd)
    .replaceAll('{{SHARE_TEXT}}', encodeURIComponent(place.ar + ' — ' + (place.en || '') + ' · مصر ٣٦٠'))
    .replaceAll('{{FAQLD}}', faqLd)
    .replaceAll('{{BREADCRUMB}}', breadcrumbs);
  fs.writeFileSync('place/' + place.id + '.html', html);
});

// صفحات ثابتة + صفحات المحافظات + صفحة لكل معلم
const STATIC_PAGES = [
  'trips.html', 'first-time.html', 'places.html', 'experience.html', 'how-to.html',
  'faq.html', 'about.html', 'credits.html', 'privacy.html', 'contribute.html',
  'status.html', 'a11y.html', 'login.html', 'brief.html', 'timeline.html',
  'photos.html', 'open-data.html', 'tickets.html', 'map.html', 'card.html', 'glossary.html'
];
const govPages = fs.existsSync('gov')
  ? fs.readdirSync('gov').filter(function (f) { return /\.html$/.test(f) && f.indexOf('shot') !== 0 && f.indexOf('s-') !== 0; })
  : [];
const urls = ['https://mi2584728-code.github.io/Tourism/']
  .concat(STATIC_PAGES.map(function (page) { return 'https://mi2584728-code.github.io/Tourism/' + page; }))
  .concat(govPages.map(function (page) { return 'https://mi2584728-code.github.io/Tourism/gov/' + page; }))
  .concat(list.map(function (place) {
    return 'https://mi2584728-code.github.io/Tourism/place/' + place.id + '.html';
  }));
fs.writeFileSync('sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(function (url) { return '  <url><loc>' + url + '</loc></url>'; }).join('\n') +
  '\n</urlset>\n');

/* بيانات مفتوحة للقراءة (٦٤٨ + ٦٤٩): ملف JSON صغير بحقول أساسية عن كل معلم،
   أي حد يقدر يقراه من موقعه أو من سكربت. من غير صور ولا نصوص. */
fs.mkdirSync('api', { recursive: true });
fs.writeFileSync('api/places.json', JSON.stringify({
  source: 'https://mi2584728-code.github.io/Tourism/',
  licence: 'بيانات ويكيداتا بترخيص CC0، والتجميع بترخيص MIT',
  updated: DATA_REVIEW,
  count: list.length,
  places: list.map(function (place) {
    return {
      id: place.id,
      name: place.ar,
      name_en: place.en || '',
      governorate: place.gov || '',
      types: place.types || [],
      lat: place.lat,
      lng: place.lng,
      outside_egypt: !!place.outside,
      page: 'https://mi2584728-code.github.io/Tourism/place/' + place.id + '.html'
    };
  })
}));

const withPhoto = list.filter(function (place) { return place.photo; }).length;
const withGov = list.filter(function (place) { return place.gov; }).length;
console.log('places', list.length, '| with photo', withPhoto, '| with governorate', withGov);
console.log('pages written:', list.length, '| sitemap urls:', urls.length);
