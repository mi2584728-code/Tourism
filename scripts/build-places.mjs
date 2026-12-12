/* بيبني ملف المعالم اللي الموقع بيقراه (js/places.js) وصفحة لكل معلم،
   من البيانات الخام اللي جت من Wikidata وWikimedia Commons. */
import fs from 'node:fs';

const places = JSON.parse(fs.readFileSync('data/raw/places-merged.json', 'utf8'));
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
  list.push({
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
    desc: (extracts[place.id] || '').slice(0, 240),
    full: extracts[place.id] || ''
  });
});

list.sort(function (a, b) {
  if (!!b.photo !== !!a.photo) { return b.photo ? 1 : -1; }
  return a.gov.localeCompare(b.gov, 'ar') || a.ar.localeCompare(b.ar, 'ar');
});

fs.mkdirSync('js', { recursive: true });
const header = '/* places.js — مولّد آليًا من scripts/build-places.mjs. متعدلش الملف ده بإيدك. */\n';
fs.writeFileSync('js/places.js', header + 'const PLACES = ' + JSON.stringify(list) + ';\n');

// ربط بعض صفحات المعالم بالمشهد ثلاثي الأبعاد بتاعها
const SCENE_LINKS = {
  Q3613336: 'giza',    // هضبة الجيزة
  Q319841: 'luxor',    // معبد الأقصر
  Q1503673: 'aswan',   // معبد فيلة
  Q2008735: 'siwa',    // سيوة
  Q185362: 'sinai',    // دير سانت كاترين
  Q312342: 'cairo'     // الجامع الأزهر
};
fs.mkdirSync('place', { recursive: true });
const template = fs.readFileSync('scripts/place-template.html', 'utf8');
list.forEach(function (place) {
  const photo = place.photo
    ? '<img src="../' + place.photo + '" alt="' + place.ar + '" width="520" height="340" loading="lazy">'
    : '<p class="no-photo">مفيش صورة حرة متاحة للمكان ده لحد دلوقتي.</p>';
  const credit = place.photo
    ? '<p class="credit">الصورة: ' + (place.artist || 'غير معروف') + ' · ' + (place.license || 'رخصة غير معروفة') + ' · Wikimedia Commons</p>'
    : '';
  const mapLink = 'https://www.google.com/maps/search/?api=1&query=' + place.lat + ',' + place.lng;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: place.ar,
    alternateName: place.en,
    address: { '@type': 'PostalAddress', addressRegion: place.gov || 'مصر', addressCountry: 'EG' },
    geo: { '@type': 'GeoCoordinates', latitude: place.lat, longitude: place.lng },
    image: place.photo ? 'https://mi2584728-code.github.io/Tourism/' + place.photo : undefined
  });
  const about = place.full
    ? '<p class="place-about">' + place.full + '</p>'
    : '';
  const scene = SCENE_LINKS[place.id]
    ? '<p><a class="btn" href="../index.html#' + SCENE_LINKS[place.id] + '">شوف المكان في المشهد ثلاثي الأبعاد</a></p>'
    : '';
  const html = template
    .replaceAll('{{TITLE}}', place.ar + ' · مصر ٣٦٠')
    .replaceAll('{{NAME}}', place.ar)
    .replaceAll('{{NAME_EN}}', place.en)
    .replaceAll('{{GOV}}', place.gov || 'مصر')
    .replaceAll('{{TYPES}}', place.types.join(' · '))
    .replaceAll('{{PHOTO}}', photo)
    .replaceAll('{{CREDIT}}', credit)
    .replaceAll('{{MAP}}', mapLink)
    .replaceAll('{{ABOUT}}', about)
    .replaceAll('{{SCENE}}', scene)
    .replaceAll('{{OGIMAGE}}', place.photo ? 'https://mi2584728-code.github.io/Tourism/' + place.photo : 'https://mi2584728-code.github.io/Tourism/assets/icons/icon-512.png')
    .replaceAll('{{OGURL}}', 'https://mi2584728-code.github.io/Tourism/place/' + place.id + '.html')
    .replaceAll('{{JSONLD}}', jsonLd);
  fs.writeFileSync('place/' + place.id + '.html', html);
});

const urls = ['https://mi2584728-code.github.io/Tourism/']
  .concat(list.map(function (place) {
    return 'https://mi2584728-code.github.io/Tourism/place/' + place.id + '.html';
  }));
fs.writeFileSync('sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(function (url) { return '  <url><loc>' + url + '</loc></url>'; }).join('\n') +
  '\n</urlset>\n');

const withPhoto = list.filter(function (place) { return place.photo; }).length;
const withGov = list.filter(function (place) { return place.gov; }).length;
console.log('places', list.length, '| with photo', withPhoto, '| with governorate', withGov);
console.log('pages written:', list.length, '| sitemap urls:', urls.length);
