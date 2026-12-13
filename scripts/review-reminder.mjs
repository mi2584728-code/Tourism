/* review-reminder.mjs — مراجعة شهرية للبيانات (٨٥٤):
   بيقرا تواريخ المراجعة المكتوبة في js/data.js (ticketDate) وبيقارنها بالشهر الحالي،
   ويطلّع اللي فات عليه ٣ شهور أو أكتر عشان يتراجع. مش بيفشل النشر — تقرير بس.
   التشغيل: node scripts/review-reminder.mjs */
import fs from 'node:fs';

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const OLD_AFTER_MONTHS = 3;

/* الأرقام الهندية اللي في الملف (٠-٩) بنحوّلها لأرقام عادية عشان نقدر نحسب. */
function toLatin(text) {
  return text.replace(/[\u0660-\u0669]/g, function (d) {
    return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  });
}

const src = fs.readFileSync('js/data.js', 'utf8');
const now = new Date();
const rows = [];

/* كل بلوك بيبدأ بمفتاح المحافظة وبعده سطر ticketDate. */
const blocks = src.split(/\n  ([a-zA-Z_]+): \{/).slice(1);
for (let i = 0; i < blocks.length; i += 2) {
  const key = blocks[i];
  const dateLine = (blocks[i + 1].match(/ticketDate:\s*'([^']+)'/) || [])[1] || '';
  const plain = toLatin(dateLine);
  const monthIndex = MONTHS.findIndex(function (m) { return plain.indexOf(m) !== -1; });
  const year = (plain.match(/(20\d{2})/) || [])[1];

  if (monthIndex === -1 || !year) {
    rows.push({ key: key, date: dateLine, state: 'بدون تاريخ' });
    continue;
  }
  const months = (now.getFullYear() - Number(year)) * 12 + (now.getMonth() - monthIndex);
  rows.push({ key: key, date: dateLine, months: months,
    state: months >= OLD_AFTER_MONTHS ? 'فات عليه ' + months + ' شهر' : 'حديث' });
}

const due = rows.filter(function (r) { return r.state !== 'حديث'; });

console.log('مراجعة البيانات — ' + now.toISOString().slice(0, 10));
console.log('إجمالي البلوكات: ' + rows.length + ' · محتاجة مراجعة: ' + due.length);
due.forEach(function (r) { console.log('  · ' + r.key + ' — ' + (r.date || '(فاضي)') + ' — ' + r.state); });
console.log(due.length === 0 ? '✓ كله حديث.' : 'الخطوات في docs/data-review.md');
