/* ==========================================================================
   camera.js — الكاميرا بوضعين:
   - وضع الدوران (orbit): بتلف حوالين مكان ثابت من بعيد.
   - وضع المشي (walk): بتتحرك جوه المشهد على ارتفاع عين إنسان.

   كل وضع ليه زواياه الخاصة، عشان لما تبدّل بينهم ترجع لنفس المكان.
   yaw = اللف يمين وشمال، pitch = الطلوع والنزول.
   ========================================================================== */

function createCamera() {
  return {
    mode: 'orbit',
    fov: Math.PI / 3,               // زاوية الرؤية: 60 درجة
    eye: [0, 10, 40],               // مكان الكاميرا الحالي
    target: [0, 0, 0],              // النقطة اللي بتبص عليها
    orbit: {
      target: [0, 4, 0],
      yaw: 0.6,
      pitch: 0.35,
      distance: 45
    },
    walk: {
      pos: [0, 40],                 // x و z على الأرض
      yaw: 0,
      pitch: 0
    }
  };
}

// اتجاه النظر من yaw و pitch
// cos(pitch) بيمنع الاتجاه إنه يبقى رأسي تمامًا، عشان المشهد ميلفّش
function lookDirection(yaw, pitch) {
  const flat = Math.cos(pitch);
  return [Math.sin(yaw) * flat, Math.sin(pitch), Math.cos(yaw) * flat];
}

// بنحسب مكان الكاميرا والنقطة اللي بتبص عليها حسب الوضع الحالي
function updateCamera(cam) {
  if (cam.mode === 'orbit') {
    const o = cam.orbit;
    const flat = Math.cos(o.pitch);
    // الكاميرا بتقعد على مسافة distance من الهدف، في اتجاه yaw و pitch
    cam.eye = [
      o.target[0] + Math.sin(o.yaw) * flat * o.distance,
      o.target[1] + Math.sin(o.pitch) * o.distance,
      o.target[2] + Math.cos(o.yaw) * flat * o.distance
    ];
    cam.target = o.target;
  } else {
    const w = cam.walk;
    const dir = lookDirection(w.yaw, w.pitch);
    // ارتفاع العين 1.7 متر
    /* 1.7 متر ارتفاع عين إنسان + اهتزاز المشي (٢٥٨) */
    cam.eye = [w.pos[0], 1.7 + (w.bob || 0), w.pos[1]];
    cam.target = [
      cam.eye[0] + dir[0],
      cam.eye[1] + dir[1],
      cam.eye[2] + dir[2]
    ];
  }
}

// ضبط الكاميرا على مشهد جديد (المكان الافتراضي لكل معلم)
function resetCamera(cam, preset) {
  cam.orbit.target = preset.target.slice();
  cam.orbit.yaw = preset.yaw;
  cam.orbit.pitch = preset.pitch;
  cam.orbit.distance = preset.distance;
  cam.walk.pos = preset.walk.slice();
  cam.walk.yaw = preset.walkYaw || 0;
  cam.walk.pitch = -0.05;
  updateCamera(cam);
}

// تبديل الوضع، مع الحفاظ على مكان النظر
function setCameraMode(cam, mode) {
  if (mode === 'walk' && cam.mode === 'orbit') {
    // بننزل من مكان الكاميرا للأرض، ونبص على نفس الهدف
    cam.walk.pos = [cam.eye[0], cam.eye[2]];
    cam.walk.yaw = Math.atan2(
      cam.orbit.target[0] - cam.eye[0],
      cam.orbit.target[2] - cam.eye[2]
    );
    cam.walk.pitch = -0.05;
  }
  cam.mode = mode;
  updateCamera(cam);
}

// لف الكاميرا بالسحب (mouse أو لمس)
function rotateCamera(cam, dx, dy) {
  const speed = 0.005;
  if (cam.mode === 'orbit') {
    cam.orbit.yaw -= dx * speed;
    cam.orbit.pitch += dy * speed;
    // بنحدد الطلوع بين -0.05 و 1.4 عشان منعديش تحت الأرض أو فوق
    cam.orbit.pitch = Math.max(-0.05, Math.min(1.4, cam.orbit.pitch));
  } else {
    cam.walk.yaw -= dx * speed;
    cam.walk.pitch -= dy * speed;
    cam.walk.pitch = Math.max(-1.2, Math.min(1.2, cam.walk.pitch));
  }
  updateCamera(cam);
}

// تقريب وتبعيد في وضع الدوران
function zoomCamera(cam, delta) {
  if (cam.mode !== 'orbit') {
    return;
  }
  cam.orbit.distance *= 1 + delta * 0.0012;
  cam.orbit.distance = Math.max(8, Math.min(140, cam.orbit.distance));
  updateCamera(cam);
}

/* المشي: forward = قدام وورا، strafe = يمين وشمال.
   الحركة بتتحسب على الأرض بس (محور y ثابت)،
   عشان اللاعب يمشي مش يطير. */
function walkCamera(cam, forward, strafe, seconds) {
  if (cam.mode !== 'walk') {
    return;
  }
  const speed = 12;
  const w = cam.walk;
  const dir = lookDirection(w.yaw, 0);
  const right = [Math.cos(w.yaw), 0, -Math.sin(w.yaw)];

  w.pos[0] += (dir[0] * forward + right[0] * strafe) * speed * seconds;
  w.pos[1] += (dir[2] * forward + right[2] * strafe) * speed * seconds;

  // بنمنع الخروج بره المشهد
  w.pos[0] = Math.max(-120, Math.min(120, w.pos[0]));
  w.pos[1] = Math.max(-120, Math.min(120, w.pos[1]));

  updateCamera(cam);
}

// مصفوفة الكاميرا: بتحول العالم لوجهة نظر الكاميرا
function cameraView(cam) {
  return mat4LookAt(cam.eye, cam.target, [0, 1, 0]);
}
