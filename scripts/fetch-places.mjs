/* بنجيب كل معالم مصر من Wikidata، مجموعة مجموعة على أنواع مختلفة،
   عشان كل استعلام يبقى صغير وميعديش وقت السيرفر.
   الناتج: data/raw/places-merged.json */
import fs from 'node:fs';

const ROOTS = {
  'Q570116': 'معلم سياحي',
  'Q839954': 'موقع أثري',
  'Q33506': 'متحف',
  'Q4989906': 'نصب تذكاري',
  'Q23413': 'قلعة',
  'Q57831': 'حصن',
  'Q32815': 'مسجد',
  'Q16970': 'كنيسة',
  'Q44613': 'دير',
  'Q11768': 'معبد مصري',
  'Q5743': 'هرم',
  'Q381885': 'مقبرة',
  'Q170980': 'مسلة',
  'Q109607': 'أطلال',
  'Q39715': 'فنار',
  'Q16560': 'قصر',
  'Q43742': 'واحة',
  'Q46169': 'محمية طبيعية',
  'Q40080': 'شط',
  'Q177380': 'عين ساخنة',
  'Q35509': 'كهف',
  'Q9259': 'موقع تراث عالمي'
};

const ENDPOINT = 'https://query.wikidata.org/sparql';
const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';

function queryFor(root) {
  return `SELECT DISTINCT ?item ?labelAr ?labelEn ?coord ?govAr ?image WHERE {
  ?item wdt:P17 wd:Q79 ; wdt:P625 ?coord ; wdt:P31/wdt:P279? wd:${root} .
  ?article schema:about ?item ; schema:isPartOf <https://ar.wikipedia.org/> .
  OPTIONAL { ?item wdt:P18 ?image . }
  OPTIONAL { ?item wdt:P131 ?gov . ?gov rdfs:label ?govAr . FILTER(lang(?govAr) = "ar") }
  OPTIONAL { ?item rdfs:label ?labelAr . FILTER(lang(?labelAr) = "ar") }
  OPTIONAL { ?item rdfs:label ?labelEn . FILTER(lang(?labelEn) = "en") }
}`;
}

async function runQuery(root) {
  const url = ENDPOINT + '?format=json&query=' + encodeURIComponent(queryFor(root));
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' } });
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      const json = await res.json();
      return json.results.bindings;
    } catch (error) {
      console.log('  retry', root, attempt, error.message);
      await new Promise(function (resolve) { setTimeout(resolve, 3000 * attempt); });
    }
  }
  return [];
}

function pointOf(wkt) {
  const match = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(wkt || '');
  return match ? [Number(match[2]), Number(match[1])] : null;
}

const places = new Map();
const entries = Object.entries(ROOTS);
fs.mkdirSync('data/raw', { recursive: true });
for (let i = 0; i < entries.length; i++) {
  const root = entries[i][0];
  const typeName = entries[i][1];
  const cacheFile = 'data/raw/root-' + root + '.json';
  // لو النوع ده اتجاب قبل كده، بنقراه من الملف بدل ما نسأل تاني (الشغل بيكمل من حيث وقف)
  let rows;
  if (fs.existsSync(cacheFile)) {
    rows = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  } else {
    rows = await runQuery(root);
    fs.writeFileSync(cacheFile, JSON.stringify(rows));
  }
  console.log(root, typeName, rows.length);
  rows.forEach(function (row) {
    const id = row.item.value.split('/').pop();
    const place = places.get(id) || {
      id: id,
      nameAr: '',
      nameEn: '',
      governorate: '',
      types: [],
      coord: null,
      image: ''
    };
    if (row.labelAr) { place.nameAr = row.labelAr.value; }
    if (row.labelEn) { place.nameEn = row.labelEn.value; }
    if (row.govAr) { place.governorate = row.govAr.value; }
    if (row.image) { place.image = row.image.value; }
    if (!place.coord) { place.coord = pointOf(row.coord && row.coord.value); }
    if (place.types.indexOf(typeName) === -1) { place.types.push(typeName); }
    places.set(id, place);
  });
}

const list = Array.from(places.values()).filter(function (place) {
  return place.coord && (place.nameAr || place.nameEn);
});
list.sort(function (a, b) { return (a.governorate || '').localeCompare(b.governorate || '', 'ar'); });

fs.mkdirSync('data/raw', { recursive: true });
fs.writeFileSync('data/raw/places-merged.json', JSON.stringify(list, null, 1));
console.log('total places:', list.length);
