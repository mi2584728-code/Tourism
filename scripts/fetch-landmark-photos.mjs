/* صور المعالم الثمانية الناقصة (أسوان، سيوة، سيناء، الإسكندرية) من ويكيميديا كومنز.
   بنبحث في نطاق الملفات، وبناخد أول صورة برخصة حرة، وبنحفظ الرخصة واسم المصور. */
import fs from 'node:fs';

const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';
const WANT = [
  { id: 'aswan', queries: ['Philae temple Egypt', 'Abu Simbel temple Egypt'] },
  { id: 'siwa', queries: ['Siwa Oasis Egypt', 'Shali Siwa'] },
  { id: 'sinai', queries: ["Saint Catherine's Monastery Sinai", 'Mount Sinai Egypt'] },
  { id: 'alex', queries: ['Citadel of Qaitbay Alexandria', 'Bibliotheca Alexandrina building'] }
];

const okLicense = function (name) {
  return /^(cc|public domain|pd|cc0)/i.test(name || '');
};

const out = [];

for (const target of WANT) {
  let index = 0;
  for (const query of target.queries) {
    index += 1;
    const searchUrl = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search' +
      '&gsrnamespace=6&gsrlimit=6&gsrsearch=' + encodeURIComponent(query + ' filetype:bitmap') +
      '&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960';
    const res = await fetch(searchUrl, { headers: { 'User-Agent': UA } });
    const data = await res.json();
    const pages = Object.values((data.query && data.query.pages) || {});
    const pick = pages.find(function (page) {
      const meta = page.imageinfo && page.imageinfo[0] && page.imageinfo[0].extmetadata;
      return meta && okLicense(meta.LicenseShortName && meta.LicenseShortName.value);
    });
    if (!pick) {
      console.log(target.id, query, 'مفيش نتيجة برخصة حرة');
      continue;
    }
    const info = pick.imageinfo[0];
    const meta = info.extmetadata;
    const artist = (meta.Artist && meta.Artist.value || '').replace(/<[^>]+>/g, '').trim() || 'غير معروف';
    const license = meta.LicenseShortName.value;
    const file = 'assets/photos/' + target.id + '-' + index + '.jpg';
    const img = await fetch(info.thumburl, { headers: { 'User-Agent': UA } });
    fs.writeFileSync(file, Buffer.from(await img.arrayBuffer()));
    const row = {
      src: file,
      caption: query,
      credit: artist + ' · ' + license,
      license: license,
      licenseUrl: meta.LicenseUrl && meta.LicenseUrl.value,
      page: info.descriptionurl
    };
    out.push(Object.assign({ id: target.id }, row));
    console.log(target.id, file, license, artist);
  }
}

fs.writeFileSync('/tmp/landmark-photos.json', JSON.stringify(out, null, 1));
console.log('صور: ' + out.length);
