/* build-map.mjs — صفحة خريطة مصر السياحية التفاعلية (٥٣٨):
   بترسم حدود مصر (نفس مسار egypt-map.js) وعليها دبوس لكل محافظة عند متوسط
   إحداثيات معالمها، والدبوس لينك لصفحة المحافظة. وبيطلع تحت الخريطة جدول
   بكل محافظة وعدد معالمها عشان الصفحة تنفع من غير ماوس.
   التشغيل: node scripts/build-map.mjs */
import fs from 'node:fs';

const places = JSON.parse(fs.readFileSync('data/places-build.json', 'utf8'));
const mapSrc = fs.readFileSync('js/egypt-map.js', 'utf8');
const MAP = {
  width: Number((mapSrc.match(/width:(\d+)/) || [])[1]),
  height: Number((mapSrc.match(/height:(\d+)/) || [])[1]),
  minLng: Number((mapSrc.match(/minLng:([\d.]+)/) || [])[1]),
  maxLng: Number((mapSrc.match(/maxLng:([\d.]+)/) || [])[1]),
  minLat: Number((mapSrc.match(/minLat:([\d.]+)/) || [])[1]),
  maxLat: Number((mapSrc.match(/maxLat:([\d.]+)/) || [])[1]),
  path: (mapSrc.match(/path:"([^"]+)"/) || [])[1]
};

const govSrc = fs.readFileSync('scripts/build-govs.mjs', 'utf8');
const GOVS = [];
const re = /slug: '([a-z-]+)',\s*\n\s*name: '([^']+)'/g;
let m;
while ((m = re.exec(govSrc)) !== null) { GOVS.push({ slug: m[1], name: m[2] }); }

/* متوسط الإحداثيات لكل محافظة = مركز تقريبي للدبوس. */
const groups = new Map();
places.forEach(function (p) {
  if (!p.gov || !p.lat || !p.lng) { return; }
  const g = groups.get(p.gov) || { lat: 0, lng: 0, n: 0 };
  g.lat += p.lat; g.lng += p.lng; g.n += 1;
  groups.set(p.gov, g);
});

const sx = MAP.width / (MAP.maxLng - MAP.minLng);
const sy = MAP.height / (MAP.maxLat - MAP.minLat);
const AR = function (n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };

/* صفحة سيناء بتغطي محافظتين في البيانات (شمال وجنوب)، فبنجمعهم في دبوس واحد (٥٣٨). */
const ALIAS = { 'سيناء': ['جنوب سيناء', 'شمال سيناء'] };

const pins = [];
const rows = [];
GOVS.forEach(function (gov) {
  const g = (ALIAS[gov.name] || [gov.name]).reduce(function (acc, name) {
    const part = groups.get(name);
    if (!part) { return acc; }
    return { lat: acc.lat + part.lat, lng: acc.lng + part.lng, n: acc.n + part.n };
  }, { lat: 0, lng: 0, n: 0 });
  if (!g || !g.n) { return; }
  const lat = g.lat / g.n;
  const lng = g.lng / g.n;
  const x = ((lng - MAP.minLng) * sx).toFixed(1);
  const y = ((MAP.maxLat - lat) * sy).toFixed(1);
  pins.push('      <a href="gov/' + gov.slug + '.html" class="pin" aria-label="محافظة ' + gov.name + ' — ' + AR(g.n) + ' معلم على الموقع">' +
    '<circle cx="' + x + '" cy="' + y + '" r="7"></circle><title>' + gov.name + ' — ' + AR(g.n) + ' معلم</title></a>');
  rows.push('        <li><a href="gov/' + gov.slug + '.html">' + gov.name + '</a> <span>' + AR(g.n) + ' معلم</span></li>');
});

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>خريطة مصر السياحية · ${AR(GOVS.length)} محافظة على خريطة واحدة · مصر ٣٦٠</title>
  <meta name="description" content="خريطة مصر السياحية: دبوس لكل محافظة، اضغط عليه تفتح صفحة المحافظة بمعالمها. ${AR(places.length)} معلم على الخريطة.">
  <link rel="stylesheet" href="style.min.css">
  <link rel="icon" href="assets/icons/icon-192.png">
</head>
<body class="doc">
  <header class="doc-head">
    <a class="back" href="./">رجوع للمشهد</a>
    <h1>خريطة مصر السياحية</h1>
    <p>دبوس لكل محافظة عند مركز معالمها. اضغط على الدبوس تفتح صفحة المحافظة، أو اختار من القايمة تحت.</p>
  </header>
  <main class="legal">
    <section>
      <div class="map-box">
        <svg viewBox="0 0 ${MAP.width} ${MAP.height}" role="img" aria-label="خريطة مصر وفيها دبوس لكل محافظة">
          <path class="map-land" d="${MAP.path}"></path>
${pins.join('\n')}
        </svg>
      </div>
      <h2>المحافظات</h2>
      <ul class="map-list">
${rows.join('\n')}
      </ul>
      <p>الخريطة حدود عامة، والدبوس عند متوسط إحداثيات معالم المحافظة — مش مركز إداري رسمي. الخريطة التفصيلية لكل معلم في <a href="places.html">صفحة المعالم</a>.</p>
    </section>
  </main>
  <footer class="doc-foot">
    <a href="./">المشهد</a> · <a href="places.html">كل المعالم</a> · <a href="tickets.html">أسعار التذاكر</a> · <a href="pages.html">كل الصفحات</a>
  </footer>
<style>
/* خريطة المحافظات (٥٣٨): حدود بخط ذهبي ودبابيس قابلة للضغط، وبتكبر على الموبايل. */
.map-box { max-width: 560px; margin: 0 auto 18px; }
.map-box svg { width: 100%; height: auto; display: block; }
.map-land { fill: rgba(200, 162, 74, 0.10); stroke: var(--gold); stroke-width: 2; }
.pin circle { fill: var(--gold); stroke: #14110c; stroke-width: 2; transition: r 0.15s ease; }
.pin:hover circle, .pin:focus-visible circle { r: 10; fill: #f0d79a; }
.map-list { columns: 2; column-gap: 22px; padding-inline-start: 20px; }
.map-list li { break-inside: avoid; margin-bottom: 6px; }
.map-list span { opacity: 0.7; font-size: 13.5px; }
@media (max-width: 520px) { .map-list { columns: 1; } }
</style>
<script>
/* نسخة نصية بلينك (٨٣٦): ?plain=1 بتفتح الصفحة نص بس. */
if (location.search.indexOf("plain=1") !== -1) { document.body.classList.add("plain-mode"); }
</script>
</body>
</html>
`;
fs.writeFileSync('map.html', html);
console.log('✓ map.html — ' + pins.length + ' محافظة · ' + places.length + ' معلم');
