/* فحص تباين الألوان (WCAG): بنحسب نسبة التباين لكل زوج ألوان مستخدم فعلاً،
   والحد المطلوب ٤.٥ للنص العادي و٣ للخط الكبير. */
const PAIRS = [
  { name: 'نص فاتح على الخلفية الغامقة', fg: '#f6f1e8', bg: '#0d0b08', min: 4.5 },
  { name: 'الذهبي على الغامق', fg: '#c8a24a', bg: '#0d0b08', min: 4.5 },
  { name: 'الذهبي على الغامق الفاتح', fg: '#c8a24a', bg: '#14110c', min: 4.5 },
  { name: 'نص ٧٥٪ فاتح على الغامق', fg: '#bab4ab', bg: '#0d0b08', min: 4.5 },
  { name: 'نص غامق على الكريمي', fg: '#0d0b08', bg: '#f6f1e8', min: 4.5 },
  // الذهبي الفاتح (#c8a24a) على الكريمي = 4.35 وده أقل من الحد، عشان كده
  // أي نص على خلفية كريمي بيستخدم الذهبي الغامق ده (زي ملف الطباعة).
  { name: 'الذهبي الغامق على الكريمي', fg: '#7a5f1e', bg: '#f6f1e8', min: 4.5 },
  { name: 'نص غامق على الزر الذهبي', fg: '#0d0b08', bg: '#c8a24a', min: 4.5 },
  { name: 'التباين العالي: أبيض على أسود', fg: '#ffffff', bg: '#000000', min: 4.5 },

  // لوحة الصفحة الرئيسية الجديدة (css/site.css)
  { name: 'حبر على عاجي (site)', fg: '#14110e', bg: '#faf6ee', min: 4.5 },
  { name: 'رمادي على عاجي (site)', fg: '#5b544a', bg: '#faf6ee', min: 4.5 },
  { name: 'رمادي على رملي (site)', fg: '#5b544a', bg: '#ece2d2', min: 4.5 },
  { name: 'ذهبي غامق على عاجي (site)', fg: '#7d5a26', bg: '#faf6ee', min: 4.5 },
  { name: 'ذهبي غامق على رملي (site)', fg: '#7d5a26', bg: '#ece2d2', min: 4.5 },
  { name: 'حبر على زر ذهبي (site)', fg: '#14110e', bg: '#b3894a', min: 4.5 },
  { name: 'عاجي على حبر (site)', fg: '#faf6ee', bg: '#14110e', min: 4.5 },
  { name: 'ذهبي فاتح على حبر (site)', fg: '#d8b878', bg: '#14110e', min: 4.5 }
];

function channel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex) {
  const n = hex.replace('#', '');
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

let failed = 0;
PAIRS.forEach(function (pair) {
  const a = luminance(pair.fg);
  const b = luminance(pair.bg);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const ok = ratio >= pair.min;
  if (!ok) {
    failed += 1;
  }
  console.log((ok ? '✓' : '✗') + ' ' + pair.name + ' = ' + ratio.toFixed(2) + ':1 (المطلوب ' + pair.min + ')');
});
console.log('أزواج: ' + PAIRS.length + ' · فاشلة: ' + failed);
