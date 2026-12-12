/* فحص التعليقات: كل دالة لازم يكون فوقها سطر تعليق بالعربي يشرحها.
   التشغيل: node scripts/check-comments.mjs */
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '..', 'js');
const files = fs.readdirSync(dir).filter(function (name) {
  return name.endsWith('.js') && name !== 'tests.js';
});

let total = 0;
let missing = 0;
files.forEach(function (name) {
  const lines = fs.readFileSync(path.join(dir, name), 'utf8').split('\n');
  lines.forEach(function (line, index) {
    const match = /^\s*(?:export\s+)?function\s+([A-Za-z0-9_]+)/.exec(line);
    if (!match) {
      return;
    }
    total += 1;
    const above = lines[index - 1] || '';
    const commented = /^\s*(\/\/|\/\*|\*)/.test(above);
    if (!commented) {
      missing += 1;
      console.log(name + ':' + (index + 1) + ' — ' + match[1]);
    }
  });
});
console.log('دوال: ' + total + ' · بدون تعليق: ' + missing);
