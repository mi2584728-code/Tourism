/* build-content-log.mjs — بيسجّل تغييرات المحتوى لوحدها (٨٥٥): إيه اللي
   اتغير في البيانات وصفحات المعالم والمحافظات، مش الكود.
   التشغيل: node scripts/build-content-log.mjs */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

/* الملفات اللي بتعتبر «محتوى». */
const PATHS = ['data/raw', 'place', 'gov', 'api'];

const log = execFileSync('git', [
  'log', '--date=short', '--pretty=format:%h|%ad|%s', '-n', '60', '--'
].concat(PATHS), { encoding: 'utf8' });

const rows = log.split('\n').filter(Boolean).map(function (line) {
  const parts = line.split('|');
  return { hash: parts[0], date: parts[1], subject: parts.slice(2).join('|') };
});

const arDate = function (date) {
  return date;
};

const lines = [
  '# سجل تغييرات المحتوى',
  '',
  'الملف ده بيتولّد أوتوماتيك من `scripts/build-content-log.mjs`:',
  'آخر ٦٠ كوميت لمسوا البيانات أو صفحات المعالم أو المحافظات (مش الكود).',
  '',
  '| التاريخ | التغيير | الكوميت |',
  '| --- | --- | --- |'
].concat(rows.map(function (row) {
  return '| ' + arDate(row.date) + ' | ' + row.subject + ' | `' + row.hash + '` |';
}));

fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/content-changelog.md', lines.join('\n') + '\n');
console.log('docs/content-changelog.md · كوميتات محتوى:', rows.length);
