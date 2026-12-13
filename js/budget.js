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

    out.innerHTML =
      '<tr><th>إقامة ' + nights + ' ليالي</th><td>' + money(hotel) + '</td></tr>' +
      '<tr><th>أكل وشرب ' + days + ' أيام</th><td>' + money(food) + '</td></tr>' +
      '<tr><th>تنقل داخلي</th><td>' + money(transport) + '</td></tr>' +
      '<tr><th>تذاكر دخول تقديرية</th><td>' + money(tickets) + '</td></tr>' +
      '<tr class="total"><th>للفرد (' + rate.label + ')</th><td>' + money(perPerson) + '</td></tr>' +
      '<tr class="total"><th>الإجمالي لـ' + people + ' أفراد</th><td>' + money(total) + '</td></tr>';
  }

  [daysInput, peopleInput, levelInput].forEach(function (el) {
    el.addEventListener('input', calc);
    el.addEventListener('change', calc);
  });

  calc();
})();
