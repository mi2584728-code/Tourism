/* فحص innerHTML: بنطلّع كل سطر بيحط HTML، وبنشوف هل النص اللي جواه متغيّر
   (يعني محتاج escapeHtml) ولا ثابت. الهدف إن مفيش نص جاي من المستخدم يتحقن. */
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '..', 'js');
const files = fs.readdirSync(dir).filter(function (name) {
  return name.endsWith('.js') && name !== 'tests.js' && name !== 'places.js';
});

let total = 0;
let risky = 0;
files.forEach(function (name) {
  const lines = fs.readFileSync(path.join(dir, name), 'utf8').split('\n');
  lines.forEach(function (line, index) {
    if (!/\.innerHTML\s*=/.test(line) && !/\.insertAdjacentHTML\(/.test(line)) {
      return;
    }
    total += 1;
    // لو السطر فيه escapeHtml أو HTML.stringify أو قيمة محسوبة آمنة، مش خطر
    const safe = /escapeHtml|textContent|createElement|Number\(|Math\.|String\(/.test(line);
    if (!safe) {
      risky += 1;
      console.log(name + ':' + (index + 1) + ' — ' + line.trim().slice(0, 110));
    }
  });
});
console.log('سطور innerHTML: ' + total + ' · محتاجة مراجعة: ' + risky);
