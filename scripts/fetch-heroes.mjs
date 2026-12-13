/* صور الهيرو: بنجيب صور أفقية كبيرة من ويكيميديا كومنز لكل موضوع،
   مع رخصة كل صورة واسم المصور. بنحفظ ١٩٢٠ بكسل عرض كحد أقصى. */
import fs from 'node:fs';
import path from 'node:path';

const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';
const OUT = 'assets/heroes';
const META = 'data/raw/hero-meta.json';
const WIDTH = 1920;

fs.mkdirSync(OUT, { recursive: true });
const meta = fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, 'utf8')) : {};

const SUBJECTS = [
  { id: 'sphinx', q: 'Great Sphinx Giza photograph' },
  { id: 'redsea', q: 'Red Sea Egypt beach coast' },
  { id: 'sinai', q: 'Saint Catherine Sinai monastery photograph' },
  { id: 'cairo', q: 'Cairo Egypt city view photograph' },
  { id: 'abusimbel', q: 'Abu Simbel Great Temple Ramesses' },
  { id: 'aswan', q: 'Aswan Nile cataract' },
  { id: 'islamic', q: 'Mosque of Muhammad Ali Cairo' }
];

/* بنستبعد الرسومات واللوحات والخرايط: عايزين صور فوتوغرافية بس. */
const ARTWORK = /painting|gemälde|oil on|lithograph|engraving|drawing|etching|map|plan of|postcard|1865|1850|1880|1890|1900|illustration/i;

function pick(ext, key) {
  const value = ext[key];
  return value ? String(value.value).replace(/<[^>]+>/g, '').trim() : '';
}

const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

for (const subject of SUBJECTS) {
  if (meta[subject.id] && fs.existsSync(path.join(OUT, subject.id + '.jpg')) && process.env.FORCE !== '1') {
    continue;
  }
  const searchUrl = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search' +
    '&gsrsearch=' + encodeURIComponent('filetype:bitmap ' + subject.q) +
    '&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=' + WIDTH;
  let data = null;
  try {
    const res = await fetch(searchUrl, { headers: { 'User-Agent': UA } });
    data = await res.json();
  } catch (error) {
    console.log('search failed', subject.id, error.message);
    continue;
  }
  const pages = Object.values((data.query && data.query.pages) || {});
  const candidates = pages.filter(function (page) {
    const info = page.imageinfo && page.imageinfo[0];
    if (!info) { return false; }
    const license = pick(info.extmetadata || {}, 'LicenseShortName');
    const wide = info.width >= 1600 && info.width > info.height * 1.2;
    const free = /CC|Public domain|CC0/i.test(license);
    const photo = !ARTWORK.test(page.title);
    const jpeg = /\.jpe?g/i.test(info.url || '') || /\.jpe?g/i.test(info.thumburl || '');
    return wide && free && photo && jpeg;
  }).sort(function (a, b) {
    return b.imageinfo[0].width - a.imageinfo[0].width;
  });
  const chosen = candidates[0];
  if (!chosen) {
    console.log('no candidate', subject.id);
    continue;
  }
  const info = chosen.imageinfo[0];
  const ext = info.extmetadata || {};
  try {
    const res = await fetch(info.thumburl || info.url, { headers: { 'User-Agent': UA } });
    if (!res.ok) { console.log('download failed', subject.id, res.status); continue; }
    fs.writeFileSync(path.join(OUT, subject.id + '.jpg'), Buffer.from(await res.arrayBuffer()));
    meta[subject.id] = {
      file: 'assets/heroes/' + subject.id + '.jpg',
      title: chosen.title,
      license: pick(ext, 'LicenseShortName') || 'غير معروف',
      artist: pick(ext, 'Artist') || 'غير معروف',
      page: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(chosen.title.replace(/ /g, '_')),
      width: info.thumbwidth || info.width
    };
    fs.writeFileSync(META, JSON.stringify(meta, null, 1));
    console.log('ok', subject.id, meta[subject.id].license, meta[subject.id].width);
  } catch (error) {
    console.log('error', subject.id, error.message);
  }
  await sleep(400);
}
console.log('done', Object.keys(meta).length);
