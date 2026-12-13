/* بنجيب معالم محددة ناقصة (زي أشهر معالم الإسكندرية) من Wikidata + Commons + ويكيبيديا العربية،
   وبنحطها في data/raw/places-extra.json + photo-meta.json + extracts.json.
   السكربت بيشتغل على قايمة أسماء صغيرة، مش على مصر كلها، عشان محترم حدود السيرفرات. */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';
const WANT = [
  { q: 'مكتبة الإسكندرية', type: 'متحف', gov: 'الإسكندرية' },
  { q: 'قلعة قايتباي', type: 'قلعة', gov: 'الإسكندرية' },
  { q: 'عمود السواري', type: 'موقع أثري', gov: 'الإسكندرية' },
  { q: 'المسرح الروماني', type: 'موقع أثري', gov: 'الإسكندرية' },
  { q: 'قصر المنتزه', type: 'قصر', gov: 'الإسكندرية' },
  { q: 'مقابر كوم الشقافة', type: 'موقع أثري', gov: 'الإسكندرية' },
  { q: 'محمية رأس محمد', type: 'محمية طبيعية', gov: 'جنوب سيناء' }
];

const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) { throw new Error(res.status + ' ' + url); }
  return res.json();
}

async function search(term) {
  const url = 'https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=ar&uselang=ar&type=item&limit=6&search=' + encodeURIComponent(term);
  const data = await getJson(url);
  return (data.search || []).map(function (s) { return s.id; });
}

async function entities(ids) {
  const url = 'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|claims|sitelinks&languages=ar|en&sitefilter=arwiki&ids=' + ids.join('|');
  const data = await getJson(url);
  return data.entities;
}

function claimValue(ent, prop) {
  const c = ent.claims && ent.claims[prop] && ent.claims[prop][0];
  return c && c.mainsnak && c.mainsnak.datavalue ? c.mainsnak.datavalue.value : null;
}

const merged = JSON.parse(fs.readFileSync('data/raw/places-merged.json', 'utf8'));
const haveIds = new Set(merged.map(function (p) { return p.id; }));
const places = [];
const photoMeta = fs.existsSync('data/raw/photo-meta.json') ? JSON.parse(fs.readFileSync('data/raw/photo-meta.json', 'utf8')) : {};
const extracts = fs.existsSync('data/raw/extracts.json') ? JSON.parse(fs.readFileSync('data/raw/extracts.json', 'utf8')) : {};

for (const want of WANT) {
  try {
    const ids = await search(want.q);
    await sleep(400);
    if (!ids.length) { console.log('✗ مفيش نتيجة:', want.q); continue; }
    const ents = await entities(ids);
    await sleep(400);
    let picked = null;
    for (const id of ids) {
      const ent = ents[id];
      if (!ent) { continue; }
      const country = claimValue(ent, 'P17');
      const countryId = country && country.id;
      const coord = claimValue(ent, 'P625');
      if (countryId !== 'Q79' || !coord) { continue; }
      picked = { id: id, ent: ent, coord: coord };
      break;
    }
    if (!picked) { console.log('✗ مفيش نتيجة مصرية بإحداثيات:', want.q); continue; }

    const ent = picked.ent;
    const govRaw = claimValue(ent, 'P131');
    const govClaim = govRaw && govRaw.id;
    let govName = '';
    if (govClaim) {
      const govEnt = await entities([govClaim]);
      await sleep(300);
      const g = govEnt[govClaim];
      govName = (g && g.labels && g.labels.ar && g.labels.ar.value) || '';
    }
    const nameAr = (ent.labels.ar && ent.labels.ar.value) || want.q;
    const nameEn = (ent.labels.en && ent.labels.en.value) || '';
    const imageName = claimValue(ent, 'P18');

    if (haveIds.has(picked.id)) { console.log('• موجود بالفعل، اتجاهل:', nameAr); continue; }
    if (!govName && want.gov) { govName = want.gov; }
    places.push({
      id: picked.id,
      nameAr: nameAr,
      nameEn: nameEn,
      governorate: govName,
      types: [want.type],
      coord: [picked.coord.latitude, picked.coord.longitude],
      image: imageName || ''
    });

    // صورة من كومنز + الرخصة
    if (imageName && !photoMeta[picked.id]) {
      const title = 'File:' + imageName;
      const infoUrl = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&titles=' + encodeURIComponent(title);
      const info = await getJson(infoUrl);
      await sleep(400);
      const pages = info.query && info.query.pages ? Object.values(info.query.pages) : [];
      const ii = pages[0] && pages[0].imageinfo && pages[0].imageinfo[0];
      if (ii) {
        const meta = ii.extmetadata || {};
        const license = (meta.LicenseShortName && meta.LicenseShortName.value) || '';
        if (/^(cc|public domain|pd|cc0)/i.test(license)) {
          photoMeta[picked.id] = {
            title: title,
            thumb: ii.thumburl,
            license: license,
            licenseUrl: (meta.LicenseUrl && meta.LicenseUrl.value) || '',
            artist: (meta.Artist && meta.Artist.value || '').replace(/<[^>]+>/g, '').trim()
          };
        }
      }
    }

    // نبذة من ويكيبيديا العربية
    const arTitle = ent.sitelinks && ent.sitelinks.arwiki && ent.sitelinks.arwiki.title;
    if (arTitle && !extracts[picked.id]) {
      const sumUrl = 'https://ar.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(arTitle.replace(/ /g, '_'));
      try {
        const sum = await getJson(sumUrl);
        if (sum.extract) { extracts[picked.id] = sum.extract; }
      } catch (e) { /* مفيش نبذة، مش مشكلة */ }
      await sleep(400);
    }
    console.log('✓', want.q, '→', picked.id, nameAr, '·', govName, imageName ? '· صورة' : '· بدون صورة');
  } catch (e) {
    console.log('✗', want.q, e.message);
  }
  await sleep(600);
}

// نزّل الصور الجديدة
for (const place of places) {
  const meta = photoMeta[place.id];
  if (!meta || !meta.thumb) { continue; }
  const target = 'assets/places/' + place.id + '.jpg';
  if (fs.existsSync(target)) { continue; }
  try {
    const res = await fetch(meta.thumb, { headers: { 'User-Agent': UA } });
    if (!res.ok) { throw new Error(String(res.status)); }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(target, buf);
    console.log('↓ صورة', place.id, Math.round(buf.length / 1024) + 'KB');
  } catch (e) { console.log('✗ صورة', place.id, e.message); }
  await sleep(500);
}

fs.writeFileSync('data/raw/places-extra.json', JSON.stringify(places, null, 1));
fs.writeFileSync('data/raw/photo-meta.json', JSON.stringify(photoMeta, null, 1));
fs.writeFileSync('data/raw/extracts.json', JSON.stringify(extracts, null, 1));
console.log('اتحفظ:', places.length, 'مكان');
