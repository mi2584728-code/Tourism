/* check-content.mjs — فحص المحتوى قبل النشر:
   ١) كارت صورته خريطة/رسمة/شعار = مرفوض.
   ٢) صيغة العدد في صفحات المحافظات لازم تطابق العدد (مفرد/مثنى/جمع/تمييز).
   ٣) أي عدد معالم مكتوب في نص الصفحات لازم يساوي العدد الحقيقي في data/places.json
   التشغيل: node scripts/check-content.mjs */
import fs from 'node:fs';

const places = JSON.parse(fs.readFileSync('data/places.json', 'utf8'));
const pm = JSON.parse(fs.readFileSync('data/raw/photo-meta.json', 'utf8'));
const byId = new Map(places.map(function (p) { return [p.id, p]; }));

const BAD_PHOTO = /plan|map|logo|drawing|timEA|painting|engraving|sketch|\.png|\.svg/i;
const NUM_WORD = { 3: 'ثلاثة', 4: 'أربعة', 5: 'خمسة', 6: 'ستة', 7: 'سبعة', 8: 'ثمانية', 9: 'تسعة', 10: 'عشرة' };
const AR = function (n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };

let bad = 0;
const govFiles = fs.readdirSync('gov').filter(function (f) { return /\.html$/.test(f) && f.indexOf('_') !== 0; });

govFiles.forEach(function (file) {
  if (file === 'index.html') { return; }
  const html = fs.readFileSync('gov/' + file, 'utf8');

  // ١) صور الكروت
  const imgs = html.match(/assets\/places\/(Q\d+)\.jpg/g) || [];
  new Set(imgs).forEach(function (src) {
    const qid = src.match(/Q\d+/)[0];
    const title = (pm[qid] || {}).title || '';
    if (BAD_PHOTO.test(title)) { console.log('✗ صورة مش مكان: ' + file + ' · ' + qid + ' · ' + title); bad++; }
  });

  // ٢) صيغة العدد: نقارن السطر بالصيغة الصح لعدد معالم المحافظة الحقيقي
  const line = (html.match(/class="check-count">([^<]+)</) || [])[1] || '';
  /* أسماء المحافظات في البيانات + الأسماء المجمّعة (زي «سيناء») اللي ليها صفحة واحدة. */
  const GOV_NAMES = Array.from(new Set(places.map(function (p) { return p.gov; })
    .concat(['سيناء']))).filter(Boolean).sort(function (a, b) { return b.length - a.length; });
  const govName = GOV_NAMES.find(function (n) { return line.indexOf('في ' + n + ' ') === 0; }) || '';
  /* صفحة سيناء بتغطي محافظتين في البيانات (شمال وجنوب)، فبنعدّ الاتنين مع بعض. */
  const ALIAS = { 'سيناء': ['جنوب سيناء', 'شمال سيناء'] };
  const govNames = ALIAS[govName] || [govName];
  const real = places.filter(function (p) { return govNames.indexOf(p.gov) !== -1; }).length;
  let want = '';
  if (real === 1) { want = 'في ' + govName + ' معلم واحد موثق على الموقع.'; }
  else if (real === 2) { want = 'في ' + govName + ' معلمان موثقان على الموقع بالكامل.'; }
  else if (real <= 10) { want = 'في ' + govName + ' ' + NUM_WORD[real] + ' معالم موثقة على الموقع بالكامل.'; }
  else { want = 'في ' + govName + ' ' + AR(real) + ' معلمًا موثقًا على الموقع بالكامل.'; }
  if (!govName) { console.log('· اسم محافظة مش مطابق لبيانات المعالم: ' + file + ' → ' + line.trim()); return; }
  if (!line) { console.log('✗ مفيش سطر عدد: ' + file); bad++; }
  else if (line.trim().indexOf(want) !== 0) { console.log('✗ صيغة عدد غلط: ' + file + ' → ' + line.trim() + ' | المتوقع: ' + want); bad++; }

  // ٣) عدد المعالم المكتوب = الحقيقي
  const stated = html.match(/في\s+\S+\s+([٠-٩]+)\s+معلم/);
  if (stated) {
    const shown = Number(stated[1].replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }));
    if (shown > places.length) { console.log('✗ عدد أكبر من الحقيقي: ' + file + ' → ' + shown); bad++; }
  }
});

// ٣) أرقام المعالم في الصفحات الثابتة
const total = AR(places.length);
['index.html', 'about.html', 'tour.html'].forEach(function (f) {
  const html = fs.readFileSync(f, 'utf8');
  const found = (html.match(/[٠-٩]{3}\s*(?:معلم|مكان)/g) || []).map(function (s) { return s.match(/[٠-٩]{3}/)[0]; });
  new Set(found).forEach(function (num) {
    if (num !== total) { console.log('✗ رقم قديم في ' + f + ': ' + num + ' (الحقيقي ' + total + ')'); bad++; }
  });
});

/* ٤) الأرقام المخلوطة (٨٣٢): نص عربي فيه أرقام هندية (٠-٩) وأرقام لاتينية (0-9)
   في نفس الجملة = قارئ بيلخبط. المسموح: اسم العلامة «مصر ٣٦٠ EGYPT 360»،
   وأي كود محصور في <code dir="ltr"> أو <bdi dir="ltr">. */
const AR_DIGIT = /[\u0660-\u0669]/;
const LAT_DIGIT = /[0-9]/;
const pages = fs.readdirSync('.').filter(function (f) { return /\.html$/.test(f); });

pages.forEach(function (file) {
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<code[\s\S]*?<\/code>/g, ' ')
    .replace(/<bdi[\s\S]*?<\/bdi>/g, ' ');
  const nodes = html.replace(/<[^>]+>/g, '\n').split('\n');
  nodes.forEach(function (node) {
    const text = node.trim();
    if (text.indexOf('EGYPT 360') !== -1) { return; }
    if (AR_DIGIT.test(text) && LAT_DIGIT.test(text)) {
      console.log('✗ أرقام مخلوطة: ' + file + ' · ' + text.slice(0, 80));
      bad++;
    }
  });
});

/* ٥) نصوص بديلة للمخططات (٨٢٧): كل <svg> لازم يقول هو إيه (role="img" + aria-label)
   أو يتعلّم إنه زخرفة (aria-hidden="true"). مفيش SVG سايب من غير قرار. */
const svgPages = fs.readdirSync('.').filter(function (f) { return /\.html$/.test(f); })
  .concat(fs.readdirSync('gov').filter(function (f) { return /\.html$/.test(f); }).map(function (f) { return 'gov/' + f; }))
  .concat(fs.readdirSync('place').filter(function (f) { return /\.html$/.test(f); }).map(function (f) { return 'place/' + f; }));

svgPages.forEach(function (file) {
  const html = fs.readFileSync(file, 'utf8');
  const tags = html.match(/<svg[^>]*>/g) || [];
  tags.forEach(function (tag) {
    if (tag.indexOf('aria-hidden') !== -1) { return; }
    if (tag.indexOf('role="img"') !== -1 && tag.indexOf('aria-label') !== -1) { return; }
    console.log('✗ SVG من غير وصف ولا aria-hidden: ' + file + ' · ' + tag.slice(0, 70));
    bad++;
  });
});

/* ٦) لينكات الخطة (٥٠٢): أي id في ?plan= لازم يكون مفتاح موجود في PLACE_INFO
   جوه js/data.js — وإلا المخطط بيرميه من غير ما يقول لحد. */
const dataSrc = fs.readFileSync('js/data.js', 'utf8');
const PLAN_KEYS = new Set((dataSrc.split(/\n  ([a-z_]+): \{/).slice(1)
  .filter(function (_, i) { return i % 2 === 0; })));

fs.readdirSync('.').filter(function (f) { return /\.html$/.test(f); }).forEach(function (file) {
  const html = fs.readFileSync(file, 'utf8');
  const links = html.match(/[?&]plan=[^"'&]+/g) || [];
  links.forEach(function (link) {
    link.replace(/^[?&]plan=/, '').split(',').forEach(function (id) {
      if (id && !PLAN_KEYS.has(id)) {
        console.log('✗ مكان مش موجود في الخطة: ' + file + ' · ' + id);
        bad++;
      }
    });
  });
});

/* ٧) المدى الرقمي (٦–٨، ٠٧:٠٠–١٦:٠٠): لازم يكون جوه bdi dir=ltr، وإلا بيتقري
   من الكبير للصغير في نص عربي. الحارس بيمسك أي مدى سايب بره العزل. */
const RANGE_RE = /[\u0660-\u0669]+(?::[\u0660-\u0669]+)?\s*–\s*[\u0660-\u0669]+(?::[\u0660-\u0669]+)?/g;
const guardPages = fs.readdirSync('.').filter(function (f) { return /\.html$/.test(f); })
  .concat(fs.readdirSync('gov').filter(function (f) { return /\.html$/.test(f); }).map(function (f) { return 'gov/' + f; }))
  .concat(fs.readdirSync('place').filter(function (f) { return /\.html$/.test(f); }).map(function (f) { return 'place/' + f; }));

guardPages.forEach(function (file) {
  const html = fs.readFileSync(file, 'utf8').replace(/<bdi[^>]*>[\s\S]*?<\/bdi>/g, '');
  const found = html.match(RANGE_RE) || [];
  if (found.length) {
    console.log('✗ مدى مش معزول: ' + file + ' · ' + found.slice(0, 3).join(' · '));
    bad++;
  }
});

/* ٨) نسبة نص ويكيبيديا (٨٦٠): أي صفحة فيها وصف من ويكيبيديا لازم يبقى فيها سطر
   الرخصة CC BY-SA 4.0 ولينك المقال. من غير كده يبقى نص منسوخ من غير نسبة. */
const placeFiles = fs.readdirSync('place').filter(function (f) { return /\.html$/.test(f); });
placeFiles.forEach(function (file) {
  const html = fs.readFileSync('place/' + file, 'utf8');
  if (html.indexOf('class="place-about"') === -1) { return; }
  if (html.indexOf('CC BY-SA 4.0') === -1 || html.indexOf('ar.wikipedia.org/wiki/Special:EntityPage/') === -1) {
    console.log('✗ وصف من غير نسبة: place/' + file);
    bad++;
  }
});

/* ٩) ترتيب العناوين (٨٢١): صفحة واحدة = h1 واحد، ومفيش قفزة في المستوى
   (h2 → h4 ممنوع). قارئ الشاشة بيعتمد على الترتيب ده في التنقل. */
const headPages = fs.readdirSync('.').filter(function (f) { return /\.html$/.test(f); })
  .concat(fs.readdirSync('gov').filter(function (f) { return /\.html$/.test(f); }).map(function (f) { return 'gov/' + f; }))
  .concat(fs.readdirSync('place').filter(function (f) { return /\.html$/.test(f); }).map(function (f) { return 'place/' + f; }));

headPages.forEach(function (file) {
  const html = fs.readFileSync(file, 'utf8');
  const levels = (html.match(/<h[1-6][\s>]/g) || []).map(function (tag) { return Number(tag[2]); });
  const h1 = levels.filter(function (n) { return n === 1; }).length;
  if (h1 !== 1) {
    console.log('✗ عدد h1 مش ١: ' + file + ' · ' + h1);
    bad++;
    return;
  }
  let prev = null;
  for (let i = 0; i < levels.length; i++) {
    if (prev && levels[i] > prev + 1) {
      console.log('✗ قفزة في العناوين: ' + file + ' · h' + prev + ' → h' + levels[i]);
      bad++;
      return;
    }
    prev = levels[i];
  }
});

console.log(bad === 0 ? '✓ المحتوى سليم: ' + govFiles.length + ' صفحة محافظة · ' + places.length + ' معلم' : 'مشاكل: ' + bad);
process.exit(bad === 0 ? 0 : 1);
