/* ==========================================================================
   light.js — إضاءة المشهد حسب وقت اليوم الحقيقي عند الزائر.

   الفكرة: الشمس بتلف في قوس من الشرق (الصبح) للغرب (المغرب)، وارتفاعها
   فوق الأفق هو اللي بيحدد: لون السما، قوة الضوء، وطول الظل.
   بنستخدم دالة sin عشان الارتفاع: صفر عند الشروق، وأعلى حاجة في نص النهار.
   ========================================================================== */

const SUNRISE = 5.6;          // ساعة الشروق (تقريبي لمصر)
const SUNSET = 18.4;          // ساعة الغروب

// ألوان الليل والغروب اللي بنخلطها مع ألوان كل مشهد
const NIGHT_TOP = [0.03, 0.04, 0.10];
const NIGHT_BOTTOM = [0.08, 0.10, 0.20];
const DUSK_TOP = [0.30, 0.28, 0.52];
const DUSK_BOTTOM = [0.99, 0.55, 0.34];
const MOON_COLOR = [0.42, 0.48, 0.70];

// خلط لونين بنسبة t (0 = الأول، 1 = التاني)
function mix3(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}

/* ارتفاع الشمس فوق الأفق بالراديان.
   progress = نسبة اليوم اللي عدّت من الشروق للغروب (0 لـ 1). */
function sunElevation(hour) {
  const progress = (hour - SUNRISE) / (SUNSET - SUNRISE);
  if (progress <= 0 || progress >= 1) {
    return -0.35;             // الشمس تحت الأفق (ليل)
  }
  return Math.sin(progress * Math.PI) * 1.05;
}

/* اتجاه الشمس في السما: من الأرض ناحية الشمس.
   الصبح في الشرق، وبعد الضهر في الغرب، والقوس مايل ناحية الجنوب شوية. */
function sunDirection(hour) {
  const progress = Math.max(0, Math.min(1, (hour - SUNRISE) / (SUNSET - SUNRISE)));
  const elevation = Math.max(0.05, sunElevation(hour));
  const azimuth = Math.PI * (1 - progress);
  const flat = Math.cos(elevation);
  return vecNormalize([
    Math.sin(azimuth) * flat,
    Math.sin(elevation),
    Math.cos(azimuth) * flat * 0.55
  ]);
}

/* الإضاءة الكاملة لمشهد معين في ساعة معينة:
   اتجاه الضوء (اللي بيدخل للشيدر)، لونه، الإضاءة المحيطة، ألوان السما، والضباب. */
function lightingFor(landmark, hour) {
  const elevation = sunElevation(hour);
  const sun = sunDirection(hour);

  // نسبة النهار: 1 في عز الضهر، 0 بالليل
  const day = Math.max(0, Math.min(1, (elevation + 0.08) / 0.35));
  // نسبة الغروب: بتبقى قوية لما الشمس تبقى قريبة من الأفق
  const dusk = Math.max(0, 1 - Math.abs(elevation - 0.05) / 0.26);

  let top = mix3(NIGHT_TOP, landmark.sky.top, day);
  let bottom = mix3(NIGHT_BOTTOM, landmark.sky.bottom, day);
  top = mix3(top, DUSK_TOP, dusk * 0.65);
  bottom = mix3(bottom, DUSK_BOTTOM, dusk * 0.8);

  return {
    // الشيدر بيستقبل اتجاه الضوء نازل على الأرض، عشان كده بنعكس إشارة الشمس
    dir: [-sun[0], -Math.max(0.35, sun[1]), -sun[2]],
    color: mix3(MOON_COLOR, landmark.light.color, day),
    ambient: 0.13 + landmark.light.ambient * day,
    skyTop: top,
    skyBottom: bottom,
    fog: bottom,
    night: 1 - day,
    sun: sun
  };
}

// الساعة الحالية عند الزائر (ساعة + دقيقة/٦٠)
function localHour() {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}
