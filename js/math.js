/* ==========================================================================
   math.js — كل حسابات المصفوفات اللي المشروع محتاجها.

   المصفوفة في WebGL بتتخزن عمود ورا عمود (column-major):
   أول 4 أرقام في المصفوفة هما العمود الأول، مش الصف الأول.
   عشان كده بنكتب m[12] و m[13] و m[14] لما نيجي نعمل نقل،
   لأن دول آخر عمود = مكان الجسم.
   ========================================================================== */

// مصفوفة الوحدة (Identity): الضرب فيها مبيغيّرش أي حاجة
function mat4Identity() {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  ]);
}

// ضرب مصفوفتين 4×4: الناتج = a * b
// يعني الحركة اللي في b بتتنفذ الأول، وبعدين اللي في a
function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += a[k * 4 + row] * b[col * 4 + k];
      }
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

// نقل (Translation): بيحرّك الجسم بمقدار x و y و z
function mat4Translate(x, y, z) {
  const m = mat4Identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

// تكبير (Scaling): بيضرب كل إحداثي في رقم
function mat4Scale(x, y, z) {
  const m = mat4Identity();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
}

// دوران حول محور Y (اللف يمين وشمال)
// cos و sin هما أساس الدوران: أي نقطة بتتحرك على دايرة حوالين المحور
function mat4RotateY(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = mat4Identity();
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}

// دوران حول محور X (الميل قدام وورا)
function mat4RotateX(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = mat4Identity();
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

// دوران حول محور Z (الميل يمين وشمال)
function mat4RotateZ(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = mat4Identity();
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
}

/* مصفوفة المنظور (Perspective):
   f = 1 / tan(fov / 2) — كل ما زاوية الرؤية تكبر، الأجسام تبان أصغر
   aspect = عرض الشاشة ÷ طولها، عشان الدواير تفضل دواير مش بيضاوية
   المصفوفة دي هي اللي بتخلي البعيد يبان صغير (زي عيننا) */
function mat4Perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

// طول المتجه (Vector length)
function vecLength(v) {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
}

// توحيد الطول لـ 1 (Normalize): بنستخدمه في اتجاهات الكاميرا والضوء
function vecNormalize(v) {
  const len = vecLength(v) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

// طرح متجهين: من b لـ a
function vecSubtract(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

// الضرب النقطي (Dot): بيقيس قد إيه الاتجاهين متوازيين
function vecDot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// الضرب الاتجاهي (Cross): بيرجّع متجه عمودي على الاتنين
function vecCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

/* مصفوفة الكاميرا (View matrix):
   بتحوّل العالم كله بحيث الكاميرا تبقى في نقطة الصفر وبتبص ناحية -Z.
   x و y و z = المحاور الجديدة للكاميرا:
   z بيبص لورا (من الهدف للكاميرا)، x لليمين، y لفوق */
function mat4LookAt(eye, target, up) {
  const z = vecNormalize(vecSubtract(eye, target));
  const x = vecNormalize(vecCross(up, z));
  const y = vecCross(z, x);
  const m = mat4Identity();
  m[0] = x[0]; m[1] = y[0]; m[2] = z[0];
  m[4] = x[1]; m[5] = y[1]; m[6] = z[1];
  m[8] = x[2]; m[9] = y[2]; m[10] = z[2];
  m[12] = -vecDot(x, eye);
  m[13] = -vecDot(y, eye);
  m[14] = -vecDot(z, eye);
  return m;
}

/* مصفوفة العمود (Normal matrix):
   لو الجسم متكبّر بشكل غير متساوي (صندوق عريض ورفيع مثلًا)،
   اتجاه السطح لازم يتصلّح، وإلا الإضاءة تطلع غلط.
   القاعدة: مقلوب المصفوفة منقول (inverse transpose) للجزء 3×3 */
function mat3NormalFromMat4(m) {
  const a00 = m[0], a01 = m[1], a02 = m[2];
  const a10 = m[4], a11 = m[5], a12 = m[6];
  const a20 = m[8], a21 = m[9], a22 = m[10];

  // المحدد (determinant) — لو صفر يبقى مفيش مقلوب
  const b01 = a22 * a11 - a12 * a21;
  const b11 = -a22 * a10 + a12 * a20;
  const b21 = a21 * a10 - a11 * a20;
  const det = a00 * b01 + a01 * b11 + a02 * b21;
  const inv = det === 0 ? 1 : 1 / det;

  const out = new Float32Array(9);
  out[0] = b01 * inv;
  out[1] = (-a22 * a01 + a02 * a21) * inv;
  out[2] = (a12 * a01 - a02 * a11) * inv;
  out[3] = b11 * inv;
  out[4] = (a22 * a00 - a02 * a20) * inv;
  out[5] = (-a12 * a00 + a02 * a10) * inv;
  out[6] = b21 * inv;
  out[7] = (-a21 * a00 + a01 * a20) * inv;
  out[8] = (a11 * a00 - a01 * a10) * inv;
  return out;
}
