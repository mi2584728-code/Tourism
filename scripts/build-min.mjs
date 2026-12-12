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

// تحويل مسارات السكربتات في الصفحات
const pages = fs.readdirSync(root).filter(function (name) {
  return name.endsWith('.html');
});
let rewritten = 0;
pages.forEach(function (name) {
  const file = path.join(root, name);
  const html = fs.readFileSync(file, 'utf8');
  const next = html.replace(/src="js\/(?!min\/)([a-z-]+\.js)"/g, 'src="js/min/$1"');
  if (next !== html) {
    fs.writeFileSync(file, next);
    rewritten += 1;
  }
});

console.log('ملفات مضغوطة: ' + files.length);
console.log('الحجم قبل: ' + Math.round(before / 1024) + ' KB · بعد: ' + Math.round(after / 1024) + ' KB');
console.log('صفحات اتحدّثت: ' + rewritten);
