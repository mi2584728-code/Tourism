/* ==========================================================================
   places-ui.js — صفحة كل معالم مصر: بحث وفلترة بالمحافظة والنوع، وخريطة، وكروت.
   البيانات جاية من js/places.js اللي بيتولد من سكربتات data/.
   ========================================================================== */

const allPlaces = typeof PLACES !== 'undefined' ? PLACES : [];
const PAGE_SIZE = 48;

const searchInput = document.getElementById('searchInput');
const govSelect = document.getElementById('govSelect');
const typeSelect = document.getElementById('typeSelect');
const occSelect = document.getElementById('occSelect');
const photoOnly = document.getElementById('photoOnly');
const cardsBox = document.getElementById('cards');
const countText = document.getElementById('placesCount');
const moreButton = document.getElementById('moreBtn');
const mapDots = document.getElementById('mapDots');

const view = { query: '', gov: '', type: '', occ: '', photoOnly: true, shown: PAGE_SIZE };

function fillSelect(select, values, firstLabel) {
  select.innerHTML = '<option value="">' + firstLabel + '</option>' + values.map(function (value) {
    return '<option value="' + value + '">' + value + '</option>';
  }).join('');
}

const governorates = Array.from(new Set(allPlaces.map(function (place) { return place.gov; }).filter(Boolean))).sort(function (a, b) {
  return a.localeCompare(b, 'ar');
});
const types = Array.from(new Set(allPlaces.reduce(function (all, place) {
  return all.concat(place.types);
}, []))).sort(function (a, b) {
  return a.localeCompare(b, 'ar');
});

const occasions = Array.from(new Set(allPlaces.reduce(function (all, place) {
  return all.concat(place.occ || []);
}, []))).sort(function (a, b) {
  return a.localeCompare(b, 'ar');
});

fillSelect(govSelect, governorates, 'كل المحافظات');
fillSelect(typeSelect, types, 'كل الأنواع');
fillSelect(occSelect, occasions, 'كل المناسبات');


/* «قريب مني» (٢٤٦) والترتيب بالمسافة (٢٤٩).
   بنحسب المسافة بمعادلة haversine زي باقي الموقع، وبنعرضها على الكارت. */
let userSpot = null;

function distanceTo(place) {
  if (!userSpot) {
    return null;
  }
  const R = 6371;
  const dLat = (place.lat - userSpot.lat) * Math.PI / 180;
  const dLng = (place.lng - userSpot.lng) * Math.PI / 180;
  const lat1 = userSpot.lat * Math.PI / 180;
  const lat2 = place.lat * Math.PI / 180;
  const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

function nearestFirst(list) {
  if (!userSpot) {
    return list;
  }
  return list.slice().sort(function (a, b) {
    return distanceTo(a) - distanceTo(b);
  });
}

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

function filtered() {
  const query = view.query.trim().toLowerCase();
  const normalized = normalizeAr(query);
  return allPlaces.filter(function (place) {
    if (view.photoOnly && !place.photo) { return false; }
    if (view.gov && place.gov !== view.gov) { return false; }
    if (view.type && place.types.indexOf(view.type) === -1) { return false; }
    if (view.occ && (place.occ || []).indexOf(view.occ) === -1) { return false; }
    if (!query) { return true; }
    return matchesQuery(place, query, normalized);
  });
}

function visibleList() {
  return nearestFirst(filtered());
}

/* صورة الكارت (٦٧): بنجرب WebP الأول (أخف بكتير) وبعدها JPEG
   كبديل لأي متصفح قديم، والمقاس ٣٢٠ بكسل عرض يكفي كارت ٢٦٠. */
function cardPicture(place) {
  const webp = place.photo
    .replace('/places/', '/places/card/')
    .replace(/\.jpg$/, '.webp');
  return '<picture>' +
    '<source type="image/webp" srcset="' + webp + '">' +
    '<img src="' + place.photo + '" alt="صورة ' + place.ar + (place.gov ? ' في ' + place.gov : '') + '" loading="lazy" decoding="async" width="260" height="170">' +
    '</picture>';
}

function placeName(place) {
  return (typeof i18nState !== 'undefined' && i18nState.lang === 'en' && place.en) ? place.en : place.ar;
}

function renderCards(list) {
  const slice = list.slice(0, view.shown);
  cardsBox.innerHTML = slice.map(function (place) {
    const km = distanceTo(place);
    const image = place.photo
      ? cardPicture(place)
      : '<span class="card-no-photo">مفيش صورة</span>';
    return '<a class="card" href="' + place.page + '">' +
      '<span class="card-photo">' + image + '</span>' +
      '<span class="card-body"><strong>' + placeName(place) + '</strong>' +
      '<small>' + (place.gov || 'مصر') + ' · ' + place.types.join(' · ') + '</small>' +
      (km === null ? '' : '<span class="card-km">' + km.toFixed(1) + ' كم منك</span>') +
      (place.desc ? '<span class="card-desc">' + place.desc.slice(0, 90) + '…</span>' : '') + '</span>' +
      '</a>';
  }).join('');
  moreButton.hidden = list.length <= view.shown;
  moreButton.textContent = 'عرض المزيد (' + (list.length - view.shown) + ' فاضل)';
}

/* الخريطة: بنحوّل خطوط الطول والعرض لإحداثيات SVG بنفس حدود egypt-map.js */
function renderMap(list) {
  const map = EGYPT_MAP;
  const sx = map.width / (map.maxLng - map.minLng);
  const sy = map.height / (map.maxLat - map.minLat);
  const dots = list.slice(0, 900).map(function (place) {
    const x = ((place.lng - map.minLng) * sx).toFixed(1);
    const y = ((map.maxLat - place.lat) * sy).toFixed(1);
    return '<a href="' + place.page + '" class="dot"><title>' + place.ar + '</title>' +
      '<circle cx="' + x + '" cy="' + y + '" r="3.4"></circle></a>';
  }).join('');
  mapDots.innerHTML = dots;
}

function update() {
  const list = visibleList();
  countText.textContent = list.length + ' معلم' + (view.photoOnly ? ' بصور حقيقية' : '') +
    (view.gov ? ' في ' + view.gov : ' في كل المحافظات');
  renderCards(list);
  renderMap(list);

  const params = new URLSearchParams();
  if (view.query) { params.set('q', view.query); }
  if (view.gov) { params.set('gov', view.gov); }
  if (view.type) { params.set('type', view.type); }
  if (view.occ) { params.set('occ', view.occ); }
  if (!view.photoOnly) { params.set('all', '1'); }
  history.replaceState(null, '', params.toString() ? '?' + params.toString() : location.pathname);
}

searchInput.addEventListener('input', function () {
  view.query = searchInput.value;
  view.shown = PAGE_SIZE;
  update();
});
govSelect.addEventListener('change', function () {
  view.gov = govSelect.value;
  view.shown = PAGE_SIZE;
  update();
});
typeSelect.addEventListener('change', function () {
  view.type = typeSelect.value;
  view.shown = PAGE_SIZE;
  update();
});
occSelect.addEventListener('change', function () {
  view.occ = occSelect.value;
  view.shown = PAGE_SIZE;
  update();
});
const nearButton = document.getElementById('nearBtn');
if (nearButton) {
  nearButton.addEventListener('click', function () {
    if (!navigator.geolocation) {
      countText.textContent = 'المتصفح ده مش بيدعم تحديد الموقع.';
      return;
    }
    nearButton.textContent = 'بنجيب موقعك…';
    navigator.geolocation.getCurrentPosition(function (position) {
      userSpot = { lat: position.coords.latitude, lng: position.coords.longitude };
      nearButton.textContent = 'الأقرب ليّا';
      view.shown = PAGE_SIZE;
      update();
    }, function () {
      nearButton.textContent = 'قريب مني';
      countText.textContent = 'مش قادر أجيب موقعك. ممكن ترفض الإذن أو الجهاز مش بيدعم.';
    });
  });
}

photoOnly.addEventListener('change', function () {
  view.photoOnly = photoOnly.checked;
  view.shown = PAGE_SIZE;
  update();
});
moreButton.addEventListener('click', function () {
  view.shown += PAGE_SIZE;
  update();
});

const params = new URLSearchParams(location.search);
if (params.get('q')) { view.query = params.get('q'); searchInput.value = view.query; }
if (params.get('gov')) { view.gov = params.get('gov'); govSelect.value = view.gov; }
if (params.get('type')) { view.type = params.get('type'); typeSelect.value = view.type; }
if (params.get('occ')) { view.occ = params.get('occ'); occSelect.value = view.occ; }
if (params.get('near')) {
  const parts = params.get('near').split(',');
  if (parts.length === 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
    userSpot = { lat: Number(parts[0]), lng: Number(parts[1]) };
  }
}
if (params.get('all') === '1') { view.photoOnly = false; photoOnly.checked = false; }

document.getElementById('egyptPath').setAttribute('d', EGYPT_MAP.path);
update();

/* حفظ موضع التمرير: لما ترجع من صفحة معلم، بترجع لنفس المكان في القايمة. */
const SCROLL_KEY = 'misr360.placesScroll';

window.addEventListener('scroll', function () {
  sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
}, { passive: true });

window.addEventListener('pageshow', function (event) {
  // pageshow بيحصل كمان في الرجوع من الكاش (bfcache)، وساعتها بنرجّع المكان
  if (!event.persisted && !sessionStorage.getItem(SCROLL_KEY)) {
    return;
  }
  const saved = Number(sessionStorage.getItem(SCROLL_KEY) || 0);
  if (saved > 0) {
    window.scrollTo(0, saved);
  }
});
