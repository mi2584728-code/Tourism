/* ==========================================================================
   shapes.js — الأشكال الهندسية، كل شكل مبني من مثلثات.

   كل رأس بيتخزن في 6 أرقام: مكانه (x, y, z) + اتجاه سطحه (nx, ny, nz).
   اتجاه السطح (normal) هو اللي بيقول للضوء الشكل ده بيبص فين،
   وعليه بتتحسب الإضاءة في الشيدر.

   كل شكل هنا معمول بحجم 1، والحجم الحقيقي بيتحدد من مصفوفة التكبير
   (scaling) وقت الرسم. كده بنرفع الشكل على الكارت مرة واحدة ونستخدمه كتير.

   اتفاق ثابت:
   - الصندوق والكرة: مركزهم في نقطة الصفر.
   - الهرم والأسطوانة والمخروط: قاعدتهم على y = 0 وطالعين لفوق.
   ========================================================================== */

// اتجاه السطح لمثلث = عمودي على ضلعين من ضلعه (cross product)
function faceNormal(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

// أداة بتجمع المثلثات في مصفوفة أرقام واحدة
function meshBuilder() {
  const data = [];

  const builder = {
    // رأس واحد بمكانه واتجاه سطحه
    vertex: function (p, n) {
      data.push(p[0], p[1], p[2], n[0], n[1], n[2]);
    },

    // مثلث عادي: اتجاه السطح بيتحسب من النقط الثلاثة
    triangle: function (a, b, c) {
      const n = faceNormal(a, b, c);
      builder.vertex(a, n);
      builder.vertex(b, n);
      builder.vertex(c, n);
    },

    // مثلث باتجاهات سطح محددة (للسطوح الناعمة زي الأسطوانة)
    triangleN: function (a, b, c, na, nb, nc) {
      builder.vertex(a, na);
      builder.vertex(b, nb);
      builder.vertex(c, nc);
    },

    // مستطيل = مثلثين
    quad: function (a, b, c, d) {
      builder.triangle(a, b, c);
      builder.triangle(a, c, d);
    },

    // مستطيل باتجاهات سطح محددة
    quadN: function (a, b, c, d, na, nb, nc, nd) {
      builder.triangleN(a, b, c, na, nb, nc);
      builder.triangleN(a, c, d, na, nc, nd);
    },

    finish: function () {
      return { data: new Float32Array(data), count: data.length / 6 };
    }
  };

  return builder;
}

// صندوق: 6 أوجه، كل وش مستطيل من مثلثين
function shapeBox() {
  const b = meshBuilder();
  const x = 0.5, y = 0.5, z = 0.5;

  b.quad([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);        // قدام
  b.quad([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]);    // ورا
  b.quad([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]);        // يمين
  b.quad([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]);    // شمال
  b.quad([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]);        // فوق
  b.quad([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]);    // تحت

  return b.finish();
}

// هرم بقاعدة مربعة: 4 أوجه مثلثة + القاعدة
function shapePyramid() {
  const b = meshBuilder();
  const h = 0.5;
  const apex = [0, 1, 0];
  const corners = [
    [-h, 0, h], [h, 0, h], [h, 0, -h], [-h, 0, -h]
  ];

  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const c = corners[(i + 1) % 4];
    b.triangle(a, c, apex);
  }

  b.quad(corners[0], corners[1], corners[2], corners[3]);        // القاعدة

  return b.finish();
}

/* أسطوانة: الجنب بيتقسم لمستطيلات بعدد الأضلاع (sides)،
   واتجاه السطح في كل رأس بيطلع من المركز للبره — عشان السطح يبان ناعم. */
function shapeCylinder(sides) {
  const b = meshBuilder();
  const radius = 0.5;

  for (let i = 0; i < sides; i++) {
    const a1 = (i / sides) * Math.PI * 2;
    const a2 = ((i + 1) / sides) * Math.PI * 2;

    const n1 = [Math.cos(a1), 0, Math.sin(a1)];
    const n2 = [Math.cos(a2), 0, Math.sin(a2)];

    const p1 = [n1[0] * radius, 0, n1[2] * radius];
    const p2 = [n2[0] * radius, 0, n2[2] * radius];
    const p3 = [p2[0], 1, p2[2]];
    const p4 = [p1[0], 1, p1[2]];

    b.quadN(p1, p2, p3, p4, n1, n2, n2, n1);
  }

  // غطاء فوق وتحت (دايرة من مثلثات)
  for (let i = 0; i < sides; i++) {
    const a1 = (i / sides) * Math.PI * 2;
    const a2 = ((i + 1) / sides) * Math.PI * 2;
    b.triangleN(
      [0, 1, 0],
      [Math.cos(a1) * radius, 1, Math.sin(a1) * radius],
      [Math.cos(a2) * radius, 1, Math.sin(a2) * radius],
      [0, 1, 0], [0, 1, 0], [0, 1, 0]
    );
    b.triangleN(
      [0, 0, 0],
      [Math.cos(a2) * radius, 0, Math.sin(a2) * radius],
      [Math.cos(a1) * radius, 0, Math.sin(a1) * radius],
      [0, -1, 0], [0, -1, 0], [0, -1, 0]
    );
  }

  return b.finish();
}

// مخروط: قاعدة على y = 0 والقمة فوق
function shapeCone(sides) {
  const b = meshBuilder();
  const radius = 0.5;

  for (let i = 0; i < sides; i++) {
    const a1 = (i / sides) * Math.PI * 2;
    const a2 = ((i + 1) / sides) * Math.PI * 2;
    const p1 = [Math.cos(a1) * radius, 0, Math.sin(a1) * radius];
    const p2 = [Math.cos(a2) * radius, 0, Math.sin(a2) * radius];
    b.triangle(p1, p2, [0, 1, 0]);
    b.triangle([0, 0, 0], p2, p1);                                 // القاعدة
  }

  return b.finish();
}

// كرة: خطوط الطول (segments) ودواير العرض (rings)
// اتجاه السطح هنا = مكان الرأس نفسه بعد التوحيد، لأن الكرة مركزها في النص
function shapeSphere(segments, rings) {
  const b = meshBuilder();
  const radius = 0.5;

  for (let r = 0; r < rings; r++) {
    const v1 = (r / rings) * Math.PI;
    const v2 = ((r + 1) / rings) * Math.PI;

    for (let s = 0; s < segments; s++) {
      const u1 = (s / segments) * Math.PI * 2;
      const u2 = ((s + 1) / segments) * Math.PI * 2;

      const p1 = [
        Math.sin(v1) * Math.cos(u1) * radius,
        Math.cos(v1) * radius,
        Math.sin(v1) * Math.sin(u1) * radius
      ];
      const p2 = [
        Math.sin(v1) * Math.cos(u2) * radius,
        Math.cos(v1) * radius,
        Math.sin(v1) * Math.sin(u2) * radius
      ];
      const p3 = [
        Math.sin(v2) * Math.cos(u2) * radius,
        Math.cos(v2) * radius,
        Math.sin(v2) * Math.sin(u2) * radius
      ];
      const p4 = [
        Math.sin(v2) * Math.cos(u1) * radius,
        Math.cos(v2) * radius,
        Math.sin(v2) * Math.sin(u1) * radius
      ];

      b.quadN(
        p1, p2, p3, p4,
        vecNormalize(p1), vecNormalize(p2), vecNormalize(p3), vecNormalize(p4)
      );
    }
  }

  return b.finish();
}

// أرض مستوية على y = 0، متقسمة لمربعات (segments) عشان تنفع للمياه المتحركة
function shapePlane(segments) {
  const b = meshBuilder();
  const step = 1 / segments;
  const half = 0.5;

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < segments; j++) {
      const x1 = -half + i * step;
      const x2 = x1 + step;
      const z1 = -half + j * step;
      const z2 = z1 + step;
      b.quad([x1, 0, z1], [x1, 0, z2], [x2, 0, z2], [x2, 0, z1]);
    }
  }

  return b.finish();
}

/* هرم ناقص (Frustum): قاعدته عريضة وقمته ضيقة — ده شكل المسلة (obelisk)
   وأبراج المعبد. topRatio بيقول القمة عرضها قد إيه من القاعدة. */
function shapeFrustum(topRatio) {
  const b = meshBuilder();
  const b2 = 0.5;
  const t2 = 0.5 * topRatio;

  const low = [
    [-b2, 0, b2], [b2, 0, b2], [b2, 0, -b2], [-b2, 0, -b2]
  ];
  const high = [
    [-t2, 1, t2], [t2, 1, t2], [t2, 1, -t2], [-t2, 1, -t2]
  ];

  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.quad(low[i], low[j], high[j], high[i]);
  }

  b.quad(high[0], high[1], high[2], high[3]);                     // القمة
  b.quad(low[3], low[2], low[1], low[0]);                         // القاعدة

  return b.finish();
}
