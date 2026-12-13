/* ==========================================================================
   search.js — تطبيع عربي وتصحيح إملائي بسيط للبحث (٢٤٥).
   الفايل صغير ومستقل عشان الصفحة الرئيسية تستخدمه في الاختبارات
   وصفحة الأماكن تستخدمه في البحث.
   ========================================================================== */

/* تطبيع عربي بسيط (٢٤٥): نشيل التشكيل والتطويل، ونوحّد الألف والتاء
   المربوطة والياء، عشان «الاقصر» و«الأقصر» و«اقصر» كلهم يوصلوا لنفس المكان. */
function normalizeAr(text) {
  return (text || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/* مسافة ليفنشتاين: أقل عدد حروف نغيّرها عشان كلمة تبقى كلمة تانية.
   بنستخدمها للتصحيح الإملائي البسيط: فرق حرف واحد بس. */
function editDistance(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const grid = [];
  for (let i = 0; i < rows; i += 1) {
    grid.push([i]);
  }
  for (let j = 1; j < cols; j += 1) {
    grid[0][j] = j;
  }
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      grid[i][j] = Math.min(grid[i - 1][j] + 1, grid[i][j - 1] + 1, grid[i - 1][j - 1] + cost);
    }
  }
  return grid[rows - 1][cols - 1];
}

function matchesQuery(place, query, normalized) {
  const ar = normalizeAr(place.ar);
  const en = (place.en || '').toLowerCase();
  if (ar.indexOf(normalized) !== -1 || en.indexOf(query) !== -1) {
    return true;
  }
  /* تصحيح إملائي بسيط: الكلمة الطويلة اللي فرقها حرف واحد عن الاسم. */
  if (normalized.length >= 4 && editDistance(ar, normalized) <= 1) {
    return true;
  }
  return normalized.length >= 4 && ar.split(' ').some(function (word) {
    return word.length >= 4 && editDistance(word, normalized) <= 1;
  });
}

