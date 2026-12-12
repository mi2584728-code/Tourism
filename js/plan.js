/* ==========================================================================
   plan.js — لوحة "خطة رحلتك": بتختار الأماكن وعدد الأيام،
   وبتوزّعهم على الأيام، وبتطلع ورقة قابلة للطباعة.
   ========================================================================== */

const PLAN_STORAGE_KEY = 'misr360.plan';
const DAY_NAMES = ['الأول', 'التاني', 'التالت', 'الرابع', 'الخامس', 'السادس', 'السابع'];
const SLOT_NAMES = ['صباحًا', 'بعد الضهر', 'بالليل'];

// الأرقام بالعربي زي باقي الواجهة (٣ بدل 3)
function arabicNumber(value) {
  return value.toLocaleString('ar-EG');
}

const planState = {
  selected: ['giza', 'luxor', 'sea', 'cairo'],
  days: 3
};

/* التوزيع بالدور:
   المكان الأول لليوم الأول، والتاني لليوم التاني، وهكذا،
   ولما نخلص عدد الأيام نرجع لأول يوم تاني.
   كده كل الأماكن بتتحط، والأيام بتتقسم بالتساوي. */
function distribute(places, days) {
  const groups = [];
  for (let day = 0; day < days; day++) {
    groups.push([]);
  }
  places.forEach(function (place, index) {
    groups[index % days].push(place);
  });
  return groups;
}

// بنقرا آخر خطة محفوظة في المتصفح (لو موجودة)
function loadSavedPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAN_STORAGE_KEY) || 'null');
    if (saved && Array.isArray(saved.selected)) {
      planState.selected = saved.selected;
      planState.days = saved.days || 3;
    }
  } catch (error) {
    // لو البيانات القديمة باظت، بنكمل بالإعدادات الافتراضية
  }
}

function savePlan() {
  localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify({
    selected: planState.selected,
    days: planState.days
  }));
}

// بنبني الورقة اللي بتتطبع (ونفس المحتوى بنعرضه في اللوحة)
function buildPlanMarkup() {
  const places = planState.selected.map(findLandmark);
  const groups = distribute(places, planState.days);

  const daysMarkup = groups.map(function (group, index) {
    const items = group.map(function (place, slot) {
      return '<li><span class="slot">' + SLOT_NAMES[slot % SLOT_NAMES.length] + '</span>' +
        '<span class="place"><strong>' + place.name + '</strong>' +
        '<em>' + place.region + ' · ' + place.facts[2].value + '</em></span></li>';
    }).join('');

    const empty = '<li class="empty">يوم راحة أو رحلة نيلية.</li>';

    return '<article class="day">' +
      '<h3>اليوم ' + DAY_NAMES[index] + '</h3>' +
      '<ul>' + (items || empty) + '</ul>' +
      '</article>';
  }).join('');

  const summary = arabicNumber(planState.days) + ' أيام · ' + arabicNumber(places.length) + ' أماكن';

  return '<p class="plan-summary">' + summary + '</p>' + daysMarkup;
}

// بنعرض الخطة في اللوحة اللي على الشاشة
function renderPlanSheet() {
  const result = document.getElementById('planResult');
  const places = planState.selected.map(findLandmark);

  if (places.length === 0) {
    result.innerHTML = '<p class="plan-empty">اختار مكان واحد على الأقل عشان نعمل الخطة.</p>';
    return;
  }

  result.innerHTML = buildPlanMarkup() +
    '<button class="btn-primary" id="printPlan" type="button">اطبع الخطة</button>';

  document.getElementById('printPlan').addEventListener('click', printPlan);
}

// بنجهّز ورقة الطباعة ونفتح نافذة الطباعة
function printPlan() {
  const places = planState.selected.map(findLandmark);
  const today = new Date().toLocaleDateString('ar-EG', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  const sheet = document.getElementById('printSheet');
  sheet.innerHTML =
    '<header class="print-head">' +
      '<h1>خطة رحلتي في مصر</h1>' +
      '<p>' + today + ' · ' + arabicNumber(places.length) + ' أماكن · ' + arabicNumber(planState.days) + ' أيام</p>' +
    '</header>' +
    buildPlanMarkup() +
    '<footer class="print-foot">اتعملت على موقع «مصر ٣٦٠» — تجربة سياحية ثلاثية الأبعاد</footer>';

  window.print();
}

// بنبني قايمة الاختيارات (checkbox لكل مكان)
function renderPicks() {
  const picks = document.getElementById('picks');
  picks.innerHTML = '';

  LANDMARKS.forEach(function (landmark) {
    const label = document.createElement('label');
    label.className = 'pick';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = landmark.id;
    input.checked = planState.selected.indexOf(landmark.id) !== -1;

    input.addEventListener('change', function () {
      const position = planState.selected.indexOf(landmark.id);
      if (input.checked && position === -1) {
        planState.selected.push(landmark.id);
      }
      if (!input.checked && position !== -1) {
        planState.selected.splice(position, 1);
      }
      savePlan();
      renderPlanSheet();
    });

    const text = document.createElement('span');
    text.innerHTML = '<strong>' + landmark.name + '</strong><small>' + landmark.region + '</small>';

    label.appendChild(input);
    label.appendChild(text);
    picks.appendChild(label);
  });
}

function renderDays() {
  document.getElementById('daysOut').textContent = arabicNumber(planState.days);
}

function changeDays(step) {
  planState.days = Math.max(1, Math.min(7, planState.days + step));
  renderDays();
  savePlan();
  renderPlanSheet();
}

// فتح وقفل اللوحة
function openPlanSheet(open) {
  const sheet = document.getElementById('planSheet');
  const backdrop = document.getElementById('backdrop');
  sheet.classList.toggle('is-open', open);
  backdrop.hidden = !open;
  sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
}

function setupPlan() {
  loadSavedPlan();
  renderPicks();
  renderDays();
  renderPlanSheet();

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

  document.getElementById('buildPlan').addEventListener('click', renderPlanSheet);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      openPlanSheet(false);
    }
  });
}
