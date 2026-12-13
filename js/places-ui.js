/* ==========================================================================
   places-ui.js — صفحة كل معالم مصر: بحث وفلترة بالمحافظة والنوع، وخريطة، وكروت.
   البيانات جاية من js/places.js اللي بيتولد من سكربتات data/.
   ========================================================================== */

/* المعالم اللي إحداثياتها بره مصر (٨٤٣) مش بتظهر في القايمة ولا على الخريطة،
   وصفحتها فيها ملاحظة تشرح السبب. */
const allPlaces = (typeof PLACES !== 'undefined' ? PLACES : []).filter(function (place) {
  return !place.outside;
});
const PAGE_SIZE = 48;

const searchInput = document.getElementById('searchInput');
const govSelect = document.getElementById('govSelect');
const typeSelect = document.getElementById('typeSelect');
const occSelect = document.getElementById('occSelect');
const photoOnly = document.getElementById('photoOnly');
const saveData = document.getElementById('saveData');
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
fillSelect(occSelect, occasions, 'كل الفئات');


/* «قريب مني» (٢٤٦) والترتيب بالمسافة (٢٤٩).
   بنحسب المسافة بمعادلة haversine زي باقي الموقع، وبنعرضها على الكارت. */
let userSpot = null;
let hotelMode = false;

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

/* الكارت بيقول «منك» لو الموقع من الـGPS، و«من فندقك» لو الزائر كتب إحداثيات الفندق (٥٩٤). */
function spotLabel() {
  return hotelMode ? 'من فندقك' : 'منك';
}

function nearestFirst(list) {
  if (!userSpot) {
    return list;
  }
  return list.slice().sort(function (a, b) {
    return distanceTo(a) - distanceTo(b);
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
function cardPicture(place, first) {
  const webp = place.photo
    .replace('/places/', '/places/card/')
    .replace(/\.jpg$/, '.webp');
  return '<picture>' +
    '<source type="image/webp" srcset="' + webp + '">' +
    '<img src="' + place.photo + '" alt="صورة ' + place.ar + (place.gov ? ' في ' + place.gov : '') +
    '" loading="' + (first ? 'eager' : 'lazy') + '"' + (first ? ' fetchpriority="high"' : '') +
    ' decoding="async" width="260" height="170">' +
    '</picture>';
}

function placeName(place) {
  return (typeof i18nState !== 'undefined' && i18nState.lang === 'en' && place.en) ? place.en : place.ar;
}

function renderCards(list) {
  const slice = list.slice(0, view.shown);
  cardsBox.innerHTML = slice.map(function (place, index) {
    const km = distanceTo(place);
    /* وضع توفير البيانات (٦٥٦): بنشيل صور الكروت ونعرض الاسم والمحافظة بس،
       مفيد على نت بطيء أو باقة محدودة. */
    /* وضع توفير البيانات (٦٥٦): مش بنحط <img> خالص عشان الصورة ماتتنزّلش،
       والكارت بيفضل نص بس. */
    const image = view.saveData
      ? ''
      : (place.photo
        ? cardPicture(place, index === 0)
        : '<span class="card-no-photo">مفيش صورة</span>');
    return '<a class="card' + (view.saveData ? ' card-text' : '') + '" href="' + place.page + '">' +
      '<span class="card-photo">' + image + '</span>' +
      '<span class="card-body"><strong>' + placeName(place) + '</strong>' +
      '<small>' + (place.gov || 'مصر') + ' · ' + place.types.join(' · ') + '</small>' +
      (km === null ? '' : '<span class="card-km">' + km.toFixed(1) + ' كم ' + spotLabel() + '</span>') +
      (place.desc ? '<span class="card-desc">' + place.desc.slice(0, 90) + '…</span>' : '') + '</span>' +
      '</a>';
  }).join('');
  /* أول ما الكروت تترسم بنشيل حجز المساحة، عشان مفيش قفزة في التصميم
     وقت وصول البيانات (CLS). */
  cardsBox.classList.remove('is-loading');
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
  renderMapLabels(list);
}

/* أسماء أكبر التجمعات على الخريطة. القاهرة والجيزة على مقياس مصر بينهم
   حوالي ١١ بكسل، فأي إزاحة بتخليهم تحت بعض — فبنجمعهم في اسم واحد
   «القاهرة الكبرى». وكل اسم بيقف جنب أقرب معلم حقيقي لتجمعهم (مش على
   المتوسط الحسابي اللي ممكن يقع في صحرا فاضية). */
const MAP_GROUPS = { 'القاهرة': 'القاهرة الكبرى', 'الجيزة': 'القاهرة الكبرى' };

function renderMapLabels(list) {
  const box = document.getElementById('mapLabels');
  if (!box) {
    return;
  }
  const map = EGYPT_MAP;
  const sx = map.width / (map.maxLng - map.minLng);
  const sy = map.height / (map.maxLat - map.minLat);

  const groups = {};
  list.forEach(function (place) {
    if (!place.gov) {
      return;
    }
    const label = MAP_GROUPS[place.gov] || place.gov;
    const group = groups[label] || (groups[label] = { label: label, places: [] });
    group.places.push(place);
  });

  const top = Object.keys(groups).map(function (label) {
    const group = groups[label];
    const lat = group.places.reduce(function (sum, place) { return sum + place.lat; }, 0) / group.places.length;
    const lng = group.places.reduce(function (sum, place) { return sum + place.lng; }, 0) / group.places.length;
    /* أقرب معلم حقيقي للمتوسط، عشان الاسم يقف على نقطة مش في الفراغ. */
    const anchor = group.places.reduce(function (best, place) {
      const distance = Math.abs(place.lat - lat) + Math.abs(place.lng - lng);
      return !best || distance < best.distance ? { place: place, distance: distance } : best;
    }, null).place;
    return { label: label, count: group.places.length, lat: lat, lng: lng, anchor: anchor };
  }).sort(function (a, b) {
    return b.count - a.count;
  }).slice(0, 6);

  /* المواضع المحتملة للحبة: بنبدأ في الاتجاه البعيد عن أقرب تجمع تاني،
     وبنجرّب لف حواليها، وبنختار أقل تصادم مع حبة موجودة وأقل تغطية للنقط. */
  const dotPoints = list.map(function (place) {
    return { x: (place.lng - map.minLng) * sx, y: (map.maxLat - place.lat) * sy };
  });
  const anchors = top.map(function (row) {
    return { x: (row.anchor.lng - map.minLng) * sx, y: (map.maxLat - row.anchor.lat) * sy };
  });

  /* المسافة من الحبة لنقطتها: لازم تفضل بره دايرة المعلم بمسافة كافية
     عشان الخط يبان حتى لو قصير. */
  function rectDistance(rect, point) {
    const dx = Math.max(Math.abs(point.x - rect.x) - rect.width / 2, 0);
    const dy = Math.max(Math.abs(point.y - rect.y) - rect.height / 2, 0);
    return Math.hypot(dx, dy);
  }

  /* أقرب مسافة بين مستطيلين (صفر لو متقاطعين). */
  function rectGap(a, b) {
    const dx = Math.max(Math.abs(a.x - b.x) - (a.width + b.width) / 2, 0);
    const dy = Math.max(Math.abs(a.y - b.y) - (a.height + b.height) / 2, 0);
    return Math.max(dx, dy);
  }

  function overlapArea(a, b) {
    const dx = Math.min(a.x + a.width / 2, b.x + b.width / 2) - Math.max(a.x - a.width / 2, b.x - b.width / 2);
    const dy = Math.min(a.y + a.height / 2, b.y + b.height / 2) - Math.max(a.y - a.height / 2, b.y - b.height / 2);
    return dx > 0 && dy > 0 ? dx * dy : 0;
  }

  /* الحبة بتتحشر جوه حدود الخريطة الأول، وبعدين بنقيس المسافة من الحبة
     النهائية لنقطتها — عشان الحشر عند الحدود ما يقرّبش الحبة من الدايرة. */
  function clampPill(x, y, width, height) {
    return {
      x: Math.max(width / 2 + 4, Math.min(map.width - width / 2 - 4, x)),
      y: Math.max(height / 2 + 4, Math.min(map.height - height / 2 - 4, y)),
      width: width,
      height: height
    };
  }

  const placed = [];
  top.forEach(function (row, index) {
    const anchor = anchors[index];
    const width = row.label.length * 8 + 14;
    const height = 20;

    /* اتجاه بعيد عن أقرب تجمع تاني. */
    let awayX = 0;
    let awayY = -1;
    let nearest = null;
    anchors.forEach(function (other, otherIndex) {
      if (otherIndex === index) {
        return;
      }
      const distance = Math.hypot(other.x - anchor.x, other.y - anchor.y);
      if (!nearest || distance < nearest.distance) {
        nearest = { x: other.x, y: other.y, distance: distance };
      }
    });
    if (nearest) {
      awayX = anchor.x - nearest.x;
      awayY = anchor.y - nearest.y;
      const length = Math.hypot(awayX, awayY) || 1;
      awayX /= length;
      awayY /= length;
    }

    const turns = [0, 40, -40, 80, -80, 120, -120, 160, -160, 180];
    const radii = [30, 46, 62, 78];
    let best = null;
    let fallback = null;
    turns.forEach(function (turn) {
      const angle = (turn * Math.PI) / 180;
      const dx = awayX * Math.cos(angle) - awayY * Math.sin(angle);
      const dy = awayX * Math.sin(angle) + awayY * Math.cos(angle);
      radii.forEach(function (radius) {
        const candidate = clampPill(anchor.x + dx * radius, anchor.y + dy * radius, width, height);
        let score = radius * 0.4 + Math.abs(turn) * 0.15;
        placed.forEach(function (pill) {
          score += overlapArea(candidate, pill) * 40;
        });
        dotPoints.forEach(function (dot) {
          if (Math.abs(dot.x - candidate.x) < width / 2 && Math.abs(dot.y - candidate.y) < height / 2) {
            score += 3;
          }
        });
        const result = { x: candidate.x, y: candidate.y, score: score };
        if (!fallback || score < fallback.score) {
          fallback = result;
        }
        /* ٤٦px من حد الحبة لنقطة المعلم: ٤٢ مسافة + نص قطر الدايرة والحد. */
        if (rectDistance(candidate, anchor) < 46) {
          return;
        }
        if (placed.some(function (pill) { return rectGap(candidate, pill) < 12; })) {
          return;
        }
        if (!best || score < best.score) {
          best = result;
        }
      });
    });

    const chosen = best || fallback;
    placed.push({
      x: chosen.x,
      y: chosen.y,
      width: width,
      height: height,
      label: row.label,
      anchor: anchor
    });
  });

  /* لو حبتين وقعوا في نفس العمود، التانية بتتحرك جنب الأولى (مش تحتها). */
  placed.forEach(function (pill, index) {
    placed.forEach(function (other, otherIndex) {
      if (otherIndex >= index) {
        return;
      }
      const sameColumn = Math.abs(other.x - pill.x) < (other.width + pill.width) / 2 + 6;
      const tooClose = Math.abs(other.y - pill.y) < 40;
      if (!sameColumn || !tooClose) {
        return;
      }
      const right = other.x + (other.width + pill.width) / 2 + 8;
      const left = other.x - (other.width + pill.width) / 2 - 8;
      const roomRight = map.width - right - pill.width / 2;
      const roomLeft = left - pill.width / 2;
      const moved = clampPill(roomRight > roomLeft ? right : left, pill.y, pill.width, pill.height);
      /* بنقبل الحركة بس لو الحبة لسه بعيدة عن نقطتها بالمسافة المسموحة. */
      if (rectDistance(moved, pill.anchor) >= 46) {
        pill.x = moved.x;
      }
    });
  });

  /* الخطوط والدواير بتترسم الأول كلها، وبعدين الحبات — فمفيش خط بيعدي فوق
     خلفية حبة. */
  const leaderParts = [];
  const pillParts = [];
  placed.forEach(function (pill) {
    leaderParts.push('<line class="map-leader" x1="' + pill.x.toFixed(1) + '" y1="' + pill.y.toFixed(1) +
      '" x2="' + pill.anchor.x.toFixed(1) + '" y2="' + pill.anchor.y.toFixed(1) + '"></line>');
    leaderParts.push('<circle class="map-anchor" cx="' + pill.anchor.x.toFixed(1) + '" cy="' + pill.anchor.y.toFixed(1) + '" r="4.2"></circle>');
    pillParts.push('<rect class="map-pill" x="' + (pill.x - pill.width / 2).toFixed(1) + '" y="' + (pill.y - pill.height / 2).toFixed(1) +
      '" width="' + pill.width.toFixed(1) + '" height="' + pill.height + '" rx="9"></rect>');
    pillParts.push('<text class="map-label" x="' + pill.x.toFixed(1) + '" y="' + (pill.y + 4.5).toFixed(1) +
      '" text-anchor="middle">' + pill.label + '</text>');
  });
  const parts = ['<g class="map-leaders">' + leaderParts.join('') + '</g>',
    '<g class="map-pills">' + pillParts.join('') + '</g>'];
  box.innerHTML = parts.join('');
}

/* تكبير وتصغير الخريطة بتغيير viewBox حوالين النص. */
const MAP_BOX = { width: 600, height: 560, zoom: 1 };

function applyMapZoom() {
  const svg = document.getElementById('egyptMap');
  if (!svg) {
    return;
  }
  const w = MAP_BOX.width / MAP_BOX.zoom;
  const h = MAP_BOX.height / MAP_BOX.zoom;
  svg.setAttribute('viewBox', ((MAP_BOX.width - w) / 2) + ' ' + ((MAP_BOX.height - h) / 2) + ' ' + w + ' ' + h);
}

function update() {
  const list = visibleList();
  countText.textContent = list.length + ' معلم' + (view.photoOnly ? ' بصور حقيقية' : '') +
    (view.gov ? ' في ' + view.gov : ' في كل المحافظات');
  renderCards(list);
  renderMap(list);

  /* معاينة لينك مخصصة لكل محافظة (٣٧٨): عنوان الصفحة ووصفها بيتغيروا
     حسب الفلتر المختار عشان اللينك يبان صح لما يتبعت. */
  const titleBase = 'كل معالم مصر — مصر ٣٦٠';
  document.title = view.gov ? ('معالم ' + view.gov + ' — مصر ٣٦٠') : titleBase;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) {
    meta.setAttribute('content', view.gov
      ? ('كل المعالم السياحية في ' + view.gov + ' بصور حقيقية ومعلومات ومصادر، ' + list.length + ' مكان.')
      : ('٩١٥ معلم سياحي في كل محافظات مصر بصور حقيقية مرخّصة، مع بحث وفلترة وخريطة.'));
  }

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
/* تخطيط حسب الاهتمام (٥٩٦): شرايط سريعة بتضبط فلتر النوع، والضغط التاني بيرجّعه. */
const interestChips = document.querySelectorAll('[data-interest]');
interestChips.forEach(function (chip) {
  chip.addEventListener('click', function () {
    const same = typeSelect.value === chip.dataset.interest;
    typeSelect.value = same ? '' : chip.dataset.interest;
    typeSelect.dispatchEvent(new Event('change'));
  });
});

/* الشرايط بتتزامن مع الفلتر مهما اتغيّر (من الفلتر نفسه أو من لينك). */
function syncInterestChips() {
  interestChips.forEach(function (chip) {
    chip.setAttribute('aria-pressed', String(chip.dataset.interest === typeSelect.value));
  });
}

typeSelect.addEventListener('change', function () {
  view.type = typeSelect.value;
  syncInterestChips();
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

saveData.addEventListener('change', function () {
  view.saveData = saveData.checked;
  try {
    localStorage.setItem('misr360.saveData', view.saveData ? '1' : '0');
  } catch (error) {
    /* التخزين ممكن يكون مقفول */
  }
  view.shown = PAGE_SIZE;
  update();
});
const zoomIn = document.getElementById('mapZoomIn');
const zoomOut = document.getElementById('mapZoomOut');
const zoomReset = document.getElementById('mapReset');
if (zoomIn) {
  zoomIn.addEventListener('click', function () {
    MAP_BOX.zoom = Math.min(6, MAP_BOX.zoom * 1.5);
    applyMapZoom();
  });
}
if (zoomOut) {
  zoomOut.addEventListener('click', function () {
    MAP_BOX.zoom = Math.max(1, MAP_BOX.zoom / 1.5);
    applyMapZoom();
  });
}
if (zoomReset) {
  zoomReset.addEventListener('click', function () {
    MAP_BOX.zoom = 1;
    applyMapZoom();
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

/* إحداثيات فندق الزائر (٥٩٤): بتتحفظ على الجهاز، وبنرتّب المعالم بالأقرب منها. */
const HOTEL_KEY = 'misr360.hotelSpot';

function arabicDigitsToLatin(text) {
  return String(text).replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
}

function parseSpot(text) {
  const parts = arabicDigitsToLatin(text).split(/[,،;\s]+/).filter(Boolean);
  if (parts.length < 2) {
    return null;
  }
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null;
  }
  return { lat: lat, lng: lng };
}

const hotelInput = document.getElementById('hotelSpot');
const hotelButton = document.getElementById('hotelBtn');

/* قايمة المحافظات بتتعبى بعد ما نعرف العناصر. */
fillHotelAreas();

function useHotelSpot(spot) {
  userSpot = spot;
  hotelMode = true;
  view.shown = PAGE_SIZE;
  localStorage.setItem(HOTEL_KEY, spot.lat + ',' + spot.lng);
  update();
}

/* الزائر مش عارف إحداثيات فندقه، فبنسأله المحافظة، وبنحسب مركز معالمها
   من بياناتنا ونرتّب بالأقرب منه. الإحداثيات بتفضل جوه الكود. */
function fillHotelAreas() {
  if (!hotelInput || hotelInput.tagName !== 'SELECT') {
    return;
  }
  const byGov = {};
  allPlaces.forEach(function (place) {
    if (!place.gov || !place.photo) {
      return;
    }
    const row = byGov[place.gov] || (byGov[place.gov] = { count: 0, lat: 0, lng: 0 });
    row.count += 1;
    row.lat += place.lat;
    row.lng += place.lng;
  });
  Object.keys(byGov).sort(function (a, b) {
    return byGov[b].count - byGov[a].count;
  }).forEach(function (gov) {
    const row = byGov[gov];
    const option = document.createElement('option');
    option.value = (row.lat / row.count).toFixed(5) + ',' + (row.lng / row.count).toFixed(5);
    option.textContent = gov;
    hotelInput.appendChild(option);
  });
}

if (hotelButton) {
  hotelButton.addEventListener('click', function () {
    if (hotelInput && hotelInput.tagName === 'SELECT') {
      if (!hotelInput.value) {
        countText.textContent = 'اختار المحافظة اللي فيها فندقك من القايمة.';
        return;
      }
      useHotelSpot(parseSpot(hotelInput.value));
      hotelButton.textContent = 'الأقرب لفندقك';
      return;
    }
    const spot = parseSpot(hotelInput.value);
    if (!spot) {
      countText.textContent = 'اكتب إحداثيات الفندق بالشكل ده: 30.05, 31.23 (خط العرض الأول).';
      return;
    }
    useHotelSpot(spot);
    hotelButton.textContent = 'الأقرب لفندقك';
  });
}

if (hotelInput) {
  hotelInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      hotelButton.click();
    }
  });
}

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
if (localStorage.getItem('misr360.saveData') === '1') { view.saveData = true; saveData.checked = true; }
if (!userSpot && localStorage.getItem(HOTEL_KEY)) {
  const saved = parseSpot(localStorage.getItem(HOTEL_KEY));
  if (saved) {
    userSpot = saved;
    hotelMode = true;
    if (hotelInput) { hotelInput.value = saved.lat + ', ' + saved.lng; }
  }
}

/* آخر معلم زرته (٦٥٣): بنعرضه فوق القايمة عشان ترجعله بسرعة. */
try {
  const last = JSON.parse(localStorage.getItem('misr360.lastPlace') || 'null');
  if (last && last.id) {
    const countBox = document.getElementById('placesCount');
    const lastLink = document.createElement('a');
    lastLink.className = 'last-place';
    lastLink.href = 'place/' + last.id + '.html';
    lastLink.textContent = 'آخر معلم زرته: ' + last.name;
    if (countBox && countBox.parentNode) {
      countBox.parentNode.insertBefore(lastLink, countBox.nextSibling);
    }
  }
} catch (error) {
  /* التخزين ممكن يكون مقفول */
}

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
