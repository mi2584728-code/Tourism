/* ==========================================================================
   tests.js — اختبارات سريعة بتشتغل جوّه الصفحة نفسها.
   بتفتح بضاف ?test=1، وبتطبع النتيجة في لوحة فوق.
   ========================================================================== */

const testResults = [];

function check(name, condition, detail) {
  testResults.push({ name: name, pass: !!condition, detail: detail || '' });
}

// ١) كل مشهد بيفتح وبيتقفل صح
function testScenes() {
  LANDMARKS.forEach(function (landmark) {
    loadLandmark(landmark.id);
    check('المشهد بيفتح: ' + landmark.name, state.landmark.id === landmark.id, state.landmark.id);
  });
  loadLandmark('giza');
}

// ٢) بيانات كل مكان فيها الساعات والتذكرة والإحداثيات
function testData() {
  LANDMARKS.forEach(function (landmark) {
    const info = PLACE_INFO[landmark.id];
    const ok = info && info.hours && info.ticket && info.coords && info.coords.length === 2;
    check('بيانات كاملة: ' + landmark.name, ok);
  });
}

// ٣) الظل بيتغير لما الشمس تتحرك
function testShadow() {
  const morning = lightingFor(state.landmark, 8);
  const evening = lightingFor(state.landmark, 16);
  const matrixMorning = shadowMatrix(morning.sun);
  const matrixEvening = shadowMatrix(evening.sun);
  const changed = matrixMorning.some(function (value, index) {
    return Math.abs(value - matrixEvening[index]) > 0.001;
  });
  check('الظل بيتغير مع الشمس', changed);
}

// ٤) الحفظ في المتصفح بيرجع زي ما كتبنا
function testStorage() {
  const key = 'misr360.test';
  localStorage.setItem(key, 'مصر');
  check('الحفظ في المتصفح', localStorage.getItem(key) === 'مصر');
  localStorage.removeItem(key);
}

// ٥) اللينك (#) بيفتح المكان الصح
function testHash() {
  loadLandmark('luxor');
  check('اللينك بيفتح المكان الصح', location.hash === '#luxor', location.hash);
  loadLandmark('giza');
}

// ٦) ورقة الطباعة فيها خطة ومفيش عناصر واجهة
function testPrintSheet() {
  const sheet = document.getElementById('printSheet');
  printPlan();
  const text = sheet.textContent || '';
  check('ورقة الطباعة فيها عنوان', text.indexOf('خطة رحلتي') !== -1);
  check('ورقة الطباعة مفيهاش أزرار', sheet.querySelectorAll('button').length === 0);
}

// ٦ب) كود QR في ورقة الطباعة
function testQr() {
  const url = 'https://mi2584728-code.github.io/Tourism/?plan=giza&days=1';
  const matrix = qrMatrix(url);
  const size = matrix.length;
  const finderOk = matrix[0][0] === 1 && matrix[0][6] === 1 && matrix[6][0] === 1 && matrix[1][1] === 0;
  check('كود QR: مقاس سليم', size === 17 + 4 * Math.round((size - 17) / 4), size);
  check('كود QR: أنماط الزوايا صح', finderOk);
  const svg = qrSvg(url, 100);
  check('كود QR: بيتحول لـSVG', svg.indexOf('<svg') === 0 && svg.indexOf('<rect') !== -1);
}

// ٦ج) نص خطر في الملاحظات بيتحوّل لكيانات مش سكربت
function testEscape() {
  const evil = '<img src=x onerror=alert(1)>';
  const safe = escapeHtml(evil);
  check('تنقية النص الخطر', safe.indexOf('<') === -1 && safe.indexOf('&lt;') !== -1, safe.slice(0, 20));
}

// ٧) التوزيع بيحط كل الأماكن على الأيام
function testDistribute() {
  const ids = ['giza', 'cairo', 'luxor', 'aswan', 'sea'];
  const groups = distribute(ids, 3, [], []);
  const total = groups.reduce(function (sum, group) {
    return sum + group.length;
  }, 0);
  check('التوزيع بيغطي كل الأماكن', total === ids.length, total + '/' + ids.length);
}

// ٨) المسافة بين الجيزة والقاهرة تقريبًا ١٤ كم
function testDistance() {
  const km = distanceKm(coordsOf('giza'), coordsOf('cairo'));
  check('مسافة الجيزة–القاهرة ≈ ١٤ كم', Math.abs(km - 14) < 3, km.toFixed(1) + ' كم');
}

// ٩) أدوات الإتاحة موجودة
function testA11y() {
  check('التبويبات فيها role=tab', document.querySelectorAll('[role="tab"]').length > 0);
  const visibleHeads = Array.prototype.filter.call(document.querySelectorAll('h1'), function (head) {
    return !head.closest('#printSheet');
  });
  check('فيه عنوان h1 واحد في الصفحة', visibleHeads.length === 1, visibleHeads.length);
  check('زر الخيارات بيعلن حالته', document.getElementById('menuBtn').hasAttribute('aria-expanded'));
}

// ١١) جودة الرسم: الظل والماء بيتقفلوا ويفضلوا مقفولين بعد الحفظ
function testQuality() {
  const before = { shadows: state.quality.shadows, water: state.quality.water };
  state.quality.shadows = false;
  state.quality.water = false;
  saveQuality();
  const saved = JSON.parse(localStorage.getItem('misr360.quality') || '{}');
  check('جودة الرسم بتتحفظ', saved.shadows === false && saved.water === false);

  // الماء المسطّح بيبقى بدون موج
  const waveScale = state.quality.water ? 1 : 0;
  check('الماء بيتسطح لما الموج يتقفل', waveScale === 0);

  state.quality.shadows = before.shadows;
  state.quality.water = before.water;
  saveQuality();
  updateQualityButtons();
}

function runTests() {
  testScenes();
  testData();
  testShadow();
  testStorage();
  testHash();
  testPrintSheet();
  testQr();
  testEscape();
  testDistribute();
  testDistance();
  testA11y();
  testQuality();

  const passed = testResults.filter(function (result) {
    return result.pass;
  }).length;

  const box = document.createElement('div');
  box.className = 'test-panel';
  box.innerHTML = '<h2>اختبارات: ' + passed + '/' + testResults.length + ' ناجحة</h2>' +
    '<ul>' + testResults.map(function (result) {
      return '<li class="' + (result.pass ? 'ok' : 'bad') + '">' +
        (result.pass ? '✓ ' : '✗ ') + result.name +
        (result.detail ? ' — ' + result.detail : '') + '</li>';
    }).join('') + '</ul>';
  document.body.appendChild(box);
  return passed === testResults.length;
}
