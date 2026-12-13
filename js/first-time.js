/* ==========================================================================
   first-time.js — قايمة التحضير في صفحة «أول مرة تزور مصر».
   بتخزن الاختيارات في localStorage بمفتاح واحد، وبتقرأها لما الصفحة تفتح.
   ========================================================================== */

(function () {
  var STORE = 'misr360.packing';
  var boxes = document.querySelectorAll('#checklist input[type="checkbox"]');
  var counter = document.getElementById('checkCount');
  if (!boxes.length) return;

  // ١) نقرأ اللي محفوظ قبل كده (لو المتصفح بيمنع التخزين، بنكمل عادي).
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}'); }
    catch (e) { return {}; }
  }

  // ٢) نحفظ الاختيارات الحالية.
  function save(state) {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {}
  }

  // ٣) نحدّث العدّاد: كام بند اتعلّم من إجمالي كام.
  function updateCount(state) {
    var total = boxes.length;
    var done = Object.keys(state).length;
    counter.textContent = 'خلصت ' + done + ' من ' + total + ' بند.';
  }

  var state = load();

  // ٤) نرجّع حالة كل بند من التخزين.
  boxes.forEach(function (box) {
    if (state[box.dataset.key]) box.checked = true;
  });
  updateCount(state);

  // ٥) أي تأشير بيتحفظ فورًا.
  boxes.forEach(function (box) {
    box.addEventListener('change', function () {
      if (box.checked) state[box.dataset.key] = true;
      else delete state[box.dataset.key];
      save(state);
      updateCount(state);
    });
  });
  // ٤) طباعة القايمة (٧٧٨): بنطبع الصفحة، وأنماط الطباعة بتشيل الزراير والتنقل.
  var printButton = document.getElementById('printPack');
  if (printButton) {
    printButton.addEventListener('click', function () { window.print(); });
  }
})();
