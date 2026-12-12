/* بنجيب أول فقرة من مقال كل معلم على ويكيبيديا العربية، عشان صفحة المعلم
   يبقى فيها وصف مش اسم وصورة بس. النتيجة: data/raw/extracts.json */
import fs from 'node:fs';

const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';
const OUT = 'data/raw/extracts.json';
const TITLES_CACHE = 'data/raw/arwiki-titles.json';

const places = JSON.parse(fs.readFileSync('data/raw/places-merged.json', 'utf8'));
const extracts = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const titles = fs.existsSync(TITLES_CACHE) ? JSON.parse(fs.readFileSync(TITLES_CACHE, 'utf8')) : {};

function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

const needTitles = places.filter(function (place) { return !titles[place.id]; });
for (let start = 0; start < needTitles.length; start += 50) {
  const batch = needTitles.slice(start, start + 50).map(function (place) { return place.id; });
  const url = 'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks&sitefilter=arwiki&ids=' + batch.join('|');
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    const data = await res.json();
    Object.keys(data.entities || {}).forEach(function (id) {
      const link = data.entities[id].sitelinks && data.entities[id].sitelinks.arwiki;
      if (link) { titles[id] = link.title; }
    });
    fs.writeFileSync(TITLES_CACHE, JSON.stringify(titles, null, 1));
    console.log('titles', Math.min(start + 50, needTitles.length), '/', needTitles.length);
  } catch (error) {
    console.log('titles batch failed', start, error.message);
  }
  await sleep(120);
}

const pending = places.filter(function (place) { return titles[place.id] && !extracts[place.id]; });
console.log('extracts to fetch:', pending.length);
for (let start = 0; start < pending.length; start += 20) {
  const batch = pending.slice(start, start + 20);
  const url = 'https://ar.wikipedia.org/w/api.php?action=query&format=json&prop=extracts' +
    '&exintro=1&explaintext=1&exlimit=20&redirects=1&titles=' +
    encodeURIComponent(batch.map(function (place) { return titles[place.id]; }).join('|'));
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    const data = await res.json();
    const byTitle = {};
    Object.keys((data.query && data.query.pages) || {}).forEach(function (key) {
      const page = data.query.pages[key];
      if (page.title && page.extract) { byTitle[page.title] = page.extract; }
    });
    batch.forEach(function (place) {
      const text = byTitle[titles[place.id]];
      if (text) { extracts[place.id] = text.replace(/\s+/g, ' ').trim(); }
    });
    fs.writeFileSync(OUT, JSON.stringify(extracts, null, 1));
    console.log('extracts', Math.min(start + 20, pending.length), '/', pending.length);
  } catch (error) {
    console.log('extract batch failed', start, error.message);
  }
  await sleep(150);
}
console.log('done. extracts:', Object.keys(extracts).length);
