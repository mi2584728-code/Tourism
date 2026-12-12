/* بنجيب صور المعالم من Wikimedia Commons مع رخصة كل صورة واسم المصور،
   وبنحمّل نسخة مصغّرة ٦٤٠ بكسل عشان الصفحة تفضل خفيفة.
   الشغل بيكمل من حيث وقف: أي صورة موجودة بتتخطى. */
import fs from 'node:fs';
import path from 'node:path';

const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';
const OUT_DIR = 'assets/places';
const META_FILE = 'data/raw/photo-meta.json';
const THUMB_WIDTH = 640;

fs.mkdirSync(OUT_DIR, { recursive: true });

const places = JSON.parse(fs.readFileSync('data/raw/places-merged.json', 'utf8'));
const meta = fs.existsSync(META_FILE) ? JSON.parse(fs.readFileSync(META_FILE, 'utf8')) : {};

function fileTitleFromUrl(url) {
  const match = /Special:FilePath\/([^?]+)/.exec(url || '');
  if (!match) {
    return '';
  }
  return 'File:' + decodeURIComponent(match[1]).replace(/_/g, ' ');
}

const pending = [];
places.forEach(function (place) {
  if (!place.image) {
    return;
  }
  const title = fileTitleFromUrl(place.image);
  if (!title) {
    return;
  }
  if (meta[place.id] && meta[place.id].license) {
    return;
  }
  pending.push({ id: place.id, title: title });
});

console.log('places needing photo metadata:', pending.length);

const BATCH = 40;
for (let start = 0; start < pending.length; start += BATCH) {
  const batch = pending.slice(start, start + BATCH);
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo' +
    '&iiprop=url|extmetadata&iiurlwidth=' + THUMB_WIDTH +
    '&titles=' + encodeURIComponent(batch.map(function (item) { return item.title; }).join('|'));
  let data = null;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    data = await res.json();
  } catch (error) {
    console.log('batch failed at', start, error.message);
    continue;
  }
  const pages = (data.query && data.query.pages) || {};
  const byTitle = {};
  Object.keys(pages).forEach(function (key) {
    const page = pages[key];
    if (page.title) {
      byTitle[page.title] = page;
    }
  });
  batch.forEach(function (item) {
    const page = byTitle[item.title];
    const info = page && page.imageinfo && page.imageinfo[0];
    if (!info) {
      return;
    }
    const ext = info.extmetadata || {};
    const pick = function (key) {
      const value = ext[key];
      return value ? String(value.value).replace(/<[^>]+>/g, '').trim() : '';
    };
    meta[item.id] = {
      title: item.title,
      thumb: info.thumburl || info.url,
      license: pick('LicenseShortName') || 'غير معروف',
      licenseUrl: pick('LicenseUrl'),
      artist: pick('Artist') || 'غير معروف',
      credit: pick('Credit')
    };
  });
  fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 1));
  console.log('metadata', Math.min(start + BATCH, pending.length), '/', pending.length);
}

const toDownload = Object.keys(meta).filter(function (id) {
  return meta[id].thumb && !fs.existsSync(path.join(OUT_DIR, id + '.jpg'));
});
console.log('photos to download:', toDownload.length);

// التحميل بهدوء: اتنين في نفس الوقت وبفاصل صغير، لأن Commons بيرفض الطلبات السريعة (429)
let index = 0;
function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}
async function worker() {
  while (index < toDownload.length) {
    const id = toDownload[index++];
    try {
      const res = await fetch(meta[id].thumb, { headers: { 'User-Agent': UA } });
      if (res.status === 429) {
        index--;                       // بنحاول تاني بعد شوية
        await sleep(2500);
        continue;
      }
      if (!res.ok) {
        console.log('photo failed', id, res.status);
        continue;
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(path.join(OUT_DIR, id + '.jpg'), buffer);
      if (index % 20 === 0) {
        console.log('downloaded', index, '/', toDownload.length);
      }
      await sleep(120);
    } catch (error) {
      console.log('photo error', id, error.message);
      await sleep(600);
    }
  }
}
await Promise.all([worker(), worker()]);
console.log('done. photos in folder:', fs.readdirSync(OUT_DIR).length);
