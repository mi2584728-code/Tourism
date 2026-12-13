/* بيدوّر على صورة مرخّصة لمعلم مالوش صورة P18 في ويكيداتا:
   بياخد تصنيف كومنز بتاعه (P373) وبيختار أول ملف رخصته مقبولة، وبينزّل نسخة 960.
   الاستخدام: GOV="..." TYPE="..." node scripts/fetch-commons-cat.mjs Q1 Q2 ... */
import fs from 'node:fs';

const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';
const GOV = process.env.GOV || '';
const TYPE = process.env.TYPE || 'موقع أثري';
const ids = process.argv.slice(2);
const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const OK_LICENSE = /^(cc|public domain|pd|cc0)/i;
// من غير خرائط ولا شعارات ولا رسومات: عايزين صورة حقيقية للمعلم
const BAD_FILE = /map|karte|locat|plan|logo|flag|coat|seal|diagram|drawing|adm|blason|\.svg$|\.png$|sketch|chart/i;

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) { throw new Error(res.status + ' ' + url.slice(0, 80)); }
  return res.json();
}

const extra = fs.existsSync('data/raw/places-extra.json') ? JSON.parse(fs.readFileSync('data/raw/places-extra.json', 'utf8')) : [];
const haveIds = new Set(extra.map(function (p) { return p.id; }));
const photoMeta = JSON.parse(fs.readFileSync('data/raw/photo-meta.json', 'utf8'));
const extracts = JSON.parse(fs.readFileSync('data/raw/extracts.json', 'utf8'));
const added = [];

for (const id of ids) {
  try {
    const ent = (await getJson('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|claims|sitelinks&languages=ar|en&sitefilter=arwiki&ids=' + id)).entities[id];
    await sleep(250);
    if (!ent) { console.log('✗', id, 'مش موجود'); continue; }
    const claims = ent.claims || {};
    const coord = claims.P625 && claims.P625[0].mainsnak.datavalue.value;
    const p18 = claims.P18 && claims.P18[0].mainsnak.datavalue.value;
    const cat = claims.P373 && claims.P373[0].mainsnak.datavalue.value;
    const nameAr = (ent.labels.ar && ent.labels.ar.value) || id;
    const nameEn = (ent.labels.en && ent.labels.en.value) || '';

    if (!photoMeta[id]) {
      const titles = [];
      if (p18) { titles.push('File:' + p18); }
      else if (cat) {
        const list = await getJson('https://commons.wikimedia.org/w/api.php?action=query&format=json&list=categorymembers&cmtype=file&cmlimit=25&cmtitle=' + encodeURIComponent('Category:' + cat));
        await sleep(250);
        (list.query && list.query.categorymembers || []).forEach(function (m) { titles.push(m.title); });
      }
      for (const title of titles) {
        if (BAD_FILE.test(title)) { continue; }
        const info = await getJson('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&titles=' + encodeURIComponent(title));
        await sleep(250);
        const pages = info.query && info.query.pages ? Object.values(info.query.pages) : [];
        const ii = pages[0] && pages[0].imageinfo && pages[0].imageinfo[0];
        if (!ii) { continue; }
        const meta = ii.extmetadata || {};
        const license = (meta.LicenseShortName && meta.LicenseShortName.value) || '';
        if (!OK_LICENSE.test(license)) { continue; }
        photoMeta[id] = { title: title, thumb: ii.thumburl, license: license,
          licenseUrl: (meta.LicenseUrl && meta.LicenseUrl.value) || '',
          artist: (meta.Artist && meta.Artist.value || '').replace(/<[^>]+>/g, '').trim() };
        break;
      }
    }

    const arTitle = ent.sitelinks && ent.sitelinks.arwiki && ent.sitelinks.arwiki.title;
    if (arTitle && !extracts[id]) {
      try { const sum = await getJson('https://ar.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(arTitle.replace(/ /g, '_')));
        if (sum.extract) { extracts[id] = sum.extract; } } catch (e) {}
      await sleep(250);
    }
    if (!haveIds.has(id) && coord) {
      extra.push({ id: id, nameAr: nameAr, nameEn: nameEn, governorate: GOV, types: [TYPE],
        coord: [coord.latitude, coord.longitude], image: p18 || '' });
      added.push(id);
    }
    console.log((photoMeta[id] ? '✓ صورة' : '✗ بدون صورة') + ' · ' + id + ' ' + nameAr + (photoMeta[id] ? ' · ' + photoMeta[id].license : '') + (cat ? ' · تصنيف:' + cat : ''));
  } catch (e) { console.log('✗', id, e.message); }
  await sleep(300);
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
    console.log('↓', id, Math.round(fs.statSync(target).size / 1024) + 'KB');
  } catch (e) { console.log('✗ صورة', id, e.message); }
  await sleep(400);
}

fs.writeFileSync('data/raw/places-extra.json', JSON.stringify(extra, null, 1));
fs.writeFileSync('data/raw/photo-meta.json', JSON.stringify(photoMeta, null, 1));
fs.writeFileSync('data/raw/extracts.json', JSON.stringify(extracts, null, 1));
console.log('اتضاف:', added.length, '· بصور:', added.filter(function (i) { return photoMeta[i]; }).length);
