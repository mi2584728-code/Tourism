/* places.js — مولّد آليًا من scripts/build-places.mjs. متعدلش الملف ده بإيدك. */
/* بيقرا بيانات المعالم من data/places.json بعد أول رسم للصفحة، وبعدين
   بيشغّل واجهة القايمة. البيانات مش جوه الملف عشان الصفحة تفضل خفيفة. */
(function () {
  fetch("data/places.json")
    .then(function (response) { return response.json(); })
    .then(function (data) {
      window.PLACES = data;
      const script = document.createElement("script");
      script.src = "js/min/places-ui.js";
      document.body.appendChild(script);
    })
    .catch(function () {
      const count = document.getElementById("placesCount");
      if (count) { count.textContent = "مش قادر أجيب بيانات المعالم دلوقتي — جرّب تحديث الصفحة."; }
    });
})();
