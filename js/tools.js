/* أدوات المسافر — عشر أدوات على الجهاز، مفيش أي بيانات بتتبعت. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var N = function (id) { return Number(($(id) || {}).value) || 0; };
  var money = function (n) { return Math.round(n).toLocaleString('en-US') + ' ج.م'; };

  function budget() {
    var total = N('b-flight') + N('b-stay') + N('b-food') + N('b-move') + N('b-fun');
    var days = Math.max(1, N('b-days'));
    $('b-out').innerHTML = '<div class="big">' + money(total) + '</div>' +
      '<div>لكل يوم: <b>' + money(total / days) + '</b></div>' +
      '<div>لكل شخص (لو ٢): <b>' + money(total / 2) + '</b></div>';
  }
  ['b-flight', 'b-stay', 'b-food', 'b-move', 'b-fun', 'b-days'].forEach(function (id) { $(id).oninput = budget; });

  function fx() {
    var amount = N('fx-amount');
    var rate = N('fx-rate') || 1;
    $('fx-out').innerHTML = '<div>بالجنيه: <b>' + money(amount * rate) + '</b></div>' +
      '<div>بالدولار: <b>$' + (amount / rate).toFixed(2) + '</b></div>' +
      '<p class="h">السعر تقديري — حدّثه بسعر يوم السفر.</p>';
  }
  ['fx-amount', 'fx-rate'].forEach(function (id) { $(id).oninput = fx; });

  function stay() {
    var nights = Math.max(1, N('st-nights'));
    var base = N('st-night') * nights;
    var tax = base * (N('st-tax') / 100);
    $('st-out').innerHTML = '<div>قبل الضريبة: <b>' + money(base) + '</b></div>' +
      '<div>الضريبة: <b>' + money(tax) + '</b></div>' +
      '<div>الإجمالي: <b>' + money(base + tax) + '</b></div>';
  }
  ['st-night', 'st-nights', 'st-tax'].forEach(function (id) { $(id).oninput = stay; });

  var PLANS = {
    cairo: [['الأهرامات والمتحف المصري', 'المتحف القومي للحضارة'], ['القلعة والمعلقة وخان الخليلي', 'نيل بالليل'], ['سقارة وممفيس', 'الزمالك والمعادي']],
    luxor: [['الكرنك والأقصر', 'معبد الأقصر بالليل'], ['الدير البحري ووادي الملوك', 'التمثالين'], ['معابد إدفو وكوم أمبو', 'رحلة نيل']],
    aswan: [['السد العالي ومعبد فيلة', 'سوق أسوان'], ['أبو سمبل', 'جزيرة النباتات'], ['النوبة وقرى نوبية', 'فلوكة عند الغروب']],
    alex: [['قلعة قايتباي والمكتبة', 'الكورنيش'], ['المتحف اليوناني والروماني', 'الأنفوشي'], ['مقابر كوم الشقافة', 'المنتزه']],
    sharm: [['رأس محمد سنوركل', 'الممشى'], ['نبق ووادي مجاويش', 'سفاري صحراء'], ['جزيرة تيران', 'عشاء بحري']]
  };
  function plan() {
    var city = $('pl-city').value;
    var days = PLANS[city] || PLANS.cairo;
    $('pl-out').innerHTML = days.map(function (day, index) {
      return '<div style="margin-bottom:6px"><b>اليوم ' + (index + 1) + ':</b> ' + day.join(' — ') + '</div>';
    }).join('');
  }
  $('pl-city').onchange = plan;

  var PHRASES = [
    ['فين الحمام؟', 'Where is the toilet?'], ['كام ده؟', 'How much is this?'],
    ['عايز فاتورة لو سمحت', 'A bill, please'], ['ممكن تساعدني؟', 'Can you help me?'],
    ['أنا مش فاهم', 'I do not understand'], ['فين محطة المترو؟', 'Where is the metro station?'],
    ['عايز أروح المطار', 'I want to go to the airport'], ['الطوارئ فين؟', 'Where is the emergency room?']
  ];
  $('ph-out').innerHTML = PHRASES.map(function (row) {
    return '<div style="display:flex;justify-content:space-between;border-bottom:1px dashed #e6ecef;padding:5px 0"><span>' + row[0] + '</span><span style="color:#66788a">' + row[1] + '</span></div>';
  }).join('');

  function units() {
    var miles = N('u-mile');
    var f = N('u-f');
    $('u-out').innerHTML = '<div>' + miles + ' ميل = <b>' + (miles * 1.609).toFixed(1) + ' كم</b></div>' +
      '<div>' + f + '°F = <b>' + (((f - 32) * 5) / 9).toFixed(1) + '°C</b></div>';
  }
  ['u-mile', 'u-f'].forEach(function (id) { $(id).oninput = units; });

  function tip() {
    var bill = N('tip-bill');
    var pct = N('tip-pct');
    var people = Math.max(1, N('tip-people'));
    var tipValue = bill * (pct / 100);
    $('tip-out').innerHTML = '<div>الخدمة: <b>' + money(tipValue) + '</b></div>' +
      '<div>الإجمالي: <b>' + money(bill + tipValue) + '</b></div>' +
      '<div>نصيب الفرد: <b>' + money((bill + tipValue) / people) + '</b></div>';
  }
  ['tip-bill', 'tip-pct', 'tip-people'].forEach(function (id) { $(id).oninput = tip; });

  var PACK = ['جواز السفر والتأشيرة', 'تذاكر الطيران والفندق', 'تأمين سفر', 'أدوية شخصية', 'شاحن ومحول كهرباء', 'نقد بسيط + بطاقة', 'ملابس حسب الموسم', 'واقي شمس وقبعة'];
  $('pack-out').innerHTML = PACK.map(function (item) { return '<div>☐ ' + item + '</div>'; }).join('');
  $('pack-print').onclick = function () {
    var html = '<h2 style="font-family:Tahoma">قائمة حزم السفر</h2><ul style="font-size:16px;line-height:2">' +
      PACK.map(function (item) { return '<li>☐ ' + item + '</li>'; }).join('') + '</ul>';
    var win = window.open('', '_blank');
    if (!win) return;
    win.document.write('<html dir="rtl"><body>' + html + '<script>setTimeout(function(){window.print();},250);<\/script></body></html>');
    win.document.close();
  };

  function daily() {
    var budgetTotal = N('d-budget');
    var days = Math.max(1, N('d-days'));
    var spent = N('d-spent');
    var perDay = budgetTotal / days;
    var left = budgetTotal - spent;
    $('d-out').innerHTML = '<div>الميزانية اليومية: <b>' + money(perDay) + '</b></div>' +
      '<div>الباقي: <b>' + money(left) + '</b></div>' +
      '<div>تكفي: <b>' + Math.max(0, Math.floor(left / perDay)) + ' يوم</b></div>';
  }
  ['d-budget', 'd-days', 'd-spent'].forEach(function (id) { $(id).oninput = daily; });

  var SEASONS = [['القاهرة', 'أكتوبر – أبريل'], ['الأقصر وأسوان', 'نوفمبر – فبراير'], ['الإسكندرية', 'مايو – سبتمبر'], ['شرم والغردقة', 'مارس – نوفمبر'], ['الصحراء الغربية', 'نوفمبر – مارس']];
  $('season-out').innerHTML = SEASONS.map(function (row) {
    return '<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #e6ecef"><span>' + row[0] + '</span><b>' + row[1] + '</b></div>';
  }).join('');

  budget(); fx(); stay(); plan(); units(); tip(); daily();
})();
