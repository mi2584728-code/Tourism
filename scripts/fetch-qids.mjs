/* بنجيب معالم محددة بالـ QID (مش بالاسم عشان الاسم بيلخبط) من Wikidata + كومنز + ويكيبيديا العربية.
   الاستخدام: node scripts/fetch-qids.mjs Q4809094 Q13444093 ...
   بيضيف على data/raw/places-extra.json وبينزّل الصور في assets/places/. */
import fs from 'node:fs';

const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';
const GOV = process.env.GOV || '';
const TYPE = process.env.TYPE || 'موقع أثري';
const ids = process.argv.slice(2);
const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) { throw new Error(res.status + ' ' + url); }
  return res.json();
}

const extra = fs.existsSync('data/raw/places-extra.json') ? JSON.parse(fs.readFileSync('data/raw/places-extra.json', 'utf8')) : [];
const haveIds = new Set(extra.map(function (p) { return p.id; }));
const photoMeta = fs.existsSync('data/raw/photo-meta.json') ? JSON.parse(fs.readFileSync('data/raw/photo-meta.json', 'utf8')) : {};
const extracts = fs.existsSync('data/raw/extracts.json') ? JSON.parse(fs.readFileSync('data/raw/extracts.json', 'utf8')) : {};
const added = [];

for (const id of ids) {
  try {
    const ent = (await getJson('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|claims|sitelinks&languages=ar|en&sitefilter=arwiki&ids=' + id)).entities[id];
    await sleep(300);
    if (!ent) { console.log('✗ مش موجود', id); continue; }
    const claims = ent.claims || {};
    const coord = claims.P625 && claims.P625[0].mainsnak.datavalue.value;
    const imageName = claims.P18 && claims.P18[0].mainsnak.datavalue.value;
    const nameAr = (ent.labels.ar && ent.labels.ar.value) || (ent.labels.en && ent.labels.en.value) || id;
    const nameEn = (ent.labels.en && ent.labels.en.value) || '';
    console.log(id, nameAr, imageName ? '· صورة:' + imageName : '· بدون صورة');

    if (imageName && !photoMeta[id]) {
      const info = await getJson('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&titles=' + encodeURIComponent('File:' + imageName));
      await sleep(300);
      const pages = info.query && info.query.pages ? Object.values(info.query.pages) : [];
      const ii = pages[0] && pages[0].imageinfo && pages[0].imageinfo[0];
      if (ii) {
        const meta = ii.extmetadata || {};
        const license = (meta.LicenseShortName && meta.LicenseShortName.value) || '';
        if (/^(cc|public domain|pd|cc0)/i.test(license)) {
          photoMeta[id] = { title: 'File:' + imageName, thumb: ii.thumburl, license: license,
            licenseUrl: (meta.LicenseUrl && meta.LicenseUrl.value) || '',
            artist: (meta.Artist && meta.Artist.value || '').replace(/<[^>]+>/g, '').trim() };
          console.log('  رخصة:', license);
        } else { console.log('  ✗ رخصة مرفوضة:', license); }
      }
    }
    const arTitle = ent.sitelinks && ent.sitelinks.arwiki && ent.sitelinks.arwiki.title;
    if (arTitle && !extracts[id]) {
      try { const sum = await getJson('https://ar.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(arTitle.replace(/ /g, '_')));
        if (sum.extract) { extracts[id] = sum.extract; } } catch (e) {}
      await sleep(300);
    }
    if (!haveIds.has(id) && coord) {
      extra.push({ id: id, nameAr: nameAr, nameEn: nameEn, governorate: GOV, types: [TYPE],
        coord: [coord.latitude, coord.longitude], image: imageName || '' });
      added.push(id);
    }
  } catch (e) { console.log('✗', id, e.message); }
  await sleep(400);
}

for (const id of added) {
  const meta = photoMeta[id];
  if (!meta || !meta.thumb) { continue; }
  const target = 'assets/places/' + id + '.jpg';
  if (fs.existsSync(target)) { continue; }
  try {
    const res = await fetch(meta.thumb, { headers: { 'User-Agent': UA } });
    if (!res.ok) { throw new Error(String(res.status)); }
    fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()));
    console.log('↓ صورة', id, Math.round(fs.statSync(target).size / 1024) + 'KB');
  } catch (e) { console.log('✗ صورة', id, e.message); }
  await sleep(500);
}

fs.writeFileSync('data/raw/places-extra.json', JSON.stringify(extra, null, 1));
fs.writeFileSync('data/raw/photo-meta.json', JSON.stringify(photoMeta, null, 1));
fs.writeFileSync('data/raw/extracts.json', JSON.stringify(extracts, null, 1));
console.log('اتضاف:', added.length, 'منهم بصور:', added.filter(function (i) { return photoMeta[i]; }).length);
