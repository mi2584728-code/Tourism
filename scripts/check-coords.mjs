/* check-coords.mjs — بيتأكد إن كل إحداثي في الموقع جوه حدود مصر (٨٤٣).
   التشغيل: node scripts/check-coords.mjs */
import fs from 'node:fs';

/* حدود مصر التقريبية: من خط عرض ٢٢ لـ٣١٫٧، وخط طول ٢٤٫٦ لـ٣٦٫٩. */
const BOUNDS = { minLat: 22, maxLat: 31.7, minLng: 24.6, maxLng: 36.9 };

const data = JSON.parse(fs.readFileSync('api/places.json', 'utf8')).places;
const bad = data.filter(function (place) {
  const inside = place.lat >= BOUNDS.minLat && place.lat <= BOUNDS.maxLat &&
    place.lng >= BOUNDS.minLng && place.lng <= BOUNDS.maxLng;
  /* اللي بره الحدود ومعلّم بـoutside_egypt مسجّل ومقصود، مش خطأ. */
  return !inside && !place.outside_egypt;
});

bad.slice(0, 10).forEach(function (place) {
  console.log('بره الحدود:', place.id, place.name, place.lat, place.lng);
});
const flagged = data.filter(function (place) { return place.outside_egypt; }).length;
console.log(bad.length
  ? '✗ إحداثيات بره مصر: ' + bad.length + ' من ' + data.length
  : '✓ كل الإحداثيات جوه حدود مصر: ' + (data.length - flagged) + ' معلم · ومعلّم بره مصر: ' + flagged);
process.exitCode = bad.length ? 1 : 0;
