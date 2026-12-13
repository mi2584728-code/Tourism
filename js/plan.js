/* ==========================================================================
   plan.js — لوحة «خطة رحلتك».

   بتختار الأماكن وعدد الأيام، وبتوزّعهم على الأيام حسب القرب الجغرافي
   (مش بالدور)، وبتطلع مسافات وأوقات وميزانية تقديرية وورقة قابلة للطباعة.
   ========================================================================== */

const PLAN_STORAGE_KEY = 'misr360.plans.v2';
const DAY_NAMES = ['الأول', 'التاني', 'التالت', 'الرابع', 'الخامس', 'السادس', 'السابع', 'التامن', 'التاسع', 'العاشر'];
const SLOT_NAMES = ['صباحًا', 'بعد الضهر', 'بالليل'];

/* أسعار التذاكر اللي اتأكدنا منها (جنيه مصري)، وتاريخ المراجعة مكتوب معاها.
   أي مكان مش موجود هنا بيتحسب صفر، وبنكتب في الورقة إن الرقم تقديري. */
const PLAN_PRICES = {
  giza: { egyptian: 60, foreign: 700, note: 'مراجعة نوفمبر ٢٠٢٦' },
  luxor: { egyptian: 250, foreign: 500, note: 'مراجعة ديسمبر ٢٠٢٦' },
  aswan: { egyptian: 40, foreign: 550, note: 'مراجعة ديسمبر ٢٠٢٦' },
  cairo: { egyptian: 60, foreign: 550, note: 'مراجعة ديسمبر ٢٠٢٦' },
  sea: { egyptian: 60, foreign: 200, note: 'مراجعة ديسمبر ٢٠٢٦' },
  siwa: { egyptian: 0, foreign: 0, note: 'بحيرات الملح مجانية' }
};

/* خطط جاهزة (٥٨): كل واحدة قايمة أماكن مرتبة من الجنوب للشمال أو العكس
   عشان التوزيع الجغرافي يطلع منطقي من أول مرة. */
const PLAN_TEMPLATES = {
  7: ['giza', 'cairo', 'luxor', 'aswan', 'sea', 'sinai', 'alex'],
  3: ['giza', 'cairo', 'sea'],
  5: ['giza', 'cairo', 'luxor', 'aswan', 'sea'],
  7: ['giza', 'cairo', 'siwa', 'luxor', 'aswan', 'sea', 'sinai']
};

const planState = {
  name: 'خطتي',
  places: ['giza', 'luxor', 'sea', 'cairo'],
  days: 3,
  visitors: 2,
  children: 0,
  category: 'egyptian',
  travelMode: 'mixed', // إزاي الزائر بيتنقّل (٥٩٧ + ٥٩٨)
  notes: {},
  times: {},          // وقت بداية كل يوم (٣٤١)
  farthestFirst: false, // ابدأ بالأبعد (٣٣٩)
  locked: [],
  restDays: [],       // أيام راحة من غير معالم (٦٠٢)
  groups: [],
  start: new Date().toISOString().slice(0, 10)
};

let savedPlans = {};

/* تنقية أي نص جاي من الزائر (١١٧): بنحوّل الرموز الخطرة لكيانات HTML
   قبل ما ندخله في innerHTML، عشان محدش يقدر يحقن سكربت من اسم خطة أو ملاحظة. */
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// الأرقام بالعربي زي باقي الواجهة
function arabicNumber(value) {
  return Number(value).toLocaleString('ar-EG');
}

/* المسافة بين نقطتين على سطح الأرض (قانون هافرساين):
   a = sin²(Δφ/2) + cos φ1 · cos φ2 · sin²(Δλ/2)
   d = 2R · atan2(√a, √(1−a))   و R = ٦٣٧١ كم
   الفرق بين خطوط الطول بنضربه في cos العرض لأنه بيقصر كل ما بعدنا عن خط الاستواء. */
function distanceKm(from, to) {
  const R = 6371;
  const toRad = Math.PI / 180;
  const dLat = (to[0] - from[0]) * toRad;
  const dLon = (to[1] - from[1]) * toRad;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(from[0] * toRad) * Math.cos(to[0] * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* وقت الطريق التقريبي: ٣٠ دقيقة أساس (خروج ودخول المدينة)
   + المسافة ÷ ٧٠ كم/س، ومقربة لأقرب ٥ دقايق. */
function driveMinutes(km) {
  const minutes = 30 + (km / 70) * 60;
  return Math.round(minutes / 5) * 5;
}

function coordsOf(id) {
  const info = PLACE_INFO[id];
  return info ? info.coords : [0, 0];
}

function nameOf(id) {
  const landmark = findLandmark(id);
  return landmark ? landmark.name : id;
}

function nameEnOf(id) {
  const landmark = findLandmark(id);
  return landmark ? (landmark.nameEn || landmark.name) : id;
}

const REGION_EN = {
  'أسوان': 'Aswan',
  'الأقصر': 'Luxor',
  'الإسكندرية': 'Alexandria',
  'الجيزة': 'Giza',
  'الغردقة ومرسى علم': 'Hurghada & Marsa Alam',
  'القاهرة': 'Cairo',
  'جنوب سيناء': 'South Sinai',
  'مطروح': 'Matrouh',
  'البحر الأحمر': 'Red Sea',
  'الفيوم': 'Fayoum',
  'بني سويف': 'Beni Suef',
  'المنيا': 'Minya',
  'أسيوط': 'Asyut',
  'سوهاج': 'Sohag',
  'قنا': 'Qena',
  'البحرية': 'Beheira',
  'كفر الشيخ': 'Kafr El Sheikh',
  'الغربية': 'Gharbia',
  'المنوفية': 'Monufia',
  'القليوبية': 'Qalyubia',
  'الشرقية': 'Sharqia',
  'الدقهلية': 'Dakahlia',
  'دمياط': 'Damietta',
  'بورسعيد': 'Port Said',
  'الإسماعيلية': 'Ismailia',
  'السويس': 'Suez',
  'شمال سيناء': 'North Sinai',
  'الوادي الجديد': 'New Valley'
};

function regionEnOf(id) {
  const landmark = findLandmark(id);
  if (!landmark) {
    return id;
  }
  return REGION_EN[landmark.region] || landmark.regionEn || landmark.region;
}

/* العناقيد (٤٦): بنلم الأماكن اللي في نفس المحافظة في مجموعة واحدة،
   وبعدها بندمج المجموعات اللي مراكزها قريبة من بعضها (أقل من ١٠٠ كم)
   زي الجيزة والقاهرة. كده كل يوم بيبقى في منطقة واحدة تقريبًا. */
function regionOf(id) {
  const landmark = findLandmark(id);
  return landmark ? landmark.region : id;
}

function centroid(ids) {
  let lat = 0;
  let lng = 0;
  ids.forEach(function (id) {
    lat += coordsOf(id)[0];
    lng += coordsOf(id)[1];
  });
  return [lat / ids.length, lng / ids.length];
}

function clusterPlaces(ids) {
  const byRegion = {};
  ids.forEach(function (id) {
    const region = regionOf(id);
    if (!byRegion[region]) {
      byRegion[region] = [];
    }
    byRegion[region].push(id);
  });

  const clusters = Object.keys(byRegion).map(function (region) {
    return byRegion[region];
  });

  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < clusters.length && !merged; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        if (distanceKm(centroid(clusters[i]), centroid(clusters[j])) <= 100) {
          clusters[i] = clusters[i].concat(clusters[j]);
          clusters.splice(j, 1);
          merged = true;
          break;
        }
      }
    }
  }
  return clusters;
}

// ترتيب الأماكن جوّه العنقود بالسلسلة الأقصر (أقرب جار)
function orderChain(ids) {
  const rest = ids.slice(1);
  const chain = [ids[0]];
  while (rest.length) {
    const last = coordsOf(chain[chain.length - 1]);
    let best = 0;
    let bestKm = Infinity;
    rest.forEach(function (id, index) {
      const km = distanceKm(last, coordsOf(id));
      if (km < bestKm) {
        bestKm = km;
        best = index;
      }
    });
    chain.push(rest.splice(best, 1)[0]);
  }
  return chain;
}

/* الترتيب العام: العناقيد من الشمال للجنوب (متوسط خط العرض)،
   وجوّه كل عنقود سلسلة أقرب جار. */
function orderByProximity(ids) {
  if (ids.length < 3) {
    return ids.slice();
  }
  const clusters = clusterPlaces(ids).map(function (cluster) {
    return orderChain(cluster);
  });
  clusters.sort(function (a, b) {
    const latA = a.reduce(function (sum, id) {
      return sum + coordsOf(id)[0];
    }, 0) / a.length;
    const latB = b.reduce(function (sum, id) {
      return sum + coordsOf(id)[0];
    }, 0) / b.length;
    return latB - latA;
  });
  return clusters.reduce(function (all, cluster) {
    return all.concat(cluster);
  }, []);
}

/* لو العناقيد أكتر من الأيام، بندمج أقرب عنقودين مع بعض
   (أقل مسافة بين مركزين) لحد ما العدد يساوي عدد الأيام المفتوحة. */
function balanceClusters(clusters, openCount) {
  const list = clusters.slice();
  while (list.length > openCount && list.length > 1) {
    let bestI = 0;
    let bestJ = 1;
    let bestKm = Infinity;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const km = distanceKm(centroid(list[i]), centroid(list[j]));
        if (km < bestKm) {
          bestKm = km;
          bestI = i;
          bestJ = j;
        }
      }
    }
    list[bestI] = list[bestI].concat(list[bestJ]);
    list.splice(bestJ, 1);
  }
  return list;
}

/* التقسيم على الأيام (٤٦ + ٥٧): كل عنقود بياخد يوم، والعناقيد مرتبة
   من الشمال للجنوب. الأيام المقفولة بتاخد أماكنها زي ما هي، والباقي
   بيتوزع على الأيام المفتوحة بنفس القاعدة. */
function distribute(ids, days, locked, previous) {
  const groups = [];
  for (let day = 0; day < days; day++) {
    groups.push([]);
  }

  const lockedPlaces = [];
  locked.forEach(function (day) {
    if (day < days && previous[day]) {
      groups[day] = previous[day].filter(function (id) {
        return ids.indexOf(id) !== -1;
      });
      lockedPlaces.push.apply(lockedPlaces, groups[day]);
    }
  });

  const free = ids.filter(function (id) {
    return lockedPlaces.indexOf(id) === -1;
  });

  const openDays = [];
  for (let day = 0; day < days; day++) {
    if (locked.indexOf(day) === -1 && planState.restDays.indexOf(day) === -1) {
      openDays.push(day);
    }
  }

  if (openDays.length === 0) {
    return groups;
  }

  let clusters = balanceClusters(clusterPlaces(free).map(orderChain), openDays.length);
  /* خطة عائلية (٣٣٥): لو فيه أطفال، بنقص عدد الأماكن في اليوم بحد أقصى ٢
     وبنوزع الباقي على الأيام. */
  if (planState.children > 0) {
    const extra = [];
    clusters = clusters.map(function (cluster) {
      if (cluster.length > 2) {
        extra.push(cluster.slice(2));
        return cluster.slice(0, 2);
      }
      return cluster;
    });
    const rest = extra.reduce(function (all, part) { return all.concat(part); }, []);
    rest.forEach(function (id, index) {
      clusters[index % clusters.length].push(id);
    });
  }
  /* ابدأ بالأبعد (٣٣٩): الترتيب الافتراضي من الشمال للجنوب، ولو الزائر
     اختار «ابدأ بالأبعد» بنعكس الترتيب حسب البعد عن القاهرة. */
  if (planState.farthestFirst) {
    clusters.sort(function (a, b) {
      return distanceKm([30.04, 31.23], centroid(b)) - distanceKm([30.04, 31.23], centroid(a));
    });
  } else {
    clusters.sort(function (a, b) {
      return centroid(b)[0] - centroid(a)[0];
    });
  }

  clusters.forEach(function (cluster, index) {
    const day = openDays[index % openDays.length];
    groups[day] = orderChain(groups[day].concat(cluster));
  });

  return groups;
}

function dayDistance(group) {
  let total = 0;
  for (let i = 1; i < group.length; i++) {
    total += distanceKm(coordsOf(group[i - 1]), coordsOf(group[i]));
  }
  return total;
}

function totalDistance() {
  return planState.groups.reduce(function (sum, group) {
    return sum + dayDistance(group);
  }, 0);
}

/* الميزانية (٥٢ + ٥٤): تذاكر = سعر الفئة × عدد البالغين، والأطفال تحت ٦ سنين مجانًا.
   المواصلات = مجموع المسافات × ٨ جنيه للكيلومتر (تقديري).
   الإقامة = عدد الليالي × ١٢٠٠ جنيه لغرفة مزدوجة. */
/* سعر الكيلومتر التقديري لكل وسيلة تنقل (٥٩٧ + ٥٩٨). */
const KM_PRICE = { mixed: 8, car: 12, public: 3 };
const TRAVEL_NAMES = { mixed: 'تاكسي وقطر', car: 'عربية خاصة', public: 'مواصلات عامة' };

function budget() {
  const priceKey = planState.category;
  let tickets = 0;
  /* الأطفال بيدفعوا نص التذكرة في أغلب المواقع (٢٧٢). */
  const payingAdults = planState.visitors + planState.children * 0.5;
  planState.places.forEach(function (id) {
    const price = PLAN_PRICES[id];
    if (price) {
      tickets += price[priceKey] * payingAdults;
    }
  });
  tickets = Math.round(tickets);

  /* سعر الكيلومتر بيتغيّر حسب وسيلة التنقل (٥٩٧ + ٥٩٨): تقديري للتخطيط. */
  const transport = Math.round(totalDistance() * KM_PRICE[planState.travelMode]);
  const nights = Math.max(0, planState.days - 1);
  const stay = nights * 1200;
  /* تكلفة الأكل (٣٣٧): ١٥٠ ج للفرد في اليوم، رقم تقديري للتخطيط. */
  const food = Math.round(planState.days * (planState.visitors + planState.children) * 150);
  /* البصمة الكربونية (٣٥٢): ١٢٠ جرام CO₂ لكل كيلومتر بالعربية. */
  const carbon = Math.round(totalDistance() * 0.12);
  /* تنقل داخل المدينة (٧٨٤): ١٥٠ ج للفرد في اليوم، تقديري للتخطيط. */
  const local = Math.round(planState.days * (planState.visitors + planState.children) * 150);
  /* الباقشيش (٧٨٥): ١٠٪ من الأكل والمواصلات، تقديري. */
  const tips = Math.round((food + transport) * 0.1);
  const total = tickets + transport + stay + food + local + tips;

  return {
    tickets: tickets,
    transport: transport,
    stay: stay,
    nights: nights,
    food: food,
    local: local,
    tips: tips,
    carbon: carbon,
    perDay: Math.round(total / planState.days),
    total: total
  };
}

/* تنبيهات (٦٤ + ٦٥): يوم فاضي، يوم مزدحم، ويوم أطول من الوقت المتاح.
   بنفترض ٨ ساعات زيارة في اليوم، والمكان الواحد بياخد ساعتين في المتوسط. */
function warnings() {
  const list = [];
  planState.groups.forEach(function (group, day) {
    if (group.length === 0 && planState.restDays.indexOf(day) === -1) {
      list.push('اليوم ' + DAY_NAMES[day] + ' فاضي — ضيف مكان أو خليه راحة.');
    }
    if (group.length > 3) {
      list.push('اليوم ' + DAY_NAMES[day] + ' فيه ' + arabicNumber(group.length) + ' أماكن، ده مزدحم.');
    }
    const km = dayDistance(group);
    if (km > 250) {
      list.push('اليوم ' + DAY_NAMES[day] + ' فيه ' + arabicNumber(Math.round(km)) +
        ' كم سفر، ده يوم تنقّل طويل — ممكن تقسمه على يومين.');
    }
    const hours = group.length * 2 + dayDistance(group) / 70;
    if (hours > 8) {
      list.push('اليوم ' + DAY_NAMES[day] + ' محتاج ' + arabicNumber(Math.round(hours)) + ' ساعات، أكتر من وقت يوم مريح (٨ ساعات).');
    }
  });
  if (planState.days >= 5 && planState.places.length >= planState.days * 2) {
    list.push('خطة طويلة: خد يوم راحة في النص (مثلًا اليوم ' +
      DAY_NAMES[Math.floor(planState.days / 2)] + ') بدل ما تزور كل يوم.');
  }

  /* مواعيد الغلق الأسبوعية (٥٩٩): البيانات بتقول «ما عدا الأحد» لبعض الأماكن،
     فبنحسب يوم الأسبوع لكل يوم في الخطة وننبّه لو التعارض وقع. */
  planState.groups.forEach(function (group, day) {
    const date = new Date(new Date(planState.start + 'T00:00:00').getTime() + day * 86400000);
    const weekday = date.getDay();
    group.forEach(function (id) {
      const info = PLACE_INFO[id] || {};
      if (weekday === 0 && String(info.hours || '').indexOf('ما عدا الأحد') !== -1) {
        list.push('اليوم ' + DAY_NAMES[day] + ' (' + arabicDate(date) + ') يوم أحد، و' +
          nameOf(id) + ' مقفول الأحد — انقله ليوم تاني.');
      }
    });
  });

  /* تنبيه الجواز (٧٩٠) والتأشيرة (٧٩١):
     القاعدة المعروفة إن الجواز لازم يكون صالح ٦ شهور بعد آخر يوم في الرحلة،
     فبنحسب التاريخ ده من بداية الخطة + عدد الأيام وبنقوله للزائر بالنص. */
  const start = new Date(planState.start + 'T00:00:00');
  const lastDay = new Date(start.getTime() + (planState.days - 1) * 86400000);
  const passportUntil = new Date(lastDay.getTime());
  passportUntil.setMonth(passportUntil.getMonth() + 6);
  list.push('جواز السفر: لازم يكون صالح لحد ' + arabicDate(passportUntil) +
    ' (٦ شهور بعد آخر يوم في الرحلة).');

  /* التأشيرة: بنفكّر قبل السفر بوقت كافي — شهرين قبل البداية. */
  const daysToStart = Math.ceil((start - new Date()) / 86400000);
  if (daysToStart > 0 && daysToStart <= 60) {
    list.push('فاضل ' + arabicNumber(daysToStart) + ' يوم على الرحلة — لو لسه ما قدّمتش التأشيرة أو الموافقة الإلكترونية، قدّمها دلوقتي.');
  }
  return list;
}

/* تاريخ بالعربي: ١٢/٤/٢٠٢٧ — من غير فاصل آلاف (arabicNumber بتحط فاصل،
   وسنة ٢٠٢٧ كانت بتطلع ٢٬٠٢٧)، وبنكتبه يدوي عشان ميتغيرش مع لغة المتصفح. */
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/* التاريخ بالعربي باسم الشهر: «٥ مارس ٢٠٢٧».
   الأرقام لوحدها بتعمل لبس مع حقل التاريخ الأصلي (اللي بيرسمه المتصفح بشهر/يوم
   أو يوم/شهر حسب لغة الجهاز)، فاسم الشهر بيقطع الشك. */
function arabicDate(date) {
  const plain = function (n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  };
  return plain(date.getDate()) + ' ' + AR_MONTHS[date.getMonth()] + ' ' + plain(date.getFullYear());
}

/* اقتراح مكان قريب من خطة اليوم (٢٦٩): بنجيب أقرب مكان مش مختار
   لأقرب مكان في الخطة، وبنضيفه في اليوم اللي فيه مكانه. */
function suggestNearby() {
  let best = null;
  planState.groups.forEach(function (group, day) {
    group.forEach(function (id) {
      const from = coordsOf(id);
      if (!from) {
        return;
      }
      Object.keys(PLACE_INFO).forEach(function (otherId) {
        if (planState.places.indexOf(otherId) !== -1 || !coordsOf(otherId)) {
          return;
        }
        const km = distanceKm(from, coordsOf(otherId));
        if (km < 15 && (!best || km < best.km)) {
          best = { id: otherId, km: km, day: day };
        }
      });
    });
  });

  if (!best) {
    toast('مفيش مكان قريب من خطتك لسه. جرّب تضيف مكان كبير الأول.');
    return;
  }
  planState.places.push(best.id);
  recalculate();
  renderAll();
  toast('اقترحنا ' + nameOf(best.id) + ' (' + Math.round(best.km) + ' كم من خطة اليوم ' +
    DAY_NAMES[best.day] + ').');
}

/* خريطة مسار الخطة (٢٧٨ + ٢٧٩): بنرسم حدود مصر وخط بين الأماكن بالترتيب،
   ونكتب المسافة الكلية تحت الخريطة. */
function planRouteMap() {
  if (typeof EGYPT_MAP === 'undefined') {
    return '';
  }
  const map = EGYPT_MAP;
  const sx = map.width / (map.maxLng - map.minLng);
  const sy = map.height / (map.maxLat - map.minLat);

  function pointOf(id) {
    const coords = coordsOf(id);
    if (!coords) {
      return null;
    }
    return [
      ((coords[1] - map.minLng) * sx).toFixed(1),
      ((map.maxLat - coords[0]) * sy).toFixed(1)
    ];
  }

  const lines = planState.groups.map(function (group, day) {
    const points = group.map(pointOf).filter(Boolean);
    if (points.length < 2) {
      return '';
    }
    return '<polyline class="route-line route-day-' + day + '" fill="none" stroke-width="2" ' +
      'points="' + points.map(function (point) { return point.join(','); }).join(' ') + '"></polyline>';
  }).join('');

  const dots = planState.groups.map(function (group, day) {
    return group.map(function (id) {
      const point = pointOf(id);
      if (!point) {
        return '';
      }
      return '<circle class="route-dot route-day-' + day + '" cx="' + point[0] + '" cy="' + point[1] +
        '" r="4"><title>' + nameOf(id) + '</title></circle>';
    }).join('');
  }).join('');

  return '<div class="plan-map">' +
    '<svg viewBox="0 0 ' + map.width + ' ' + map.height + '" role="img" aria-label="خريطة مسار الخطة">' +
      '<path d="' + map.path + '" fill="rgba(200,162,74,0.12)" stroke="rgba(200,162,74,0.45)" stroke-width="1.2"></path>' +
      lines + dots +
    '</svg>' +
    '<p class="plan-map-note">إجمالي التنقل داخل أيام الخطة: ' + arabicNumber(Math.round(totalDistance())) +
      ' كم تقريبًا · ' + arabicNumber(planState.places.length) + ' أماكن في ' +
      arabicNumber(planState.days) + ' أيام</p>' +
    '</div>';
}

function mapsUrl(id) {
  const coords = coordsOf(id);
  return 'https://www.google.com/maps/dir/?api=1&destination=' + coords[0] + ',' + coords[1];
}

function dayMapsUrl(group) {
  if (group.length === 0) {
    return '';
  }
  const first = coordsOf(group[0]);
  const last = coordsOf(group[group.length - 1]);
  let url = 'https://www.google.com/maps/dir/?api=1&origin=' + first[0] + ',' + first[1] +
    '&destination=' + last[0] + ',' + last[1];
  const middle = group.slice(1, -1);
  if (middle.length) {
    url += '&waypoints=' + middle.map(function (id) {
      const coords = coordsOf(id);
      return coords[0] + ',' + coords[1];
    }).join('|');
  }
  return url;
}

// نص جاهز للواتساب (٦٣)
function whatsappText() {
  let text = 'خطة رحلتي في مصر — ' + arabicNumber(planState.days) + ' أيام\n';
  planState.groups.forEach(function (group, day) {
    text += '\nاليوم ' + DAY_NAMES[day] + ':\n';
    group.forEach(function (id, slot) {
      text += '• ' + SLOT_NAMES[slot % SLOT_NAMES.length] + ': ' + nameOf(id) + '\n';
    });
    if (planState.notes[day]) {
      text += 'ملاحظة: ' + planState.notes[day] + '\n';
    }
  });
  const cost = budget();
  text += '\nالتذاكر حوالي ' + arabicNumber(cost.tickets) + ' ج · المواصلات ' + arabicNumber(cost.transport) + ' ج';
  text += '\nمن موقع مصر ٣٦٠';
  return text;
}

function shareUrl() {
  const params = new URLSearchParams();
  params.set('plan', planState.places.join(','));
  params.set('days', String(planState.days));
  params.set('v', String(planState.visitors));
  params.set('c', String(planState.children));
  params.set('t', planState.category);
  params.set('m', planState.travelMode);
  return location.origin + location.pathname + '?' + params.toString();
}

/* بنقرا لينك المشاركة لو موجود (٤٩) */
function loadFromUrl() {
  const params = new URLSearchParams(location.search);
  const plan = params.get('plan');
  if (!plan) {
    return false;
  }
  planState.places = plan.split(',').filter(function (id) {
    return !!PLACE_INFO[id];
  });
  planState.days = Math.min(10, Math.max(1, Number(params.get('days')) || 3));
  planState.visitors = Math.max(1, Number(params.get('v')) || 2);
  planState.children = Math.max(0, Number(params.get('c')) || 0);
  planState.category = params.get('t') === 'foreign' ? 'foreign' : 'egyptian';
  planState.travelMode = ['mixed', 'car', 'public'].indexOf(params.get('m')) !== -1 ? params.get('m') : 'mixed';
  return true;
}

/* استيراد خطة من لينك مشاركة حد تاني (٢٦٦). */
function importPlanFromLink(link) {
  let params;
  try {
    params = new URL(link, location.href).searchParams;
  } catch (error) {
    toast('اللينك مش مفهوم.');
    return;
  }
  const plan = params.get('plan');
  if (!plan) {
    toast('اللينك مفيهوش خطة.');
    return;
  }
  const ids = plan.split(',').filter(function (id) {
    return !!PLACE_INFO[id];
  });
  if (!ids.length) {
    toast('مفيش أماكن معروفة في اللينك.');
    return;
  }
  planState.places = ids;
  planState.days = Math.min(10, Math.max(1, Number(params.get('days')) || 3));
  planState.visitors = Math.max(1, Number(params.get('v')) || 2);
  planState.children = Math.max(0, Number(params.get('c')) || 0);
  planState.category = params.get('t') === 'foreign' ? 'foreign' : 'egyptian';
  planState.travelMode = ['mixed', 'car', 'public'].indexOf(params.get('m')) !== -1 ? params.get('m') : 'mixed';
  renderAll();
  toast('اتستوردت خطة فيها ' + arabicNumber(ids.length) + ' أماكن.');
}

function loadSavedPlans() {
  try {
    savedPlans = JSON.parse(localStorage.getItem(PLAN_STORAGE_KEY) || '{}') || {};
  } catch (error) {
    savedPlans = {};
  }
}

function saveSavedPlans() {
  localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(savedPlans));
}

function saveCurrentPlan() {
  savedPlans[planState.name] = {
    places: planState.places,
    days: planState.days,
    visitors: planState.visitors,
    children: planState.children,
    category: planState.category,
    notes: planState.notes,
    locked: planState.locked,
    restDays: planState.restDays,
    travelMode: planState.travelMode
  };
  saveSavedPlans();
  renderSavedPlans();
  toast('اتحفظت: ' + planState.name);
}

function openSavedPlan(name) {
  const plan = savedPlans[name];
  if (!plan) {
    return;
  }
  planState.name = name;
  planState.places = plan.places.slice();
  planState.days = plan.days;
  planState.visitors = plan.visitors || 2;
  planState.children = plan.children || 0;
  planState.category = plan.category || 'egyptian';
  planState.travelMode = plan.travelMode || 'mixed';
  planState.restDays = plan.restDays || [];
  planState.notes = plan.notes || {};
  planState.locked = plan.locked || [];
  renderAll();
}

/* نسخ خطة محفوظة كخطة جديدة (٢٦٧). */
function duplicateSavedPlan(name) {
  const plan = savedPlans[name];
  if (!plan) {
    return;
  }
  let copyName = name + ' — نسخة';
  let counter = 2;
  while (savedPlans[copyName]) {
    copyName = name + ' — نسخة ' + counter;
    counter++;
  }
  savedPlans[copyName] = JSON.parse(JSON.stringify(plan));
  saveSavedPlans();
  renderSavedPlans();
  toast('اتعملت نسخة: ' + copyName);
}

function deleteSavedPlan(name) {
  delete savedPlans[name];
  saveSavedPlans();
  renderSavedPlans();
}

function toast(message) {
  const box = document.getElementById('planToast');
  if (!box) {
    return;
  }
  box.textContent = message;
  box.hidden = false;
  setTimeout(function () {
    box.hidden = true;
  }, 2200);
}

function recalculate() {
  planState.groups = distribute(planState.places, planState.days, planState.locked, planState.groups);
  saveAutoPlan();
}

/* حفظ تلقائي للخطة (٦٦٣): أي تعديل بيتحفظ على الجهاز، فلو الزائر قفل الصفحة
   أو النت قطع، الخطة ترجع زي ما هي. */
const AUTO_KEY = 'misr360.plan.auto';
let autoReady = false;

function saveAutoPlan() {
  if (!autoReady) {
    return;
  }
  try {
    localStorage.setItem(AUTO_KEY, JSON.stringify({
      places: planState.places,
      days: planState.days,
      visitors: planState.visitors,
      children: planState.children,
      category: planState.category,
      travelMode: planState.travelMode,
      restDays: planState.restDays,
      notes: planState.notes,
      times: planState.times,
      locked: planState.locked,
      name: planState.name
    }));
  } catch (error) {
    /* التخزين ممكن يكون مقفول */
  }
}

function loadAutoPlan() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(AUTO_KEY) || 'null');
  } catch (error) {
    return false;
  }
  if (!saved || !saved.places || !saved.places.length) {
    return false;
  }
  planState.places = saved.places.filter(function (id) {
    return !!PLACE_INFO[id];
  });
  planState.days = Math.min(10, Math.max(1, Number(saved.days) || 3));
  planState.visitors = Math.max(1, Number(saved.visitors) || 2);
  planState.children = Math.max(0, Number(saved.children) || 0);
  planState.category = saved.category === 'foreign' ? 'foreign' : 'egyptian';
  planState.travelMode = ['mixed', 'car', 'public'].indexOf(saved.travelMode) !== -1 ? saved.travelMode : 'mixed';
  planState.restDays = Array.isArray(saved.restDays) ? saved.restDays : [];
  planState.notes = saved.notes || {};
  planState.times = saved.times || {};
  planState.locked = Array.isArray(saved.locked) ? saved.locked : [];
  planState.name = saved.name || planState.name;
  return planState.places.length > 0;
}

/* قايمة «ماذا تحمل» (٥٣): بتتغير حسب الشهر (صيف/شتا) وعدد الأيام.
   عدد التيشيرتات = عدد الأيام + ١، وعدد الجوارب = عدد الأيام. */
function packingList() {
  const month = new Date().getMonth() + 1;
  const summer = month >= 5 && month <= 9;
  const days = planState.days;
  const items = [
    'بطاقة رقم قومي أو باسبور',
    'تيشيرتات × ' + arabicNumber(days + 1),
    'جوارب × ' + arabicNumber(days),
    'حزام واقي شمس وكريم',
    'شاحن وباور بانك',
    'أدوية الشخصية',
    'ميه وقبعة'
  ];
  if (summer) {
    items.push('ملابس قطنية خفيفة');
    items.push('نظارة شمس');
    items.push('منشفة صغيرة');
  } else {
    items.push('جاكيت خفيف للصبح البارد');
    items.push('حذاء مشي مغلق');
  }
  return items;
}

/* ملف تقويم (٦١): حدث لكل يوم بموعد ٩ الصبح، بيتفتح في جوجل كالندر أو آوتلوك.
   الصيغة ICS نص عادي: BEGIN:VEVENT و DTSTART بتاريخ YYYYMMDD. */
function calendarLink() {
  const start = new Date(planState.start + 'T09:00:00');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Misr360//Plan//AR'];

  planState.groups.forEach(function (group, day) {
    if (group.length === 0) {
      return;
    }
    const date = new Date(start.getTime());
    date.setDate(date.getDate() + day);
    const stamp = date.toISOString().slice(0, 10).replace(/-/g, '');
    const names = group.map(nameOf).join(' · ');
    lines.push('BEGIN:VEVENT');
    lines.push('UID:misr360-' + day + '-' + stamp + '@misr360');
    lines.push('DTSTART;VALUE=DATE:' + stamp);
    lines.push('SUMMARY:اليوم ' + DAY_NAMES[day] + ' — ' + names);
    lines.push('DESCRIPTION:' + names.replace(/,/g, '،'));
    /* تذكير قبل الرحلة بأسبوع (٢٧٦): VALARM بيتقرأ في جوجل كالندر وآوتلوك
       وبيفتح إشعار محلي على الموبايل قبل الميعاد ٧ أيام. */
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-P7D');
    lines.push('ACTION:DISPLAY');
    lines.push('DESCRIPTION:رحلتك بعد أسبوع — راجع الحجز والخطة');
    lines.push('END:VALARM');
    /* تذكير قبل الرحلة بيوم (٦١٠): إشعار تاني فيه مواعيد اليوم نفسه. */
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-P1D');
    lines.push('ACTION:DISPLAY');
    lines.push('DESCRIPTION:بكرة: ' + names);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n'));
}

// ---------- الرسم ----------

/* نقل مكان ليوم تاني (٥٦): قايمة صغيرة تحت كل مكان،
   وبتشتغل على الموبايل زي الديسكتوب، وكمان السحب والإفلات شغال بالماوس. */
/* شيل مكان من الخطة (٧٩٩): بنشيله من القايمة ومن اليوم اللي هو فيه،
   وبنعيد حساب الأيام والمسافات والميزانية. */
function removePlace(id) {
  const position = planState.places.indexOf(id);
  if (position === -1) {
    return;
  }
  planState.places.splice(position, 1);
  planState.groups = planState.groups.map(function (group) {
    return group.filter(function (placeId) { return placeId !== id; });
  });
  renderAll();
  toast('اتشال ' + nameOf(id) + ' من الخطة.');
}

function moveSelect(id, currentDay) {
  const options = planState.groups.map(function (group, day) {
    if (day === currentDay) {
      return '';
    }
    const locked = planState.locked.indexOf(day) !== -1;
    return '<option value="' + day + '"' + (locked ? ' disabled' : '') + '>اليوم ' + DAY_NAMES[day] + '</option>';
  }).join('');
  return '<select class="mini-select" data-move="' + id + '" aria-label="انقل المكان ليوم تاني">' +
    '<option value="">نقل…</option>' + options + '</select>';
}

function movePlace(id, day) {
  if (planState.locked.indexOf(day) !== -1) {
    toast('اليوم مقفول — افتحه الأول');
    return;
  }
  planState.groups.forEach(function (group, index) {
    const position = group.indexOf(id);
    if (position !== -1) {
      group.splice(position, 1);
    }
  });
  planState.groups[day].push(id);
  renderSheet();
}

/* كام محافظة الخطة بتغطي (٣٤٧) */
function governorateCount() {
  const set = {};
  planState.places.forEach(function (id) {
    const info = PLACE_INFO[id] || {};
    const region = findLandmark(id) ? findLandmark(id).region : info.region;
    if (region) {
      set[region] = true;
    }
  });
  return Object.keys(set).length;
}

/* كام يوم فاضل على بداية الرحلة (٣٤٤) */
function daysLeft() {
  if (!planState.start) {
    return null;
  }
  const diff = new Date(planState.start + 'T00:00:00') - new Date();
  if (diff < -86400000) {
    return null;          // الرحلة بدأت خلاص
  }
  /* Math.max بيمنع ظهور «-٠» لو بداية الرحلة النهارده */
  return Math.max(0, Math.round(diff / 86400000));
}

/* خريطة اليوم (٣٣٦): جوجل مابز بياخد نقطة بداية ونهاية ومحطات في النص،
   فبنبني اللينك من إحداثيات أماكن اليوم بالترتيب. */
function dayMapUrl(group) {
  const points = group.map(function (id) {
    const coords = coordsOf(id);
    return coords[0] + ',' + coords[1];
  });
  if (points.length === 0) {
    return 'https://www.google.com/maps';
  }
  const origin = points[0];
  const destination = points[points.length - 1];
  const middle = points.slice(1, -1).join('|');
  let url = 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + origin + '&destination=' + destination;
  if (middle) {
    url += '&waypoints=' + encodeURIComponent(middle);
  }
  return url;
}

/* اقتراح وسيلة المواصلات (٣٥٣): قاعدة بسيطة حسب المسافة */
function transportHint(km) {
  if (planState.travelMode === 'car') {
    return km < 3 ? 'مشي شوية' : 'بالعربية';
  }
  if (planState.travelMode === 'public') {
    if (km < 3) {
      return 'مشي';
    }
    return km < 350 ? 'قطر أو باص' : 'قطر أو طيران داخلي';
  }
  if (km < 3) {
    return 'مشي';
  }
  if (km < 60) {
    return 'عربية أو تاكسي';
  }
  if (km < 350) {
    return 'قطر أو باص';
  }
  return 'طيران داخلي';
}

function renderDay(group, day) {
  const locked = planState.locked.indexOf(day) !== -1;
  const rows = group.map(function (id, slot) {
    const info = PLACE_INFO[id] || {};
    const next = group[slot + 1];
    const hop = next ? distanceKm(coordsOf(id), coordsOf(next)) : 0;
    return '<li draggable="true" data-place="' + id + '">' +
      '<span class="slot">' + SLOT_NAMES[slot % SLOT_NAMES.length] + '</span>' +
      '<span class="place"><strong>' + nameOf(id) + '</strong>' +
      '<em>' + (info.duration || '') + '</em></span>' +
      '<a class="mini" href="' + mapsUrl(id) + '" target="_blank" rel="noopener">الاتجاهات</a>' +
      moveSelect(id, day) +
      '<button class="mini remove" type="button" data-remove="' + id + '" aria-label="شيل ' + nameOf(id) + ' من الخطة" title="شيل من الخطة">✕</button>' +
      (next ? '<span class="hop">' + arabicNumber(Math.round(hop)) + ' كم · ' + arabicNumber(driveMinutes(hop)) + ' دقيقة · ' + transportHint(hop) + '</span>' : '') +
      '</li>';
  }).join('');

  const note = planState.notes[day] || '';

  return '<article class="day' + (locked ? ' is-locked' : '') + '">' +
    '<header><h3>اليوم ' + DAY_NAMES[day] + '</h3>' +
    '<label class="day-time">يبدأ <input type="time" data-time="' + day + '" value="' + (planState.times[day] || '09:00') + '"></label>' +
    '<label class="lock"><input type="checkbox" data-lock="' + day + '"' + (locked ? ' checked' : '') + '> قفل اليوم</label></header>' +
    '<ul>' + (rows || '<li class="empty">يوم راحة أو رحلة نيلية.</li>') + '</ul>' +
    (group.length ? '<p class="day-line">المسافة داخل اليوم ' + arabicNumber(Math.round(dayDistance(group))) + ' كم · ' +
      '<a class="mini" href="' + dayMapUrl(group) + '" target="_blank" rel="noopener">افتح اليوم على الخريطة</a></p>' : '') +
    '<textarea class="day-note" data-note="' + day + '" rows="2" placeholder="ملاحظات اليوم (حجز، ميعاد، تليفون)">' + escapeHtml(note) + '</textarea>' +
    '</article>';
}

function renderSheet() {
  const result = document.getElementById('planResult');
  if (!result) {
    return;
  }
  if (planState.places.length === 0) {
    result.innerHTML = '<p class="plan-empty">اختار مكان واحد على الأقل عشان نعمل الخطة.</p>';
    return;
  }

  const cost = budget();
  const alerts = warnings();
  /* لو بداية الرحلة خلال أسبوع، بنفكّر الزائر في الصفحة نفسها كمان (٢٧٦). */
  const startDate = new Date(planState.start + 'T00:00:00');
  const daysToStart = Math.ceil((startDate - new Date()) / 86400000);
  if (daysToStart === 0) {
    alerts.push('رحلتك النهارده — راجع الحجز والخطة.');
  } else if (daysToStart > 0 && daysToStart <= 7) {
    alerts.push('رحلتك بعد ' + arabicNumber(daysToStart) + ' يوم — راجع الحجز والخطة.');
  }

  result.innerHTML =
    '<p class="plan-summary">' + arabicNumber(planState.days) + ' أيام · ' +
      arabicNumber(planState.places.length) + ' أماكن · ' +
      arabicNumber(Math.round(totalDistance())) + ' كم · ' +
      arabicNumber(governorateCount()) + ' محافظة' +
      (daysLeft() === null ? '' : ' · فاضل ' + arabicNumber(daysLeft()) + ' يوم على الرحلة') + '</p>' +
    planState.groups.map(renderDay).join('') +
    '<div class="plan-budget">' +
      '<h3>الميزانية التقديرية</h3>' +
      '<ul>' +
        '<li><span>تذاكر الدخول</span><strong>' + arabicNumber(cost.tickets) + ' ج</strong></li>' +
        '<li><span>المواصلات (' + arabicNumber(KM_PRICE[planState.travelMode]) + ' ج/كم · ' + TRAVEL_NAMES[planState.travelMode] + ')</span><strong>' + arabicNumber(cost.transport) + ' ج</strong></li>' +
        '<li><span>الإقامة (' + arabicNumber(cost.nights) + ' ليلة)</span><strong>' + arabicNumber(cost.stay) + ' ج</strong></li>' +
        '<li><span>الأكل (١٥٠ ج للفرد/يوم)</span><strong>' + arabicNumber(cost.food) + ' ج</strong></li>' +
        '<li><span>تنقل داخل المدينة (١٥٠ ج للفرد/يوم)</span><strong>' + arabicNumber(cost.local) + ' ج</strong></li>' +
        '<li><span>باقشيش تقديري (١٠٪ من الأكل والمواصلات)</span><strong>' + arabicNumber(cost.tips) + ' ج</strong></li>' +
        '<li class="total"><span>الإجمالي</span><strong>' + arabicNumber(cost.total) + ' ج</strong></li>' +
        '<li><span>المتوسط في اليوم (' + arabicNumber(planState.days) + ' أيام)</span><strong>' + arabicNumber(cost.perDay) + ' ج</strong></li>' +
      '</ul>' +
      '<p class="sheet-note">البصمة الكربونية التقديرية للتنقل: ' + arabicNumber(cost.carbon) + ' كجم CO₂.</p>' +
      '<p class="sheet-note">أرقام تقديرية للتخطيط، والأطفال تحت ٦ سنين مجانًا في أغلب المواقع. للـPDF اختار «حفظ كـ PDF» في نافذة الطباعة.</p>' +
    '</div>' +
    (alerts.length ? '<ul class="plan-alerts">' + alerts.map(function (text) {
      return '<li>' + text + '</li>';
    }).join('') + '</ul>' : '') +
    planRouteMap() +
    '<div class="plan-pack">' +
      '<h3>ماذا تحمل</h3>' +
      '<ul>' + packingList().map(function (item) {
        return '<li>' + item + '</li>';
      }).join('') + '</ul>' +
    '</div>' +
    checklistHtml() +
    '<label class="field field-date"><span>بداية الرحلة</span>' +
      '<input id="startDate" type="date" lang="ar-EG" value="' + planState.start + '">' +
      /* حقل التاريخ الأصلي بيرسمه المتصفح بلغة الجهاز (12/13/2026)، فبنكتب
         التاريخ بصيغة عربية تحته عشان مفيش لبس في اليوم والشهر (٦٧٨). */
      '<span class="date-ar" id="startDateAr">' + arabicDate(new Date(planState.start + 'T00:00:00')) + '</span></label>' +
    '<div class="plan-actions">' +
      '<button class="btn-primary" id="printPlan" type="button">اطبع الخطة</button>' +
      '<button class="btn-ghost" id="printOne" type="button">صفحة واحدة</button>' +
      '<a class="btn-ghost" id="calPlan" download="misr360-plan.ics" href="' + calendarLink() + '">أضف للتقويم</a>' +
      '<button class="btn-ghost" id="sharePlan" type="button">لينك المشاركة</button>' +
      '<button class="btn-ghost" id="waPlan" type="button">نص واتساب</button>' +
      '<button class="btn-ghost" id="savePlanAs" type="button">حفظ الخطة</button>' +
      '<button class="btn-ghost" id="csvPlan" type="button">تصدير CSV</button>' +
      '<button class="btn-ghost" id="textPlan" type="button">نسخ الخطة كنص</button>' +
      '<button class="btn-ghost" id="textPlanEn" type="button">English text</button>' +
      '<button class="btn-ghost" id="imagePlan" type="button">حمّل الخطة صورة</button>' +
      '<button class="btn-ghost" id="txtFilePlan" type="button">حمّل الخطة نص</button>' +
      '<button class="btn-ghost" id="bwPlan" type="button">طباعة أبيض وأسود</button>' +
      '<button class="btn-ghost" id="fillDay" type="button">املأ اليوم الأول</button>' +
      '<button class="btn-ghost" id="farFirst" type="button" aria-pressed="false">ابدأ بالأبعد</button>' +
      '<button class="btn-ghost" id="compareBudget" type="button">قارن بخطة محفوظة</button>' +
      '<button class="btn-ghost" id="importPlan" type="button">استورد من لينك</button>' +
      '<label class="btn-ghost">استورد CSV<input id="importCsv" type="file" accept=".csv,text/csv" hidden></label>' +
      '<button class="btn-ghost" id="suggestNear" type="button">اقترح مكان قريب</button>' +
      '<button class="btn-ghost" id="restDay" type="button">يوم راحة في النص</button>' +
    '</div>';

  bindSheetEvents();
}

/* قايمة الحجز (٢٧٧): ٥ بنود أساسية، كل بند ليه علامة «خلص» بتتحفظ
   في المتصفح، فتقدر تقفل الصفحة وترجع تكمل من نفس المكان. */
const CHECKLIST = [
  'تذاكر الطيران أو القطر',
  'حجز الفندق وتأكيده',
  'تذاكر دخول المعالم',
  'جواز السفر/التأشيرة إن كنت أجنبي',
  'تأمين سفر وتأكيد رقم الطوارئ'
];

function checklistState() {
  try {
    return JSON.parse(localStorage.getItem('misr360.checklist') || '{}');
  } catch (error) {
    return {};
  }
}

function saveChecklist(state) {
  try {
    localStorage.setItem('misr360.checklist', JSON.stringify(state));
  } catch (error) {
    // التخزين ممكن يكون مقفول
  }
}

/* صيغة العدد في العربي: ١ = مفرد، ٢ = مثنى، ٣–١٠ = جمع، ١١+ = تمييز منصوب. */
function arCount(n, one, two, few, many) {
  if (n === 1) { return one; }
  if (n === 2) { return two; }
  if (n >= 3 && n <= 10) { return arabicNumber(n) + ' ' + few; }
  return arabicNumber(n) + ' ' + many;
}

function checklistHtml() {
  const done = checklistState();
  const finished = CHECKLIST.filter(function (_, index) { return done[index]; }).length;
  /* شهادة مشاركة (٦٥١): بتظهر لما كل بنود الحجز تتعلّم، وبتتطبع مع الخطة. */
  const certificate = finished === CHECKLIST.length && planState.places.length
    ? '<div class="plan-cert"><p class="cert-kicker">شهادة إكمال</p>' +
      '<h4>خطة رحلتك جاهزة</h4>' +
      '<p>خلصت ' + arCount(CHECKLIST.length, 'بند واحد', 'بندين', 'بنود', 'بندًا') +
      '. الخطة ' + arCount(planState.days, 'يوم واحد', 'يومين', 'أيام', 'يومًا') + ' لـ' +
      arCount(planState.places.length, 'مكان واحد', 'مكانين', 'أماكن', 'مكانًا') + ' في ' +
      arCount(governorateCount(), 'محافظة واحدة', 'محافظتين', 'محافظات', 'محافظة') + '.</p>' +
      '<p class="cert-date">' + arabicDate(new Date()) + '</p></div>'
    : '';
  return '<div class="plan-checklist"><h3>قايمة الحجز</h3><ul>' +
    CHECKLIST.map(function (item, index) {
      return '<li><label><input type="checkbox" data-check="' + index + '"' +
        (done[index] ? ' checked' : '') + '> ' + item + '</label></li>';
    }).join('') + '</ul>' + certificate + '</div>';
}

function bindSheetEvents() {
  document.querySelectorAll('[data-time]').forEach(function (input) {
    input.addEventListener('change', function () {
      planState.times[this.dataset.time] = this.value;
      renderSheet();
    });
  });

  document.querySelectorAll('[data-check]').forEach(function (box) {
    box.addEventListener('change', function () {
      const state = checklistState();
      state[this.dataset.check] = this.checked;
      saveChecklist(state);
      toast(this.checked ? 'تمام، البند اتعلّم خلص.' : 'رجعنا البند لسه مطلوب.');
      /* آخر بند بيتعلّم = الشهادة بتظهر (٦٥١)، فبنعيد رسم اللوحة مرة واحدة. */
      if (this.checked && CHECKLIST.every(function (_, i) { return state[i]; })) {
        renderSheet();
      }
    });
  });
  document.getElementById('printPlan').addEventListener('click', printPlan);
  document.getElementById('csvPlan').addEventListener('click', downloadCsv);
  document.getElementById('textPlan').addEventListener('click', copyPlanText);
  document.getElementById('restDay').addEventListener('click', toggleRestDay);
  document.getElementById('textPlanEn').addEventListener('click', copyPlanTextEn);
  document.getElementById('imagePlan').addEventListener('click', downloadPlanImage);
  document.getElementById('txtFilePlan').addEventListener('click', downloadPlanTxt);
  document.getElementById('bwPlan').addEventListener('click', function () {
    document.body.classList.add('print-bw');
    window.print();
    setTimeout(function () {
      document.body.classList.remove('print-bw');
    }, 500);
  });
  document.getElementById('compareBudget').addEventListener('click', compareBudget);
  document.getElementById('fillDay').addEventListener('click', fillDay);
  const farButton = document.getElementById('farFirst');
  farButton.setAttribute('aria-pressed', planState.farthestFirst ? 'true' : 'false');
  farButton.addEventListener('click', function () {
    planState.farthestFirst = !planState.farthestFirst;
    this.setAttribute('aria-pressed', planState.farthestFirst ? 'true' : 'false');
    renderAll();
  });
  document.getElementById('suggestNear').addEventListener('click', suggestNearby);
  /* استيراد خطة من CSV (٣٥٦): بنقرا العمود الأول، وبنطابق الاسم أو الـid
     مع أماكن الخطة المعروفة. */
  document.getElementById('importCsv').addEventListener('change', function () {
    const file = this.files && this.files[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      const text = String(reader.result || '');
      const rows = text.split(/\r?\n/).slice(1);
      const found = [];
      rows.forEach(function (row) {
        const cell = (row.split(',')[0] || '').replace(/"/g, '').trim();
        if (!cell) {
          return;
        }
        const byId = PLACE_INFO[cell] ? cell : null;
        const byName = Object.keys(PLACE_INFO).filter(function (id) {
          return nameOf(id) === cell;
        })[0];
        const id = byId || byName;
        if (id && found.indexOf(id) === -1) {
          found.push(id);
        }
      });
      if (found.length === 0) {
        toast('ملف CSV مفيهوش أسماء أماكن معروفة.');
        return;
      }
      planState.places = found;
      renderAll();
      toast('اتضاف ' + arabicNumber(found.length) + ' مكان من الملف.');
    };
    reader.readAsText(file, 'utf-8');
  });

  document.getElementById('importPlan').addEventListener('click', function () {
    const link = window.prompt('الصق لينك الخطة اللي وصلك:');
    if (link) {
      importPlanFromLink(link);
    }
  });
  document.getElementById('printOne').addEventListener('click', function () {
    printPlan(true);
  });
  document.getElementById('startDate').addEventListener('change', function (event) {
    planState.start = event.target.value;
    renderSheet();
  });
  document.getElementById('sharePlan').addEventListener('click', copyShareLink);
  document.getElementById('waPlan').addEventListener('click', copyWhatsapp);
  document.getElementById('savePlanAs').addEventListener('click', saveCurrentPlan);

  document.querySelectorAll('[data-note]').forEach(function (box) {
    box.addEventListener('change', function () {
      planState.notes[box.dataset.note] = box.value;
    });
  });

  document.querySelectorAll('[data-move]').forEach(function (box) {
    box.addEventListener('change', function () {
      if (box.value !== '') {
        movePlace(box.dataset.move, Number(box.value));
      }
    });
  });

  document.querySelectorAll('[data-remove]').forEach(function (button) {
    button.addEventListener('click', function () {
      removePlace(button.dataset.remove);
    });
  });

  let dragging = '';
  document.querySelectorAll('[data-place]').forEach(function (row) {
    row.addEventListener('dragstart', function () {
      dragging = row.dataset.place;
      row.classList.add('is-dragging');
    });
    row.addEventListener('dragend', function () {
      row.classList.remove('is-dragging');
      dragging = '';
    });
  });

  document.querySelectorAll('.day').forEach(function (card, day) {
    card.addEventListener('dragover', function (event) {
      event.preventDefault();
      card.classList.add('is-over');
    });
    card.addEventListener('dragleave', function () {
      card.classList.remove('is-over');
    });
    card.addEventListener('drop', function (event) {
      event.preventDefault();
      card.classList.remove('is-over');
      if (dragging) {
        movePlace(dragging, day);
      }
    });
  });

  document.querySelectorAll('[data-lock]').forEach(function (box) {
    box.addEventListener('change', function () {
      const day = Number(box.dataset.lock);
      const position = planState.locked.indexOf(day);
      if (box.checked && position === -1) {
        planState.locked.push(day);
      }
      if (!box.checked && position !== -1) {
        planState.locked.splice(position, 1);
      }
      renderSheet();
    });
  });
}

function copyShareLink() {
  const url = shareUrl();
  /* مشاركة من الموبايل (١١٥): لو المتصفح بيدعم المشاركة الأصلية بنستخدمها،
     وإلا بننسخ اللينك. */
  if (navigator.share) {
    navigator.share({ title: 'خطة رحلتي في مصر', url: url }).catch(function () {
      // المستخدم قفل نافذة المشاركة
    });
    return;
  }
  navigator.clipboard.writeText(url).then(function () {
    toast('اتنسخ لينك الخطة');
  }).catch(function () {
    window.prompt('انسخ اللينك:', url);
  });
}

function copyWhatsapp() {
  navigator.clipboard.writeText(whatsappText()).then(function () {
    toast('اتنسخ نص الواتساب');
  }).catch(function () {
    window.prompt('انسخ النص:', whatsappText());
  });
}

/* تصدير الخطة كملف CSV يفتح في إكسل (٢٧٤).
   الأعمدة: اليوم، الترتيب، المكان، المحافظة، خط العرض، خط الطول. */
function planCsv() {
  const en = localStorage.getItem('misr360.lang') === 'en';
  const rows = [en
    ? ['Day', 'Order', 'Place', 'Region', 'Latitude', 'Longitude']
    : ['اليوم', 'الترتيب', 'المكان', 'المحافظة', 'خط العرض', 'خط الطول']];
  planState.groups.forEach(function (group, day) {
    group.forEach(function (id, slot) {
      const coords = coordsOf(id) || [0, 0];
      rows.push([
        String(day + 1),
        String(slot + 1),
        en ? nameEnOf(id) : nameOf(id),
        en ? regionEnOf(id) : regionOf(id),
        String(coords[0]),
        String(coords[1])
      ]);
    });
  });
  return rows.map(function (row) {
    return row.map(function (cell) {
      return '"' + String(cell).replace(/"/g, '""') + '"';
    }).join(',');
  }).join('\r\n');
}

/* مقارنة الميزانية (٣٦٠): بنقارن الخطة الحالية بأول خطة محفوظة،
   وبنقول الفرق في الإجمالي وعدد الأماكن. */
function compareBudget() {
  const names = Object.keys(savedPlans);
  if (names.length === 0) {
    toast('مفيش خطة محفوظة تقارن بيها. احفظ الخطة الأول.');
    return;
  }
  const other = savedPlans[names[0]];
  const current = budget();
  const before = { places: planState.places.slice(), days: planState.days };
  planState.places = other.places.slice();
  planState.days = other.days || planState.days;
  const saved = budget();
  planState.places = before.places;
  planState.days = before.days;
  const diff = current.total - saved.total;
  toast('«' + names[0] + '»: ' + arabicNumber(saved.total) + ' ج · خطتك: ' + arabicNumber(current.total) +
    ' ج · الفرق ' + (diff >= 0 ? '+' : '−') + arabicNumber(Math.abs(diff)) + ' ج');
}

/* نسخ الخطة كنص (٣٤٨): نفس اللي بيتطبع بس على شكل نص عادي. */
function planText() {
  const lines = ['خطة رحلتي في مصر — ' + planState.name, 'البداية: ' + planState.start, ''];
  planState.groups.forEach(function (group, day) {
    lines.push('اليوم ' + DAY_NAMES[day] + ' (' + (planState.times[day] || '09:00') + ')');
    group.forEach(function (id, slot) {
      lines.push('  ' + (slot + 1) + '. ' + nameOf(id));
    });
    if (planState.notes[day]) {
      lines.push('  ملاحظة: ' + planState.notes[day]);
    }
    lines.push('');
  });
  return lines.join('\n');
}

/* الخطة في صورة واحدة (٦١١ + ٦٣٤): بنرسم الخطة على canvas وننزّلها PNG،
   تتبعت واتساب أو تتطبع. مفيش أي مكتبة خارجية. */
function downloadPlanImage() {
  const width = 1080;
  const lineHeight = 46;
  const rows = [];
  planState.groups.forEach(function (group, day) {
    rows.push({ text: 'اليوم ' + DAY_NAMES[day], bold: true });
    group.forEach(function (id, slot) {
      rows.push({ text: '   ' + SLOT_NAMES[slot % SLOT_NAMES.length] + ': ' + nameOf(id), bold: false });
    });
  });
  const height = 380 + rows.length * lineHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14110e';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#c8a24a';
  ctx.font = 'bold 54px Amiri, serif';
  ctx.textAlign = 'center';
  ctx.fillText('خطة رحلتي في مصر', width / 2, 100);
  ctx.font = '30px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillStyle = 'rgba(250,246,238,0.75)';
  ctx.fillText(arabicNumber(planState.days) + ' أيام · ' + arabicNumber(planState.places.length) + ' أماكن · مصر ٣٦٠', width / 2, 152);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#faf6ee';
  let y = 240;
  rows.forEach(function (row) {
    ctx.font = (row.bold ? 'bold 36px' : '30px') + ' "IBM Plex Sans Arabic", sans-serif';
    ctx.fillStyle = row.bold ? '#c8a24a' : '#faf6ee';
    ctx.fillText(row.text, width - 70, y);
    y += lineHeight;
  });
  canvas.toBlob(function (blob) {
    const link = document.createElement('a');
    link.download = 'misr360-plan.png';
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 4000);
    toast('نزّلنا الخطة كصورة.');
  });
}

/* نسخة إنجليزي من الخطة (٥٩٠): للسواق والفندق وأي حد مش بيقرا عربي. */
function planTextEn() {
  const lines = ['Egypt trip — ' + planState.days + ' days', ''];
  planState.groups.forEach(function (group, day) {
    lines.push('Day ' + (day + 1) + ' · start ' + (planState.times[day] || '09:00'));
    group.forEach(function (id, slot) {
      lines.push('  ' + (slot + 1) + '. ' + nameEnOf(id) + ' — ' + regionEnOf(id));
    });
    if (planState.notes[day]) {
      lines.push('  Note: ' + planState.notes[day]);
    }
    lines.push('');
  });
  lines.push('From Egypt 360');
  return lines.join('\n');
}

function copyPlanTextEn() {
  navigator.clipboard.writeText(planTextEn()).then(function () {
    toast('English plan copied.');
  }).catch(function () {
    window.prompt('Copy the plan:', planTextEn());
  });
}

function copyPlanText() {
  navigator.clipboard.writeText(planText()).then(function () {
    toast('الخطة اتنسخت كنص.');
  }).catch(function () {
    window.prompt('انسخ الخطة:', planText());
  });
}

/* ملء اليوم (٣٥٩): بيضيف أقرب مكان مش في الخطة لليوم الأول. */
function fillDay() {
  const unplanned = Object.keys(PLACE_INFO).filter(function (id) {
    return planState.places.indexOf(id) === -1;
  });
  if (unplanned.length === 0) {
    toast('كل الأماكن في الخطة خلاص.');
    return;
  }
  const target = planState.groups[0] || [];
  const anchor = target.length ? coordsOf(target[target.length - 1]) : [30.04, 31.23];
  let best = null;
  let bestDistance = Infinity;
  unplanned.forEach(function (id) {
    const km = distanceKm(anchor, coordsOf(id));
    if (km < bestDistance) {
      bestDistance = km;
      best = id;
    }
  });
  if (best) {
    planState.places.push(best);
    renderAll();
    toast('اتضاف ' + nameOf(best) + ' لليوم الأول (' + arabicNumber(Math.round(bestDistance)) + ' كم).');
  }
}

function downloadCsv() {
  const blob = new Blob(['\ufeff' + planCsv()], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'misr360-plan.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 1000);
  toast(localStorage.getItem('misr360.lang') === 'en'
    ? 'Plan downloaded as a CSV file that opens in Excel.'
    : 'الخطة نزلت كملف CSV يفتح في إكسل.');
}

/* نسخة قابلة للتعديل من الخطة (٦٠٥): ملف نصي عادي، الزائر يعدّله في أي
   برنامج ويرجّعه ورق أو يبعته للمنظّم. */
function downloadPlanTxt() {
  const blob = new Blob([planText()], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'misr360-plan.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 1000);
  toast('الخطة نزلت ملف نصي تقدر تعدّله.');
}

function printPlan(compact, silent) {
  const sheet = document.getElementById('printSheet');
  document.body.classList.toggle('compact-print', !!compact);
  const cost = budget();
  sheet.innerHTML =
    '<header class="print-head">' +
      '<h1>خطة رحلتي في مصر</h1>' +
      '<p>' + planState.name + ' · ' + arabicNumber(planState.days) + ' أيام · ' +
        arabicNumber(planState.places.length) + ' أماكن · ' + arabicNumber(cost.total) + ' ج تقديري</p>' +
    '</header>' +
    planState.groups.map(function (group, day) {
      return '<article class="day"><h3>اليوم ' + DAY_NAMES[day] + '</h3><ul>' +
        group.map(function (id, slot) {
          return '<li>' + SLOT_NAMES[slot % SLOT_NAMES.length] + ' — ' + nameOf(id) + '</li>';
        }).join('') + '</ul>' +
        (planState.notes[day] ? '<p>ملاحظة: ' + planState.notes[day] + '</p>' : '') +
        '</article>';
    }).join('') +
    '<footer class="print-foot">' +
      '<div class="print-qr">' +
        (typeof qrSvg === 'function' ? qrSvg(shareUrl(), 104) : '') +
        '<span>امسح الكود تفتح الخطة على الموبايل</span>' +
      '</div>' +
      '<p>اتعملت على موقع «مصر ٣٦٠» — ' + shareUrl() + '</p>' +
    '</footer>';
  if (!silent) {
    window.print();
  }
}

function renderPicks() {
  const picks = document.getElementById('picks');
  if (!picks) {
    return;
  }
  picks.innerHTML = '';
  LANDMARKS.forEach(function (landmark) {
    const label = document.createElement('label');
    label.className = 'pick';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = landmark.id;
    input.checked = planState.places.indexOf(landmark.id) !== -1;
    input.addEventListener('change', function () {
      const position = planState.places.indexOf(landmark.id);
      if (input.checked && position === -1) {
        planState.places.push(landmark.id);
      }
      if (!input.checked && position !== -1) {
        planState.places.splice(position, 1);
      }
      recalculate();
      renderSheet();
    });
    const text = document.createElement('span');
    text.innerHTML = '<strong>' + landmark.name + '</strong><small>' + landmark.region + '</small>';
    label.appendChild(input);
    label.appendChild(text);
    picks.appendChild(label);
  });
}

function renderControls() {
  document.getElementById('daysOut').textContent = arabicNumber(planState.days);
  document.getElementById('visitorsOut').textContent = arabicNumber(planState.visitors);
  document.getElementById('childrenOut').textContent = arabicNumber(planState.children);
  document.getElementById('planName').value = planState.name;
  document.getElementById('ticketCategory').value = planState.category;
  document.getElementById('travelMode').value = planState.travelMode;
}

function renderSavedPlans() {
  const box = document.getElementById('savedPlans');
  if (!box) {
    return;
  }
  const names = Object.keys(savedPlans);
  if (!names.length) {
    box.innerHTML = '<p class="sheet-note">مفيش خطط محفوظة لسه.</p>';
    return;
  }
  box.innerHTML = names.map(function (name) {
    return '<span class="saved-plan">' +
      '<button type="button" data-open="' + escapeHtml(name) + '">' + escapeHtml(name) + '</button>' +
      '<button type="button" class="mini" data-copy="' + escapeHtml(name) + '" aria-label="نسخة">⧉</button>' +
      '<button type="button" class="mini" data-del="' + escapeHtml(name) + '" aria-label="حذف">×</button>' +
      '</span>';
  }).join('');

  box.querySelectorAll('[data-open]').forEach(function (button) {
    button.addEventListener('click', function () {
      openSavedPlan(button.dataset.open);
    });
  });
  box.querySelectorAll('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      duplicateSavedPlan(button.dataset.copy);
    });
  });
  box.querySelectorAll('[data-del]').forEach(function (button) {
    button.addEventListener('click', function () {
      deleteSavedPlan(button.dataset.del);
    });
  });
}

function renderAll() {
  /* لو الخطة اترسمت قبل setupPlan (مثلًا الصفحة اتفتحت على طول)، بنسترجع
     الحفظ التلقائي هنا مرة واحدة (٦٦٣). */
  if (!autoReady) {
    loadAutoPlan();
    autoReady = true;
  }
  renderControls();
  renderPicks();
  recalculate();
  renderSheet();
  renderSavedPlans();
}

/* يوم راحة في النص (٦٠٢): بنعلّم يوم في وسط الخطة فاضي، والمعالم بتتوزع على الباقي. */
function toggleRestDay() {
  const middle = Math.floor(planState.days / 2);
  const at = planState.restDays.indexOf(middle);
  if (at === -1) {
    planState.restDays.push(middle);
    toast('اليوم ' + DAY_NAMES[middle] + ' بقى يوم راحة.');
  } else {
    planState.restDays.splice(at, 1);
    toast('اليوم ' + DAY_NAMES[middle] + ' رجع للخطة.');
  }
  recalculate();
  renderSheet();
}

/* توزيع متساوي بين مدينتين (٦٠٣): بنقسم الأيام نصين بين أكبر منطقتين في
   الخطة، وكل منطقة بتتوزّع على أيامها بالتبادل. بعدها بنقفل الأيام عشان
   التوزيع يثبت لو الزائر غيّر أي حاجة تانية. */
function evenSplit() {
  const regions = clusterPlaces(planState.places).sort(function (a, b) {
    return b.length - a.length;
  });
  if (regions.length < 2) {
    toast('اختار معالم من أكتر من محافظة الأول.');
    return;
  }
  const days = planState.days;
  const rest = regions.slice(1).reduce(function (all, part) {
    return all.concat(part);
  }, []);
  /* الأيام بتتقسم بنسبة عدد الأماكن، فمفيش يوم فاضي وأماكن مستنية. */
  const half = Math.max(1, Math.min(days - 1, Math.round(days * regions[0].length /
    (regions[0].length + rest.length))));
  const groups = [];
  for (let day = 0; day < days; day++) {
    groups.push([]);
  }
  const put = function (list, from, to) {
    const slots = Math.max(1, to - from);
    list.forEach(function (id, index) {
      groups[from + (index % slots)].push(id);
    });
  };
  put(orderChain(regions[0]), 0, half);
  put(orderChain(rest), half, days);
  planState.groups = groups;
  planState.restDays = [];
  planState.locked = groups.map(function (group, day) {
    return day;
  });
  recalculate();
  renderAll();
  toast('اتوزّعت ' + arabicNumber(days) + ' أيام بين منطقتين بالتساوي.');
}

function changeDays(step) {
  planState.days = Math.max(1, Math.min(10, planState.days + step));
  planState.locked = planState.locked.filter(function (day) {
    return day < planState.days;
  });
  planState.restDays = planState.restDays.filter(function (day) {
    return day < planState.days;
  });
  recalculate();
  renderControls();
  renderSheet();
}

function applyTemplate(days) {
  planState.days = days;
  planState.places = PLAN_TEMPLATES[days].slice();
  planState.locked = [];
  planState.notes = {};
  recalculate();
  renderAll();
}

function openPlanSheet(open) {
  const sheet = document.getElementById('planSheet');
  const backdrop = document.getElementById('backdrop');
  sheet.classList.toggle('is-open', open);
  backdrop.hidden = !open;
  sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
}

let planReady = false;

function setupPlan() {
  /* لو اتنادت مرتين (main.js + DOMContentLoaded) منعملش ربط مكرر. */
  if (planReady) {
    return;
  }
  planReady = true;
  loadSavedPlans();
  if (loadFromUrl()) {
    openPlanSheet(true);
  } else {
    loadAutoPlan();
  }
  autoReady = true;
  renderAll();

  document.getElementById('planBtn').addEventListener('click', function () {
    openPlanSheet(true);
  });
  document.getElementById('closePlan').addEventListener('click', function () {
    openPlanSheet(false);
  });
  document.getElementById('backdrop').addEventListener('click', function () {
    openPlanSheet(false);
  });
  document.getElementById('daysMinus').addEventListener('click', function () {
    changeDays(-1);
  });
  document.getElementById('daysPlus').addEventListener('click', function () {
    changeDays(1);
  });
  document.getElementById('visitorsMinus').addEventListener('click', function () {
    planState.visitors = Math.max(1, planState.visitors - 1);
    renderControls();
    renderSheet();
  });
  document.getElementById('visitorsPlus').addEventListener('click', function () {
    planState.visitors = Math.min(20, planState.visitors + 1);
    renderControls();
    renderSheet();
  });
  document.getElementById('childrenMinus').addEventListener('click', function () {
    planState.children = Math.max(0, planState.children - 1);
    renderControls();
    renderSheet();
  });
  document.getElementById('childrenPlus').addEventListener('click', function () {
    planState.children = Math.min(10, planState.children + 1);
    renderControls();
    renderSheet();
  });
  document.getElementById('ticketCategory').addEventListener('change', function (event) {
    planState.category = event.target.value;
    renderSheet();
  });
  document.getElementById('travelMode').addEventListener('change', function (event) {
    planState.travelMode = event.target.value;
    renderSheet();
  });
  document.getElementById('planName').addEventListener('change', function (event) {
    planState.name = event.target.value.trim() || 'خطتي';
  });
  document.getElementById('buildPlan').addEventListener('click', renderSheet);
  document.getElementById('evenSplit').addEventListener('click', evenSplit);

  document.querySelectorAll('[data-template]').forEach(function (button) {
    button.addEventListener('click', function () {
      applyTemplate(Number(button.dataset.template));
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      openPlanSheet(false);
    }
  });
}

/* لينك طباعة مباشر: index.html?print=1 بيبني خطة ٣ أيام ويطبع ورقتها على طول. */
if (new URLSearchParams(location.search).get('print') === '1') {
  if (!planState.places.length) {
    applyTemplate(3);
  }
  renderAll();
  printPlan(false, true);
}

/* لينك مباشر لتاب الخطة: index.html?tab=plan يفتحها على طول. */
if (new URLSearchParams(location.search).get('tab') === 'plan') {
  openPlanSheet(true);
}

/* لو الصفحة اشتغلت من غير WebGL، main.js بيقف قبل ما يجهّز الخطة،
   فبنجهّزها هنا عشان «ابنِ خطتك» يفضل شغال (٦٦٣). */
document.addEventListener('DOMContentLoaded', function () {
  if (!planReady && document.getElementById('planBtn')) {
    setupPlan();
  }
});
