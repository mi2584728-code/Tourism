// بناء نسخة الإنتاج: بنضغط كل ملفات js/ في js/min/ وبعدها بنحوّل صفحات HTML
// تقرأ من js/min/. الملفات الأصلية بتفضل زي ما هي عشان الكود يتقري ويتشرح.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const jsDir = path.join(root, 'js');
const outDir = path.join(jsDir, 'min');
fs.mkdirSync(outDir, { recursive: true });

const files = fs.readdirSync(jsDir).filter(function (name) {
  return name.endsWith('.js') && name !== 'tests.js';
});

let before = 0;
let after = 0;
files.forEach(function (name) {
  const src = path.join(jsDir, name);
  const out = path.join(outDir, name);
  const code = execFileSync('npx', ['--yes', 'terser', src, '--compress', '--mangle', '--comments', 'false'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  });
  fs.writeFileSync(out, code);
  before += fs.statSync(src).size;
  after += fs.statSync(out).size;
});

/* تصغير CSS (٨٧٣): بنشيل التعليقات والمسافات الزيادة، وبنكتب نسخة .min.css،
   والصفحات بتقرا منها. الملف الأصلي بيفضل زي ما هو عشان الكود يتقري. */
function minifyCss(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};:,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

const cssFiles = ['style.css'].concat(
  fs.readdirSync(path.join(root, 'css')).filter(function (name) {
    /* ملفات .min.css ناتجة من البناء نفسه، مش مصدر. */
    return name.endsWith('.css') && !name.endsWith('.min.css');
  }).map(function (name) { return path.join('css', name); })
);
let cssBefore = 0;
let cssAfter = 0;
cssFiles.forEach(function (rel) {
  const src = path.join(root, rel);
  const out = path.join(root, rel.replace(/\.css$/, '.min.css'));
  const original = fs.readFileSync(src, 'utf8');
  const small = minifyCss(original);
  /* حارس (طلب محمد): لو التصغير رجّع فاضي أو نص ناقص، البناء يقف بصوت عالي
     بدل ما ينشر ستايل مقطوع على ٩٤١ صفحة. */
  const openBraces = (small.match(/\{/g) || []).length;
  const closeBraces = (small.match(/\}/g) || []).length;
  if (!small || small.length < original.length * 0.5 || openBraces !== closeBraces) {
    throw new Error('تصغير CSS فشل في ' + rel + ' — الأصل ' + original.length +
      ' حرف، الناتج ' + small.length + ' حرف، أقواس ' + openBraces + '/' + closeBraces);
  }
  fs.writeFileSync(out, small);
  cssBefore += original.length;
  cssAfter += small.length;
});

// تحويل مسارات السكربتات في الصفحات
const pages = fs.readdirSync(root).filter(function (name) {
  return name.endsWith('.html');
});
let rewritten = 0;
pages.forEach(function (name) {
  const file = path.join(root, name);
  const html = fs.readFileSync(file, 'utf8');
  const next = html
    .replace(/src="js\/(?!min\/)([a-z-]+\.js)"/g, 'src="js/min/$1"')
    /* CSS المضغوط (٨٧٣) — بما فيها المسارات النسبية زي ../style.css */
    .replace(/href="((?:\.\.\/)?(?:css\/)?[a-z-]+)\.css"/g, 'href="$1.min.css"');
  if (next !== html) {
    fs.writeFileSync(file, next);
    rewritten += 1;
  }
});

console.log('ملفات مضغوطة: ' + files.length);
console.log('الحجم قبل: ' + Math.round(before / 1024) + ' KB · بعد: ' + Math.round(after / 1024) + ' KB');
console.log('CSS قبل: ' + Math.round(cssBefore / 1024) + ' KB · بعد: ' + Math.round(cssAfter / 1024) + ' KB');
console.log('صفحات اتحدّثت: ' + rewritten);
