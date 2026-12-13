/* بنجيب صورة غلاف كبيرة لمحافظة من نفس صورة المعلم المرخّصة اللي عندنا،
   ببساطة بنكبّر مقاس الكومونز من 960 لـ1600 بكسل. مفيش مصدر جديد ولا ترخيص جديد. */
import fs from 'node:fs';

const UA = 'TourismProject/1.0 (educational project; contact mi2584728@gmail.com)';
const WANT = [
  { slug: 'minya', qid: 'Q817286' },
  { slug: 'sohag', qid: 'Q192268' },
  { slug: 'qena', qid: 'Q29019' },
  { slug: 'asyut', qid: 'Q690841' },
  { slug: 'asyut2', qid: 'Q2177194' },
  { slug: 'beheira', qid: 'Q3320218' }
];

const meta = JSON.parse(fs.readFileSync('data/raw/photo-meta.json', 'utf8'));

for (const w of WANT) {
  const m = meta[w.qid];
  if (!m || !m.thumb) { console.log('✗ مفيش صورة', w.qid); continue; }
  const big = m.thumb.replace(/\/\d+px-/, '/1600px-');
  const res = await fetch(big, { headers: { 'User-Agent': UA } });
  if (!res.ok) { console.log('✗', w.slug, res.status); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync('assets/heroes/wide/' + w.slug + '.jpg', buf);
  console.log('↓', w.slug, Math.round(buf.length / 1024) + 'KB', '·', m.title, '·', m.license);
  await new Promise(function (r) { setTimeout(r, 700); });
}
