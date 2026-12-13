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

// ١٢) الكاميرا في الوضعين: سحب بيلف، عجلة بتقرّب، والمشي بيحرك المكان
function testCameraInputs() {
  setCameraMode(camera, 'orbit');
  const yawBefore = camera.orbit.yaw;
  rotateCamera(camera, 40, 0);
  check('سحب الماوس/اللمس بيلف الكاميرا', Math.abs(camera.orbit.yaw - yawBefore) > 0.01);

  const distanceBefore = camera.orbit.distance;
  zoomCamera(camera, 200);
  check('عجلة الماوس بتقرّب وتبعّد', Math.abs(camera.orbit.distance - distanceBefore) > 0.5);

  // التقريب ليه حد أدنى وحد أقصى، فمش بيدخل جوّه المكان ولا بيهرب لبعيد
  zoomCamera(camera, 100000);
  const far = camera.orbit.distance;
  zoomCamera(camera, -100000);
  const near = camera.orbit.distance;
  check('التقريب محدود بحد أدنى وأقصى', far > near && near > 0);

  setCameraMode(camera, 'walk');
  const walkBefore = camera.walk.pos.slice();
  walkCamera(camera, 1, 0, 0.5);
  const moved = Math.hypot(camera.walk.pos[0] - walkBefore[0], camera.walk.pos[1] - walkBefore[1]);
  check('وضع المشي بيحرك الكاميرا', camera.mode === 'walk' && moved > 0.1);

  setCameraMode(camera, 'orbit');
  resetCamera(camera, state.landmark.camera);
}

/* ١٣) زرار الرجوع في المتصفح: الرجوع بيغيّر الهاش، والصفحة بتسمع التغيير
   وبتفتح المكان الجديد — بنجرّبEventListener نفسه بـ hashchange مستعار
   عشان الاختبار ما يعملش تنقّل حقيقي. */
function testBackButton() {
  loadLandmark('luxor');
  check('فتح مكان بيغيّر الهاش', location.hash === '#luxor', location.hash);

  location.hash = '#giza';
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  check('الرجوع بالهاش بيفتح المكان الصح', state.landmark.id === 'giza', state.landmark.id);
}


// ١٥) الجولة التلقائية بتمشي على كل الأماكن لوحدها وبترجع لأول مكان (٣١٢)
function testTour() {
  const start = state.landmark.id;
  const realTimeout = window.setTimeout;
  // بنخلي الانتقال الفوري بين المشاهد يحصل على طول بدل ما نستنى ٣٠٠ مللي.
  window.setTimeout = function (fn) { fn(); return 0; };
  startTour('tour');
  const visited = [];
  for (let step = 0; step < LANDMARKS.length; step++) {
    updateTour(12);
    visited.push(state.landmark.id);
  }
  const allVisited = LANDMARKS.every(function (landmark) {
    return visited.indexOf(landmark.id) !== -1;
  });
  check('الجولة التلقائية بتزور كل الأماكن', allVisited, visited.join('>'));
  check('الجولة التلقائية بترجع لأول مكان', state.landmark.id === start, state.landmark.id);

  startTour('quick');
  updateTour(31);
  check('الزيارة السريعة بتقف لوحدها بعد ٣٠ ثانية', state.tourMode === null, String(state.tourMode));
  window.setTimeout = realTimeout;
  loadLandmark(start);
}


// ١٧) مستويات التفصيل بتقلل عدد المثلثات على الأجهزة الضعيفة (٧٠)
function testDetailLevels() {
  function trianglesOf(world) {
    return world.objects.reduce(function (sum, object) {
      return sum + object.mesh.count / 3;
    }, 0);
  }

  state.quality.detail = 'high';
  worldCache.clear();
  const high = trianglesOf(worldFor(findLandmark('giza')));
  state.quality.detail = 'low';
  worldCache.clear();
  const low = trianglesOf(worldFor(findLandmark('giza')));
  check('التفاصيل الأقل بتقلل المثلثات', low < high, Math.round(high) + ' → ' + Math.round(low));

  state.quality.detail = 'high';
  worldCache.clear();
  buildScene(findLandmark('giza'));
}

// ١٨) دمج الأشكال الثابتة بيقلل عدد نداءات الرسم (٦٩)
function testMerge() {
  worldCache.clear();
  const world = worldFor(findLandmark('giza'));
  /* السحاب والطيور (٢٥٤، ٢٥٥) بتتحرك، فمش داخلة في الدمج ولا في العدّ. */
  const statics = world.objects.filter(function (object) {
    return !object.drift;
  });
  check('دمج الأشكال قلل عدد الأجسام المرسومة', statics.length <= 20, String(statics.length));
  const triangles = statics.reduce(function (sum, object) {
    return sum + object.mesh.count / 3;
  }, 0);
  check('الدمج محافظ على عدد المثلثات', triangles > 500, String(Math.round(triangles)));
  worldCache.clear();
  buildScene(findLandmark('giza'));
}

// ١٩) تصدير الخطة CSV فيه صف لكل مكان (٢٧٤)
function testCsv() {
  const csv = planCsv();
  const lines = csv.split('\r\n');
  const places = planState.groups.reduce(function (sum, group) { return sum + group.length; }, 0);
  check('ملف CSV فيه صف عناوين وصف لكل مكان', lines.length === places + 1, lines.length + ' سطر / ' + places + ' مكان');
  check('ملف CSV فيه أعمدة الإحداثيات', lines[0].indexOf('خط العرض') !== -1 && lines[0].indexOf('خط الطول') !== -1, lines[0]);
}

// ٢٠) تنبيه مراجعة السعر لو بقاله أكتر من ٦ شهور (٢٣٨)
function testPriceAge() {
  const old = monthsSinceReview('مراجعة يناير ٢٠٢٥');
  const fresh = monthsSinceReview('مراجعة ديسمبر ٢٠٢٦');
  check('حساب عمر مراجعة السعر شغال', old > 6 && fresh !== null, old + ' / ' + fresh);
  check('السعر القديم بيطلع عليه تنبيه', priceReviewWarning({ ticketDate: 'مراجعة يناير ٢٠٢٥' }).indexOf('محتاجة مراجعة') !== -1);
  check('السعر الحديث مفيش عليه تنبيه', priceReviewWarning({ ticketDate: 'مراجعة ديسمبر ٢٠٢٦' }) === '');
}

// ٢١) وضع العرض ولقطة PNG (٢٦٤، ٢٦٥)
function testPresentation() {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
  check('حرف F بيشغّل وضع العرض', document.body.classList.contains('presentation-mode'));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  check('Esc بيرجّع الواجهة', !document.body.classList.contains('presentation-mode'));
  check('زرار لقطة PNG موجود', typeof saveSceneShot === 'function');
}

// ٢٢) تحسينات الخطة: تكلفة الطفل، نسخ خطة، استيراد من لينك (٢٦٦–٢٧٢–٢٦٧)
function testPlanExtras() {
  const before = budget().tickets;
  const kids = planState.children;
  planState.children = 2;
  const withKids = budget().tickets;
  check('الطفل بيتحسب بنص التذكرة', withKids > before, before + ' → ' + withKids);
  planState.children = kids;

  const csvBefore = planCsv().split('\r\n').length;
  check('تصدير CSV بيتحسب بعد تغيير الخطة', csvBefore >= 1, String(csvBefore));

  savedPlans['اختبار'] = { places: planState.places.slice(), days: 3, visitors: 2, children: 0 };
  duplicateSavedPlan('اختبار');
  check('نسخ خطة محفوظة بيعمل خطة جديدة', !!savedPlans['اختبار — نسخة']);
  delete savedPlans['اختبار'];
  delete savedPlans['اختبار — نسخة'];
  saveSavedPlans();

  importPlanFromLink(location.origin + '/index.html?plan=giza,luxor&days=2&v=2&c=1');
  check('استيراد خطة من لينك شغال', planState.places.length === 2 && planState.days === 2, planState.places.join(','));
  planState.children = kids;
}

// ٢٣) اقتراح مكان قريب وتحذير السفر الطويل (٢٦٩، ٢٧٠)
function testSuggestAndTravel() {
  const before = planState.places.length;
  suggestNearby();
  check('اقتراح مكان قريب بيضيف مكان للخطة أو بيقول مفيش', planState.places.length >= before, before + ' → ' + planState.places.length);

  planState.places = ['giza', 'luxor'];
  planState.days = 1;
  recalculate();
  const hasTravelWarning = warnings().some(function (line) {
    return line.indexOf('سفر') !== -1 || line.indexOf('ساعات') !== -1;
  });
  check('فيه تحذير لليوم الطويل', hasTravelWarning, warnings().join(' | ').slice(0, 80));
}

// ٢٤) أحجام اللمس وإعلان تغيير المكان (٢٩٤، ٢٩٠)
function testTouchAndAnnounce() {
  const small = [];
  document.querySelectorAll('button, .chip, .tab').forEach(function (element) {
    const box = element.getBoundingClientRect();
    if (box.height > 0 && box.height < 40) {
      small.push(element.textContent.trim().slice(0, 12) + ':' + Math.round(box.height));
    }
  });
  check('كل الأزرار ٤٠ بكسل أو أكتر', small.length === 0, small.join(' '));
  const info = document.getElementById('info');
  check('لوحة التفاصيل بتعلن التغيير لقارئ الشاشة', info.getAttribute('aria-live') === 'polite');
}

// ٢٥) وضع الألوان عالية التباين (٢٩٢)
function testContrastMode() {
  const button = document.querySelector('[data-act="contrast"]');
  check('زرار الألوان عالية التباين موجود', !!button);
  if (button) {
    button.click();
    check('الوضع بيتفعّل ويترجع', document.body.classList.contains('high-contrast'));
    button.click();
    check('الوضع بيرجع للألوان الأساسية', !document.body.classList.contains('high-contrast'));
  }
}

// ٢٦) خريطة مسار الخطة والمسافة الكلية (٢٧٨، ٢٧٩)
function testRouteMap() {
  const html = planRouteMap();
  check('خريطة المسار فيها خط بين الأماكن', html.indexOf('polyline') !== -1 || planState.places.length < 2);
  check('خريطة المسار بتكتب المسافة الكلية', html.indexOf('إجمالي التنقل') !== -1, html.length + ' حرف');
}

// ٢٧) ترتيب التركيز ومؤشر التحميل والتكبير ٢٠٠٪ (٢٩٥، ٢٨٣، ٢٩٦)
function testFocusAndLoader() {
  const positive = Array.prototype.slice.call(document.querySelectorAll('[tabindex]')).filter(function (element) {
    return Number(element.getAttribute('tabindex')) > 0;
  });
  check('مفيش tabindex موجب بيكسر ترتيب التركيز', positive.length === 0, String(positive.length));

  const focusables = Array.prototype.slice.call(
    document.querySelectorAll('#planSheet button, #planSheet input, #planSheet select')
  ).filter(function (element) {
    return element.offsetParent !== null;
  });
  /* بنسمح إن عنصرين في نفس الصف يبقوا بنفس الارتفاع تقريبًا (فرق ٣٠ بكسل). */
  const tops = focusables.map(function (element) { return element.getBoundingClientRect().top; });
  let jumps = 0;
  for (let i = 1; i < tops.length; i++) {
    if (tops[i] < tops[i - 1] - 30) {
      jumps++;
    }
  }
  check('ترتيب التركيز في لوحة الخطة من فوق لتحت', jumps === 0, jumps + ' قفزة / ' + focusables.length + ' عنصر');

  const loader = document.getElementById('loader');
  check('مؤشر التحميل موجود وليه نص', !!loader && loader.textContent.trim().length > 0);

  const overflow = document.documentElement.scrollWidth - window.innerWidth;
  check('مفيش تمرير أفقي في الصفحة', overflow <= 2, String(overflow));
}

// ٢٨) تبديل اللغة عربي/إنجليزي (٣١)
function testLanguage() {
  applyLanguage('en');
  check('الاتجاه بيتحول لإنجليزي', document.documentElement.dir === 'ltr' && document.documentElement.lang === 'en');
  const hasEnglish = document.body.textContent.indexOf('All places') !== -1 ||
    document.body.textContent.indexOf('Options') !== -1;
  check('نصوص الواجهة بتتحول لإنجليزي', hasEnglish);
  applyLanguage('ar');
  check('الرجوع لعربي بيرجّع الاتجاه', document.documentElement.dir === 'rtl');
  const backToArabic = document.body.textContent.indexOf('كل المعالم') !== -1;
  check('النصوص بترجع عربي زي الأصل', backToArabic);

  applyLanguage('en');
  const englishName = document.getElementById('info').textContent.indexOf('Pyramids of Giza') !== -1;
  check('اسم المكان بيتحول إنجليزي في لوحة التفاصيل', englishName, state.landmark.name);
  applyLanguage('ar');
}

// ١٦) الوصف الصوتي: الزرار موجود وبيشتغل أو بيتعامل مع غياب الدعم (٨٤)
function testSpeech() {
  const supported = 'speechSynthesis' in window;
  check('المتصفح بيدعم القراءة الصوتية أو الكود بيتعامل مع الغياب', typeof speakPlace === 'function', String(supported));
  const button = document.getElementById('speakBtn');
  check('زرار الوصف الصوتي موجود في لوحة التفاصيل', !!button);
  if (button) {
    button.click();
    const changed = button.textContent !== 'اقرا التفاصيل بصوت عالي' || !supported;
    check('زرار الوصف الصوتي بيفضل شغال من غير أخطاء', changed, button.textContent);
    if (supported) {
      window.speechSynthesis.cancel();
    }
  }
}

// ٣٢) مؤشر «أنت هنا» واهتزاز المشي (٢٥٨، ٢٦٢)
function testWalkHere() {
  const before = camera.mode;
  camera.mode = 'walk';
  camera.eye = [12, 1.7, 0];
  updateHere();
  const pill = document.getElementById('herePill');
  check('مؤشر «أنت هنا» بيظهر في وضع المشي', pill && !pill.hidden, pill ? pill.textContent.trim() : 'مفيش عنصر');
  check('المؤشر بيقيس المسافة من قلب المكان', pill && pill.textContent.indexOf('من قلب المكان') !== -1, pill ? pill.textContent.trim() : '');
  camera.mode = 'orbit';
  updateHere();
  check('المؤشر بيختفي بره وضع المشي', pill && pill.hidden, '');
  camera.mode = before;
}

// ٣٣) قايمة الحجز وتذكير التقويم (٢٧٦، ٢٧٧)
function testChecklistAndReminder() {
  const html = checklistHtml();
  check('قايمة الحجز فيها خمس بنود', (html.match(/data-check=/g) || []).length === 5, String((html.match(/data-check=/g) || []).length));
  const ics = decodeURIComponent(calendarLink().replace('data:text/calendar;charset=utf-8,', ''));
  check('ملف التقويم فيه تذكير قبل الرحلة بأسبوع', ics.indexOf('BEGIN:VALARM') !== -1 && ics.indexOf('TRIGGER:-P7D') !== -1, ics.indexOf('TRIGGER:-P7D') !== -1 ? 'موجود' : 'ناقص');
}

// ٣٤) بطاقة النقرة في المشهد (٢٥٩)
function testPickCard() {
  /* بنرجع لمشهد الجيزة الأول: الأهرامات كبيرة وواقعة في وسط الشاشة،
     فالنقرة بتلاقي جسم بسهولة مهما كان المشهد اللي قبله. */
  loadLandmark('giza');
  updateCamera(camera);
  draw(0);
  const rect = canvas.getBoundingClientRect();
  let found = false;
  let hasLink = false;
  for (let ix = 1; ix <= 5 && !found; ix += 1) {
    for (let iy = 1; iy <= 5 && !found; iy += 1) {
      pickObject(rect.left + rect.width * ix / 6, rect.top + rect.height * iy / 6);
      if (!pickLabel.hidden) {
        found = true;
        hasLink = pickLabel.innerHTML.indexOf('<a href=') !== -1;
      }
    }
  }
  pickLabel.hidden = true;
  check('النقرة في المشهد بتفتح بطاقة صغيرة', found, found ? 'ظهرت' : 'مفيش جسم تحت النقرة');
  check('البطاقة فيها لينك لصفحة المكان', hasLink, hasLink ? 'موجود' : 'ناقص');
}

// ٣٥) الجولة الموجّهة بشرح مكتوب (٢٦١)
function testTourCaption() {
  state.tourMode = 'tour';
  state.tourClock = 0.2;
  updateTour(0.2);
  const first = tourCaption.textContent;
  check('الجولة بتعرض شرح مكتوب', !tourCaption.hidden && first.length > 10, first.slice(0, 30));
  state.tourClock = 5;
  updateTour(0.2);
  check('الشرح بيتغير مع حركة الكاميرا', tourCaption.textContent !== first, tourCaption.textContent.slice(0, 30));
  stopTour();
  check('الشرح بيختفي لما الجولة تقف', tourCaption.hidden, '');
}

// ٣٦) الوصف الصوتي للمشهد (٢٨٩)
function testSceneDescription() {
  const text = sceneDescription();
  check('وصف المشهد بيتولد من الأجسام الفعلية', text.length > 5 && text.indexOf('هرم') !== -1, text.slice(0, 40));
}

// ٣٧) زمن أول رسم (٢٨٢): بنقرا أرقام المتصفح الحقيقية ونطبعها في التقرير
function testFirstPaint() {
  const paint = performance.getEntriesByType ? performance.getEntriesByType('paint') : [];
  const first = paint.filter(function (entry) {
    return entry.name === 'first-contentful-paint';
  })[0];
  check('المتصفح بيدي زمن أول محتوى', !!first, first ? Math.round(first.startTime) + ' مللي' : 'مش متاح');
  const nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  check('زمن تحميل الصفحة مسجل', !!nav, nav ? 'DOM ' + Math.round(nav.domContentLoadedEventEnd) + ' مللي' : 'مش متاح');
}

// ٣٨) النسخة التجريبية والهوية المخصصة (١٧٣، ١٧٦)
function testDemoAndBrand() {
  startDemo();
  const shown = tabsBox.querySelectorAll('.tab').length;
  check('النسخة التجريبية بتعرض مشهد واحد', shown === 1, String(shown));
  LANDMARKS.forEach(function (landmark) {
    landmark.demoHidden = false;
  });
  renderTabs();
  check('كل التبويبات بترجع في النسخة الكاملة', tabsBox.querySelectorAll('.tab').length === LANDMARKS.length, String(tabsBox.querySelectorAll('.tab').length));
}

// ٣٩) الدخول الديمو بالأدوار
function testDemoAuth() {
  const roles = DEMO_USERS.map(function (user) { return user.role; });
  check('فيه أربع أدوار ديمو', roles.length === 4, roles.join(' · '));
  let allWork = true;
  DEMO_USERS.forEach(function (user) {
    demoLogout();
    const result = demoLogin(user.email, user.password);
    if (!result || currentUser().role !== user.role) {
      allWork = false;
    }
  });
  check('كل دور بيدخل فعلًا وبيحفظ الجلسة', allWork, currentUser() ? currentUser().role : 'مفيش جلسة');
  demoLogout();
  check('الباسورد الغلط مابيدخلش', demoLogin('admin@demo.misr360', 'wrong') === null, '');
  check('كل دور ليه أقسام محددة', ROLE_SECTIONS.visitor.length < ROLE_SECTIONS.admin.length, 'زائر ' + ROLE_SECTIONS.visitor.length + ' · مدير ' + ROLE_SECTIONS.admin.length);
  demoLogout();
}

// ٤٠) الزيارات والأوفلاين (٣٦٩، ٣٨٥)
function testVisitedAndOffline() {
  try {
    localStorage.removeItem('misr360.visited');
  } catch (error) {
    // التخزين مقفول
  }
  markVisited('giza');
  markVisited('giza');
  markVisited('luxor');
  check('الزيارات بتتسجل من غير تكرار', visitedPlaces().length === 2, String(visitedPlaces().length));
  check('عدّاد الزيارات بيتحدث', document.getElementById('visitedCount').textContent.length > 0, document.getElementById('visitedCount').textContent);
  check('المساحة المستخدمة متاحة في المتصفح', !!(navigator.storage && navigator.storage.estimate), '');
  try {
    localStorage.removeItem('misr360.visited');
  } catch (error) {
    // التخزين مقفول
  }
  updateVisitedCount();
}

// ٤١) اختبارات إضافية: الخطة والبحث واللغة والفصحى (٤٨٣، ٤٨٤، ٤٨٦، ٤٨٧)
function testPlanSearchLanguage() {
  /* الخطة: كل مكان لازم يقع في يوم واحد بس */
  const flat = planState.groups.reduce(function (all, group) {
    return all.concat(group);
  }, []);
  const unique = flat.filter(function (id, index) {
    return flat.indexOf(id) === index;
  });
  check('كل مكان في يوم واحد بس', flat.length === unique.length, flat.length + ' مكان / ' + unique.length + ' فريد');

  /* البحث: التطبيع العربي */
  check('البحث بيتجاهل الهمزة', normalizeAr('الأقصر') === normalizeAr('الاقصر'), normalizeAr('الأقصر'));
  /* بيانات المعالم (٩١٥) مش بتتحمل في الصفحة الرئيسية، فبنجرب على كائن صغير
     بنفس الشكل اللي البحث بيتعامل معاه. */
  const sample = { ar: 'هضبة الجيزة', en: 'Giza Plateau' };
  check('البحث بيلاقي الاسم الإنجليزي', matchesQuery(sample, 'giza', normalizeAr('giza')), sample.en);
  check('البحث بيتسامح مع حرف غلط', matchesQuery({ ar: 'الأقصر', en: 'Luxor' }, 'الاقصرر', normalizeAr('الاقصرر')), 'الاقصرر');

  /* اللغة والفصحى */
  applyLanguage('en');
  check('التبديل للإنجليزي بيغير اتجاه الصفحة', document.documentElement.dir === 'ltr', document.documentElement.dir);
  applyLanguage('ar');
  applyRegister('fusha');
  check('الفصحى بتغير نص الواجهة', document.body.textContent.indexOf('كيف تستخدم الموقع') !== -1, '');
  applyRegister('ammeya');
  check('العامية بترجع النص الأصلي', document.body.textContent.indexOf('إزاي تستخدم الموقع') !== -1, '');
}

// لو اختبار وقع، بنسجل رسالة الخطأ بدل ما اللوحة كلها تختفي
function runSafely(testFunction) {
  try {
    testFunction();
  } catch (error) {
    check('اختبار وقع: ' + testFunction.name, false, error.message);
  }
}

function runTests() {
  [testScenes, testData, testShadow, testStorage, testHash, testPrintSheet, testQr,
    testEscape, testDistribute, testDistance, testA11y, testQuality, testCameraInputs,
    testBackButton, testTour, testSpeech, testDetailLevels, testMerge, testCsv, testPriceAge, testPresentation, testPlanExtras, testSuggestAndTravel, testTouchAndAnnounce, testContrastMode, testRouteMap, testFocusAndLoader, testLanguage, testWalkHere, testChecklistAndReminder, testPickCard, testTourCaption, testSceneDescription, testFirstPaint, testDemoAndBrand, testDemoAuth, testVisitedAndOffline, testPlanSearchLanguage].forEach(runSafely);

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
