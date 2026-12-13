/* check-build.mjs — بيتأكد إن ملفات .min.css اللي على القرص مطابقة لتصغير
   الملفات المصدر دلوقتي (حارس النشر). لو البناء وقف قبل ما يكتب النسخة
   المضغوطة، الفحص ده بيمسكها قبل الـpush.
   التشغيل: node scripts/check-build.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { minifyCss } from './lib/minify-css.mjs';

const root = path.resolve(import.meta.dirname, '..');
const sources = ['style.css'].concat(
  fs.readdirSync(path.join(root, 'css'))
    .filter(function (name) { return name.endsWith('.css') && !name.endsWith('.min.css'); })
    .map(function (name) { return path.join('css', name); })
);

let stale = 0;
sources.forEach(function (rel) {
  const outRel = rel.replace(/\.css$/, '.min.css');
  const outPath = path.join(root, outRel);
  const expected = minifyCss(fs.readFileSync(path.join(root, rel), 'utf8'));
  if (!fs.existsSync(outPath)) {
    console.log('✗ ناقص: ' + outRel);
    stale += 1;
    return;
  }
  const actual = fs.readFileSync(outPath, 'utf8');
  if (actual !== expected) {
    console.log('✗ قديم: ' + outRel + ' (' + actual.length + ' حرف، المفروض ' + expected.length + ')');
    stale += 1;
  }
});

/* صفحات المعالم والمحافظات لازم تشير للنسخة المضغوطة. */
const mustLink = [
  ['place/Q1004589.html', '../style.min.css'],
  ['gov/cairo.html', '../css/site.min.css']
];
mustLink.forEach(function (pair) {
  if (!fs.existsSync(pair[0])) {
    return;
  }
  if (fs.readFileSync(pair[0], 'utf8').indexOf(pair[1]) === -1) {
    console.log('✗ ' + pair[0] + ' مش بيشير لـ' + pair[1]);
    stale += 1;
  }
});

console.log(stale
  ? '✗ البناء مش متزامن — شغّل node scripts/build-min.mjs قبل النشر'
  : '✓ ملفات CSS المضغوطة مطابقة للمصدر (' + sources.length + ' ملف)');
process.exitCode = stale ? 1 : 0;
