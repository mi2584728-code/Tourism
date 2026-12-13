/* ==========================================================================
   budget.js — حاسبة ميزانية الرحلة في صفحة الرحلات.
   كل الأرقام تقديرية للفرد في اليوم، والنتيجة بتتحسب في المتصفح بس.
   الحساب: (سعر الليلة × عدد الليالي) + (مصروف اليوم × عدد الأيام) لكل فرد،
   وبعدها نضرب في عدد الأفراد.
   ========================================================================== */

(function () {
  // الأسعار التقديرية للفرد في اليوم (جنيه مصري) — آخر مراجعة ديسمبر ٢٠٢٦.
  var RATES = {
    budget:  { hotel: 700,  food: 300, transport: 100, tickets: 250, label: 'اقتصادي' },
    mid:     { hotel: 1400, food: 600, transport: 200, tickets: 350, label: 'متوسط' },
    comfort: { hotel: 2900, food: 1200, transport: 400, tickets: 500, label: 'فاخر' }
  };

  var daysInput = document.getElementById('budgetDays');
  var peopleInput = document.getElementById('budgetPeople');
  var levelInput = document.getElementById('budgetLevel');
  var out = document.getElementById('budgetOut');
  if (!daysInput || !out) return;

  // تنسيق الأرقام بالفواصل العربية.
  function money(n) {
    return Math.round(n).toLocaleString('ar-EG') + ' ج';
  }

  /* أرقام هندية للعدّ العادي (٧٧٤): الأرقام اللاتينية في نص عربي بتبان غريبة. */
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }

  /* صيغة العدد العربي: ١ مفرد، ٢ مثنى، ٣–١٠ جمع، ١١+ تمييز منصوب. */
  function countAr(n, one, two, few, many) {
    if (n === 1) { return one; }
    if (n === 2) { return two; }
    if (n >= 3 && n <= 10) { return ar(n) + ' ' + few; }
    return ar(n) + ' ' + many;
  }

  /* آخر اختيار للزائر (٧٧٤): بنحفظه في المتصفح ونرجّعه لما يفتح الصفحة تاني. */
  var STORE = 'misr360.budget';

  function saveChoice() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        days: daysInput.value, people: peopleInput.value, level: levelInput.value
      }));
    } catch (error) { /* التخزين ممكن يكون مقفول */ }
  }

  function loadChoice() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE) || '{}');
      if (saved.days) { daysInput.value = saved.days; }
      if (saved.people) { peopleInput.value = saved.people; }
      if (saved.level) { levelInput.value = saved.level; }
    } catch (error) { /* تجاهل ونكمل بالأرقام الافتراضية */ }
  }

  function calc() {
    var days = Math.max(1, Math.min(30, parseInt(daysInput.value, 10) || 3));
    var people = Math.max(1, Math.min(20, parseInt(peopleInput.value, 10) || 1));
    var rate = RATES[levelInput.value] || RATES.mid;

    var nights = Math.max(1, days - 1);
    var hotel = rate.hotel * nights;
    var food = rate.food * days;
    var transport = rate.transport * days;
    var tickets = rate.tickets * days;

    var perPerson = hotel + food + transport + tickets;
    var total = perPerson * people;

    renderCompare(days, people);

    out.innerHTML =
      '<tr><th>إقامة ' + countAr(nights, 'ليلة واحدة', 'ليلتين', 'ليالي', 'ليلة') + '</th><td>' + money(hotel) + '</td></tr>' +
      '<tr><th>أكل وشرب ' + countAr(days, 'يوم واحد', 'يومين', 'أيام', 'يومًا') + '</th><td>' + money(food) + '</td></tr>' +
      '<tr><th>تنقل داخلي</th><td>' + money(transport) + '</td></tr>' +
      '<tr><th>تذاكر دخول تقديرية</th><td>' + money(tickets) + '</td></tr>' +
      '<tr class="total"><th>للفرد (' + rate.label + ')</th><td>' + money(perPerson) + '</td></tr>' +
      '<tr class="total"><th>الإجمالي لـ' + countAr(people, 'فرد واحد', 'فردين', 'أفراد', 'فردًا') + '</th><td>' + money(total) + '</td></tr>';
  }

  /* مقارنة المستويات (٧٨٢): نفس الأيام والأفراد، وكل مستوى بسعره — بنحسب
     الإجمالي لكل مستوى بنفس معادلة الحاسبة وبنسطر الفرق عن المستوى المختار. */
  var compareOut = document.getElementById('budgetCompare');

  function renderCompare(days, people) {
    if (!compareOut) { return; }
    var nights = Math.max(1, days - 1);
    var chosen = levelInput.value;
    compareOut.innerHTML = Object.keys(RATES).map(function (key) {
      var rate = RATES[key];
      var total = (rate.hotel * nights + (rate.food + rate.transport + rate.tickets) * days) * people;
      var mark = key === chosen ? ' (المختار)' : '';
      return '<tr' + (key === chosen ? ' class="total"' : '') + '><th>' + rate.label + mark +
        '</th><td>' + money(total) + '</td></tr>';
    }).join('');
  }

  [daysInput, peopleInput, levelInput].forEach(function (el) {
    el.addEventListener('input', function () { calc(); saveChoice(); });
    el.addEventListener('change', function () { calc(); saveChoice(); });
  });

  loadChoice();
  calc();
})();
