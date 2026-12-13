/* ==========================================================================
   scenes.js — المشاهد الأربعة (الأهرامات، الأقصر، البحر الأحمر، القاهرة الإسلامية)
   وبيانات كل معلم: الاسم، الوصف بالعربي، الصور، وإعدادات الكاميرا والضوء.

   كل مشهد مبني من "أجسام": شكل + لون + مصفوفة (مكان وحجم ودوران).
   ========================================================================== */

// كل الأشكال اللي المشروع بيستخدمها، بتتبني مرة واحدة بس
const MESHES = {
  box: shapeBox(),
  pyramid: shapePyramid(),
  column: shapeCylinder(12),
  cone: shapeCone(12),
  sphere: shapeSphere(18, 12),
  ground: shapePlane(1),
  water: shapePlane(48),
  tower: shapeFrustum(0.82),
  obelisk: shapeFrustum(0.28)
};

/* سحاب متحرك (٢٥٤) وطيور (٢٥٥): أجسام بتتحرك لوحدها في السما.
   كل جسم بياخد مكانه الأصلي (home) وسرعة، والحلقة بتزحزحه كل إطار. */
function addDrift(world, mesh, color, x, y, z, sx, sy, sz, speed) {
  add(world, mesh, color, x, y, z, sx, sy, sz);
  const object = world.objects[world.objects.length - 1];
  object.noShadow = true;
  object.home = object.model;
  object.drift = { speed: speed, span: 260, offset: 0 };
}

/* سحاب: سبع سحابات على ارتفاعات مختلفة، أشكالها مسطّحة وبيضاء. */
function addClouds(world) {
  /* كل سحابة ٣ صناديق فوق بعض بمقاسات مختلفة، فتبان كتلة ملبّدة
     مش مستطيل مسطّح. الارتفاع عالي والمسافة بعيدة عشان تفضل في السما. */
  const rows = [
    [-150, 118, -300, 46, 3, 30, 1.6],
    [-40, 140, -360, 60, 3.4, 40, 2.1],
    [80, 108, -280, 36, 2.6, 24, 1.4],
    [170, 152, -390, 66, 3.8, 34, 2.4],
    [-200, 126, -180, 50, 3, 30, 1.8],
    [20, 168, -420, 78, 4.2, 44, 2.7],
    [210, 112, -230, 38, 2.4, 26, 1.5]
  ];
  rows.forEach(function (row) {
    addDrift(world, MESHES.box, [1, 1, 1], row[0], row[1], row[2], row[3], row[4], row[5], row[6]);
    addDrift(world, MESHES.box, [1, 1, 1], row[0] + row[3] * 0.35, row[1] + row[4] * 0.6, row[2], row[3] * 0.6, row[4] * 0.9, row[5] * 0.7, row[6]);
    addDrift(world, MESHES.box, [1, 1, 1], row[0] - row[3] * 0.4, row[1] - row[4] * 0.35, row[2] + 4, row[3] * 0.55, row[4] * 0.8, row[5] * 0.65, row[6]);
  });
}

/* طيور: ستة أشكال صغيرة عالية، أسرع من السحاب. */
function addBirds(world) {
  for (let i = 0; i < 6; i += 1) {
    addDrift(world, MESHES.box, [0.16, 0.15, 0.16], -90 + i * 34, 40 + (i % 3) * 7, -70 - i * 12, 2.2, 0.5, 2.2, 6 + i);
  }
}

/* مستويات التفصيل (٧٠): على الأجهزة الضعيفة بنستخدم أشكال بعدد أضلاع أقل
   لنفس الشكل، فالمشهد بيفضل هو هو بس بعدد مثلثات أقل. */
const LOW_MESH = new Map([
  [MESHES.column, shapeCylinder(7)],
  [MESHES.cone, shapeCone(8)],
  [MESHES.sphere, shapeSphere(10, 7)]
]);

function lowDetail() {
  return typeof state !== 'undefined' && state.quality && state.quality.detail === 'low';
}

// مشهد جديد: قايمة فاضية من الأجسام
function createWorld() {
  return { objects: [], water: false };
}

/* إضافة جسم للمشهد.
   المصفوفة بتتبني بالترتيب: نقل × دوران Y × دوران X × دوران Z × تكبير.
   يعني الجسم بيتكبّر الأول، بعدين بيلف، بعدين بيتنقل لمكانه. */
function add(world, mesh, color, x, y, z, sx, sy, sz, rotation) {
  if (lowDetail() && LOW_MESH.has(mesh)) {
    mesh = LOW_MESH.get(mesh);
  }
  const rot = rotation || {};
  let model = mat4Translate(x, y, z);
  model = mat4Multiply(model, mat4RotateY(rot.y || 0));
  model = mat4Multiply(model, mat4RotateX(rot.x || 0));
  model = mat4Multiply(model, mat4RotateZ(rot.z || 0));
  model = mat4Multiply(model, mat4Scale(sx, sy, sz));
  world.objects.push({ mesh: mesh, color: color, model: model });
}

// صندوق قاعد على الأرض (y = 0) — بنحسب النص = الارتفاع ÷ 2
function addBox(world, color, x, z, width, height, depth, rotation) {
  add(world, MESHES.box, color, x, height / 2, z, width, height, depth, rotation);
}

// صندوق معلّى: y هنا هي مركز الصندوق
function addBoxAt(world, color, x, y, z, width, height, depth, rotation) {
  add(world, MESHES.box, color, x, y, z, width, height, depth, rotation);
}

// هرم قاعد على الأرض
function addPyramid(world, color, x, z, base, height, rotation) {
  add(world, MESHES.pyramid, color, x, 0, z, base, height, base, rotation);
}

// عمود (أسطوانة) قاعد على الأرض
function addColumn(world, color, x, z, radius, height, rotation) {
  add(world, MESHES.column, color, x, 0, z, radius * 2, height, radius * 2, rotation);
}

// بنعلّم آخر جسم إنه ميترسمش ليه ظل (زي الأرض والكثبان البعيدة)
function noShadow(world) {
  world.objects[world.objects.length - 1].noShadow = true;
}

// بنعلّم آخر جسم إنه فانوس: بينوّر لوحده بالليل (بيترسم من غير إضاءة)
function glow(world) {
  world.objects[world.objects.length - 1].glow = true;
}

// فانوس: كرة لونها دافي على ارتفاع معين
function addLantern(world, x, y, z) {
  addSphere(world, [1.0, 0.92, 0.66], x, y, z, 1.4, 1.7, 1.4);
  glow(world);
  noShadow(world);
}

// كرة: الحجم هنا قطر الكرة في كل اتجاه
function addSphere(world, color, x, y, z, sx, sy, sz) {
  add(world, MESHES.sphere, color, x, y, z, sx, sy, sz);
}

// نخلة كاملة: جذع + سعف مروحي + بلح. بنستخدمها في كل مشهد فيه نخيل.
function addPalm(world, x, z, height, trunkColor, leafColor) {
  addColumn(world, trunkColor, x, z, 0.34, height);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    add(world, MESHES.box, leafColor,
      x + Math.sin(angle) * 1.3, height, z + Math.cos(angle) * 1.3,
      2.8, 0.14, 0.75, { y: -angle, z: 0.3 });
  }
  addSphere(world, [0.32, 0.21, 0.12], x, height - 0.1, z, 0.5, 0.5, 0.5);
}


// ---------------------------------------------------------------------------
// 10) أبو سمبل (٢٥١)
// ---------------------------------------------------------------------------
/* المعبد المنحوت في الصخر: واجهة كبيرة، وأربع تماثيل جالسة على الجنبين،
   والمدخل في النص. كل تمثال = جسم + رجلين + راس + غطاء الراس. */
function buildAbuSimbel(world) {
  const sand = [0.90, 0.79, 0.60];
  const rock = [0.78, 0.66, 0.47];
  const rockDark = [0.66, 0.55, 0.39];
  const statue = [0.85, 0.74, 0.55];

  add(world, MESHES.ground, sand, 0, 0, 0, 900, 1, 900);
  noShadow(world);

  // الكتلة الصخرية اللي المعبد محفور فيها
  addBox(world, rock, 0, -34, 92, 34, 26);
  addBox(world, rockDark, 0, -40, 78, 26, 30);

  // المدخل في النص
  addBox(world, [0.20, 0.16, 0.12], 0, -6, 9, 15, 3);

  // أربع تماثيل: اتنين على كل جنب
  const spots = [-30, -12, 12, 30];
  spots.forEach(function (x) {
    addBox(world, statue, x, -4, 9, 12, 6);          // الجسم
    addBox(world, statue, x, -1, 13, 4, 6);          // الرجلين
    addSphere(world, statue, x, 15, -4, 6, 6, 6);    // الراس
    addBox(world, rockDark, x, 15, -4, 8, 2, 8);     // غطاء الراس
  });

  // كسور صخرية على الجنبين عشان المكان يبان وادي مش ساحة
  addSphere(world, rockDark, -70, 4, -20, 40, 16, 30);
  addSphere(world, rockDark, 74, 3, -30, 46, 14, 34);

  for (let i = 0; i < 4; i += 1) {
    addPalm(world, -52 + i * 34, 44, 6.2, [0.45, 0.34, 0.22], [0.24, 0.44, 0.26]);
  }
}

// ---------------------------------------------------------------------------
// 11) وادي الحيتان (٢٥٢)
// ---------------------------------------------------------------------------
/* وادي الحيتان: صحرا وكثبان رملية وهياكل حيتان متحجرة.
   الهيكل = عمود فقري (صناديق صغيرة ورا بعض) + ضلوع على الجنبين. */
function buildWadiHitan(world) {
  const sand = [0.93, 0.83, 0.63];
  const sandDark = [0.84, 0.72, 0.52];
  const bone = [0.93, 0.90, 0.82];
  const rock = [0.80, 0.68, 0.48];

  add(world, MESHES.ground, sand, 0, 0, 0, 900, 1, 900);
  noShadow(world);

  // كثبان رملية على الأطراف
  addSphere(world, sandDark, -80, -6, -40, 120, 30, 90);
  noShadow(world);
  addSphere(world, sandDark, 90, -8, -70, 140, 34, 100);
  noShadow(world);

  // حيتان متحجرة: تلاتة بأحجام مختلفة
  const whales = [
    { x: 0, z: -10, scale: 1.0 },
    { x: -34, z: 16, scale: 0.7 },
    { x: 38, z: 6, scale: 0.55 }
  ];
  whales.forEach(function (whale) {
    const s = whale.scale;
    for (let i = 0; i < 9; i += 1) {
      addBoxAt(world, bone, whale.x, 0.5, whale.z + i * 3.4 * s, 1.4 * s, 0.8 * s, 1.6 * s);
    }
    for (let i = 1; i < 8; i += 1) {
      const z = whale.z + i * 3.4 * s;
      addBoxAt(world, bone, whale.x - 2.4 * s, 0.6, z, 3.6 * s, 0.5 * s, 0.7 * s, { y: 0.4 });
      addBoxAt(world, bone, whale.x + 2.4 * s, 0.6, z, 3.6 * s, 0.5 * s, 0.7 * s, { y: -0.4 });
    }
    addSphere(world, bone, whale.x, 0.9, whale.z - 3.2 * s, 4.2 * s, 2.4 * s, 5.4 * s);
  });

  // صخور متبقية من البحر القديم
  addSphere(world, rock, -18, 2, -46, 26, 10, 20);
  addSphere(world, rock, 52, 1.5, -34, 30, 8, 24);
  addSphere(world, rock, -64, 2, 34, 22, 9, 18);

  for (let i = 0; i < 3; i += 1) {
    addPalm(world, -66 + i * 16, 52, 4.8, [0.42, 0.32, 0.20], [0.26, 0.42, 0.24]);
  }
}

// ---------------------------------------------------------------------------
// 1) أهرامات الجيزة
// ---------------------------------------------------------------------------
function buildGiza(world) {
  const sand = [0.88, 0.77, 0.58];
  const stone = [0.82, 0.70, 0.47];
  const stoneDark = [0.73, 0.61, 0.40];

  // الأرض: مربع كبير، والضباب بيخلي آخرها يسيح في لون السما
  add(world, MESHES.ground, sand, 0, 0, 0, 900, 1, 900);
  noShadow(world);

  // الهرم الأكبر (خوفو)، بعده هرم خفرع، ثم هرم منقرع
  addPyramid(world, stone, 0, 0, 30, 23);
  addPyramid(world, stoneDark, 38, 14, 24, 19);
  addPyramid(world, stone, -32, 18, 17, 13);

  // أهرامات الملكات الصغيرة
  addPyramid(world, stoneDark, 48, -6, 7, 5.5);
  addPyramid(world, stoneDark, 56, 0, 6, 4.5);
  addPyramid(world, stoneDark, 52, -14, 5, 4);

  // أبو الهول: جسم + رأس + كفوف قدام
  addBox(world, [0.76, 0.65, 0.46], 12, -30, 15, 5.5, 6.5);
  addBoxAt(world, [0.78, 0.67, 0.48], 12, 6.2, -34, 6, 6, 5.5);
  addBox(world, [0.76, 0.65, 0.46], 8.5, -38, 5, 1.6, 3.5);
  addBox(world, [0.76, 0.65, 0.46], 15.5, -38, 5, 1.6, 3.5);

  // مقابر (مصاطب) حوالين المجمع
  addBox(world, stoneDark, -14, -20, 10, 2.5, 6);
  addBox(world, stoneDark, -14, -28, 8, 2, 5);
  addBox(world, stoneDark, 24, 28, 9, 2.2, 5);
  addBox(world, stoneDark, 30, 24, 8, 1.8, 5);
  addBox(world, stoneDark, -30, 26, 9, 2, 5);
  addBox(world, stoneDark, -38, 18, 7, 1.6, 4);

  // معبد الوادي: صندوق حجري جنب أبو الهول
  addBox(world, stoneDark, 20, -22, 14, 6, 10);
  addBoxAt(world, stone, 20, 6.6, -22, 15, 1.2, 11);

  // الطريق الصاعد من معبد الوادي للهرم التاني
  addBox(world, stone, 26, -6, 5, 2.4, 30, { y: 0.15 });

}

// ---------------------------------------------------------------------------
// 2) معبد الأقصر
// ---------------------------------------------------------------------------
function buildLuxor(world) {
  const floor = [0.84, 0.76, 0.60];
  const sandstone = [0.88, 0.73, 0.50];
  const sandstoneDark = [0.74, 0.60, 0.39];
  const goldTop = [0.94, 0.82, 0.55];

  add(world, MESHES.ground, floor, 0, 0, 0, 900, 1, 900);
  noShadow(world);

  // الصرح: برجين عاليين والباب بينهم
  add(world, MESHES.tower, sandstone, -9, 0, 8, 10, 18, 6);
  add(world, MESHES.tower, sandstone, 9, 0, 8, 10, 18, 6);
  addBoxAt(world, sandstoneDark, 0, 18.6, 8, 30, 1.8, 6);
  // الباب نفسه: صندوق غامق جوّه الفتحة
  addBoxAt(world, [0.24, 0.19, 0.14], 0, 6, 6.6, 8, 12, 1);

  // المسلة على يمين الباب
  add(world, MESHES.obelisk, sandstone, 15, 0, 0, 3, 24, 3);
  add(world, MESHES.pyramid, goldTop, 15, 24, 0, 0.84, 1.6, 0.84);

  // البهو: صفين من الأعمدة، وعلى كل عمود تاج وكمرة فوقهم
  for (let i = 0; i < 5; i++) {
    const z = -3 - i * 6.5;
    addColumn(world, sandstone, -6, z, 1.3, 11);
    addColumn(world, sandstone, 6, z, 1.3, 11);
    addBoxAt(world, sandstoneDark, -6, 11.6, z, 3.6, 1.3, 3.6);
    addBoxAt(world, sandstoneDark, 6, 11.6, z, 3.6, 1.3, 3.6);
    addBoxAt(world, sandstone, -6, 12.7, z - 3.25, 3.8, 0.9, 6.5);
    addBoxAt(world, sandstone, 6, 12.7, z - 3.25, 3.8, 0.9, 6.5);
  }

  // تمثال جالس على شمال الباب: قاعدة + رجلين + جسم + رأس
  addBox(world, sandstoneDark, -15, 2, 7, 1.5, 8);
  addBoxAt(world, sandstone, -15, 3.6, 2, 4.6, 3.6, 4.8);
  addBoxAt(world, sandstone, -15, 7.6, 2, 4, 4.4, 3.2);
  addSphere(world, sandstone, -15, 10.4, 2, 2.6, 2.8, 2.6);

  // صالة أعمدة تانية أعمق في المعبد
  for (let i = 0; i < 4; i++) {
    const z = -38 - i * 5.5;
    addColumn(world, sandstone, -8, z, 1.1, 9);
    addColumn(world, sandstone, 0, z, 1.1, 9);
    addColumn(world, sandstone, 8, z, 1.1, 9);
  }
  // قدس الأقداس في الآخر
  addBox(world, sandstoneDark, 0, -66, 22, 10, 14);
  addBoxAt(world, goldTop, 0, 11, -66, 23, 1.4, 15);

  // بوابة الدخول: عمودين وكمرة فوقهم
  addColumn(world, sandstone, -9, 30, 1.4, 12);
  addColumn(world, sandstone, 9, 30, 1.4, 12);
  addBoxAt(world, sandstoneDark, 0, 12.6, 30, 22, 1.8, 3);

  // سور المعبد على الجانبين، وجدار في الآخر
  addBox(world, sandstoneDark, -24, -12, 2, 5, 50);
  addBox(world, sandstoneDark, 24, -12, 2, 5, 50);
  addBox(world, sandstoneDark, 0, -38, 48, 6.5, 2);
}

// ---------------------------------------------------------------------------
// 3) البحر الأحمر
// ---------------------------------------------------------------------------
function buildRedSea(world) {
  const sand = [0.94, 0.87, 0.69];
  const sandWet = [0.86, 0.79, 0.62];
  const palmTrunk = [0.45, 0.34, 0.22];
  const palmLeaf = [0.22, 0.46, 0.25];

  // المياه: نفس شكل الأرض بس ببرنامج رسم تاني بيحرّك الرؤوس
  world.water = true;
  add(world, MESHES.water, [0.06, 0.45, 0.56], 0, 0, 0, 900, 1, 900);

  // الشط: رملة مرتفعة على الجنب اللي فيه الكاميرا
  addBox(world, sandWet, 0, 70, 320, 1.2, 130);
  addBox(world, sand, 0, 150, 360, 1.6, 170);

  // نخيل على الشط
  const palms = [
    [-44, 12], [-28, 18], [-12, 10], [8, 16], [26, 11], [42, 19]
  ];
  palms.forEach(function (spot) {
    const x = spot[0];
    const z = spot[1];
    addColumn(world, palmTrunk, x, z, 0.38, 5.6);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      add(world, MESHES.box, palmLeaf,
        x + Math.sin(angle) * 1.4, 5.6, z + Math.cos(angle) * 1.4,
        2.9, 0.15, 0.8, { y: -angle, z: 0.28 });
    }
    addSphere(world, [0.30, 0.20, 0.12], x, 5.5, z, 0.55, 0.55, 0.55);
  });

  // مركب صغير على المياه: بدن + صاري + شراع
  addBoxAt(world, [0.55, 0.36, 0.20], -10, 1.1, -30, 13, 2.2, 4);
  addColumn(world, [0.40, 0.28, 0.16], -10, -30, 0.2, 9);
  add(world, MESHES.box, [0.97, 0.94, 0.88], -10, 6.6, -28, 0.2, 7.5, 5, { y: 0.55 });

  // عوّامات
  addSphere(world, [0.95, 0.45, 0.20], -34, 0.4, -8, 1.4, 1.4, 1.4);
  addSphere(world, [0.95, 0.45, 0.20], 20, 0.4, -48, 1.4, 1.4, 1.4);
}

// ---------------------------------------------------------------------------
// 4) القاهرة الإسلامية
// ---------------------------------------------------------------------------
function buildCairo(world) {
  const floor = [0.80, 0.76, 0.69];
  const wall = [0.90, 0.86, 0.78];
  const stone = [0.80, 0.75, 0.66];
  const domeColor = [0.66, 0.70, 0.68];
  const gold = [0.88, 0.74, 0.40];
  const dark = [0.28, 0.25, 0.22];

  add(world, MESHES.ground, floor, 0, 0, 0, 900, 1, 900);
  noShadow(world);

  // جسم الجامع
  addBox(world, wall, 0, -8, 30, 12, 20);

  // فتحات الباب والشبابيك على الوش القبلي
  addBoxAt(world, dark, 0, 3, 2.1, 3.2, 6, 0.6);
  addBoxAt(world, dark, -8, 7.5, 2.1, 1.8, 2.6, 0.6);
  addBoxAt(world, dark, 8, 7.5, 2.1, 1.8, 2.6, 0.6);

  // الطبلية (drum) فوق جسم الجامع، وبعدها القبة
  add(world, MESHES.column, wall, 0, 12, -8, 15, 3, 15);
  addSphere(world, domeColor, 0, 14.6, -8, 14.6, 10.5, 14.6);
  addSphere(world, gold, 0, 20.2, -8, 1.4, 1.6, 1.4);

  // مآذن: عمود + شرفة + جزء تاني أرفع + قمة
  [-17, 17].forEach(function (x) {
    addColumn(world, wall, x, -8, 1.5, 24);
    addBoxAt(world, stone, x, 18, -8, 4.2, 0.9, 4.2);
    add(world, MESHES.column, wall, x, 18.5, -8, 2.4, 4, 2.4);
    add(world, MESHES.cone, gold, x, 22.5, -8, 3, 5, 3);
  });

  // سور الصحن
  addBox(world, stone, 0, 22, 48, 2.6, 1.6);
  addBox(world, stone, -23, 4, 1.6, 3.2, 38);
  addBox(world, stone, 23, 4, 1.6, 3.2, 38);

  // رواق بأعمدة على جنب الصحن
  for (let i = 0; i < 6; i++) {
    const x = -13 + i * 5.2;
    addColumn(world, stone, x, 16, 0.9, 5);
    addBoxAt(world, stone, x + 2.6, 5.4, 16, 5.4, 1.2, 1.6);
  }

  // سوق خان الخليلي: دكاكين صغيرة ومظلات ملوّنة
  const stalls = [[-12, 8], [-6, 10], [0, 8], [6, 10], [12, 8]];
  stalls.forEach(function (spot, index) {
    addBox(world, [0.55, 0.42, 0.28], spot[0], spot[1], 5, 2.6, 4);
    add(world, MESHES.box, index % 2 ? [0.72, 0.28, 0.24] : [0.24, 0.44, 0.40],
      spot[0], 2.9, spot[1], 6.4, 0.22, 5.4);
  });

  // قبة تانية صغيرة ومئذنة تالتة، عشان المجمع يبان مليان
  addBox(world, wall, -30, -14, 14, 9, 12);
  addSphere(world, domeColor, -30, 9, -14, 9, 6, 9);
  addColumn(world, wall, -30, -14, 1.2, 19);
  add(world, MESHES.cone, gold, -30, 19, -14, 2.6, 4.5, 2.6);

  // فوانيس مضيئة (لون فاتح جدًا عشان تبان زي نور)
  addSphere(world, [1.0, 0.93, 0.68], -8, 3.4, 16, 0.8, 1, 0.8);
  addSphere(world, [1.0, 0.93, 0.68], 8, 3.4, 16, 0.8, 1, 0.8);

  // بيوت القاهرة القديمة في الخلفية: مباني مختلفة الارتفاع + قباب صغيرة
  const city = [
    [-52, -58, 18, 16], [-26, -66, 14, 22], [2, -62, 16, 18],
    [30, -64, 15, 20], [56, -56, 16, 14]
  ];
  city.forEach(function (b) {
    addBox(world, [0.74, 0.70, 0.63], b[0], b[1], b[2], b[3], b[2]);
    addSphere(world, [0.71, 0.67, 0.61], b[0], b[3], b[1], b[2] * 0.34, b[2] * 0.26, b[2] * 0.34);
  });
}

// ---------------------------------------------------------------------------
// 5) أسوان: جزيرة فيلة والسد العالي
// ---------------------------------------------------------------------------
/* مشهد الليل (٢٥٠): نفس بناء معبد الأقصر + كشافات على جانبي الممشى،
   عشان الإضاءة تبان زي إضاءة المعابد بالليل مش مجرد مشهد غامق. */
function buildLuxorNight(world) {
  buildLuxor(world);
  for (let i = 0; i < 8; i += 1) {
    const z = 26 - i * 8;
    addLantern(world, -7, 3.2, z);
    addLantern(world, 7, 3.2, z);
  }
}

function buildAswan(world) {
  const sand = [0.90, 0.80, 0.62];
  const stone = [0.88, 0.77, 0.57];
  const stoneDark = [0.70, 0.59, 0.42];
  const granite = [0.54, 0.45, 0.40];
  const trunk = [0.45, 0.34, 0.22];
  const leaf = [0.24, 0.48, 0.26];

  // النيل حوالين الجزيرة
  world.water = true;
  add(world, MESHES.water, [0.10, 0.42, 0.52], 0, 0, 0, 900, 1, 900);

  // الجزيرة: هضبة رملية فوق الميه
  addBox(world, sand, 0, -6, 150, 2.4, 120);
  noShadow(world);
  addBox(world, sand, 0, -60, 110, 1.6, 44);
  noShadow(world);

  // معبد فيلة: صرح بمبرجين وباب في النص
  add(world, MESHES.tower, stone, -8, 2.4, 6, 9, 15, 5.5);
  add(world, MESHES.tower, stone, 8, 2.4, 6, 9, 15, 5.5);
  addBoxAt(world, stoneDark, 0, 17.4, 6, 26, 1.6, 5.5);
  addBoxAt(world, [0.22, 0.18, 0.14], 0, 8.4, 4.2, 7, 12, 0.8);

  // كشك تراجان: أربع أعمدة وسقف
  [[-6, -8], [6, -8], [-6, -20], [6, -20]].forEach(function (spot) {
    addColumn(world, stone, spot[0], spot[1], 1.2, 10);
  });
  addBoxAt(world, stoneDark, 0, 10.9, -14, 17, 1.6, 15);
  addBoxAt(world, stone, 0, 12.3, -14, 18, 1.2, 16);

  // قدس الأقداس في الآخر
  addBox(world, stoneDark, 0, -32, 22, 9, 16);

  // السد العالي: جسم مائل طويل في الخلف
  add(world, MESHES.tower, [0.78, 0.76, 0.72], 0, 0, -170, 220, 26, 20);
  noShadow(world);
  addBox(world, [0.70, 0.69, 0.66], 0, -186, 240, 4, 14);
  noShadow(world);

  // فلوكة: بدن + صاري + شراع مثلث
  addBoxAt(world, [0.52, 0.34, 0.18], 42, 1.4, 24, 12, 2, 4);
  addColumn(world, [0.40, 0.28, 0.16], 42, 24, 0.18, 9);
  add(world, MESHES.pyramid, [0.97, 0.95, 0.90], 42, 8.5, 24, 0.4, 8, 7, { y: 0.2 });

  // صخور جرانيت
  addSphere(world, granite, -34, 1.2, 20, 9, 5, 8);
  addSphere(world, granite, -22, 0.8, 30, 6, 3.5, 5);

  // نخيل على الشط
  [[-46, -4, 6], [-40, 8, 5], [-52, 12, 6.5], [34, -2, 5.5], [48, 6, 6]].forEach(function (spot) {
    addPalm(world, spot[0], spot[1], spot[2], trunk, leaf);
  });
}

// ---------------------------------------------------------------------------
// 6) سيوة: نخيل وبحيرات ملح وقلعة شالي
// ---------------------------------------------------------------------------
function buildSiwa(world) {
  const sand = [0.93, 0.84, 0.64];
  const dune = [0.97, 0.90, 0.73];
  const mud = [0.74, 0.59, 0.42];
  const mudDark = [0.61, 0.47, 0.34];
  const salt = [0.96, 0.97, 0.94];
  const trunk = [0.44, 0.33, 0.21];
  const leaf = [0.26, 0.50, 0.28];

  add(world, MESHES.ground, sand, 0, 0, 0, 900, 1, 900);
  noShadow(world);

  // بحيرة الملح على شمال الواحة: ميه هادية (موج صغير جدًا)
  world.water = true;
  add(world, MESHES.water, [0.34, 0.78, 0.74], -52, 0.35, -38, 130, 1, 95);

  // قشرة ملح رقيقة على حافة البحيرة
  addBox(world, salt, -52, 12, 130, 0.5, 8);
  noShadow(world);
  addBox(world, salt, -114, -38, 6, 0.5, 95);
  noShadow(world);

  // قلعة شالي: طبقات طينية فوق بعض، شكلها مهدوم
  addBox(world, mud, 40, -34, 34, 10, 26);
  addBox(world, mudDark, 40, -34, 22, 6.5, 16);
  addBox(world, mud, 40, -34, 12, 4.5, 9);
  addBox(world, mudDark, 47, -26, 9, 12, 7);
  addBox(world, mud, 33, -41, 10, 5, 9);

  // بيوت طينية صغيرة حوالين الواحة
  [[10, -6, 8, 5], [18, -12, 6, 4], [3, -15, 7, 5], [24, -3, 5, 4]].forEach(function (b) {
    addBox(world, mud, b[0], b[1], b[2], b[3], b[2]);
    addBox(world, mudDark, b[0], b[1], b[2] * 0.5, b[3] * 0.5, b[2] * 0.6);
  });

  // نخيل كتير، الواحة كلها
  [[-16, 8, 7], [-8, 16, 6], [0, 6, 7.5], [8, 14, 6], [-22, 18, 5.5], [16, 10, 6.5],
   [-28, 4, 6], [22, 18, 5], [-4, 26, 6], [12, 24, 7]].forEach(function (spot) {
    addPalm(world, spot[0], spot[1], spot[2], trunk, leaf);
  });

  // كثبان رملية بعيدة ورا الواحة
  addSphere(world, dune, -150, -14, -230, 260, 42, 150);
  addSphere(world, dune, 140, -18, -250, 220, 48, 140);
  addSphere(world, dune, 0, -16, -300, 340, 40, 130);
}

// ---------------------------------------------------------------------------
// 7) سيناء: جبل موسى ودير سانت كاترين والبحر
// ---------------------------------------------------------------------------
function buildSinai(world) {
  const sand = [0.88, 0.78, 0.60];
  const rock = [0.68, 0.50, 0.40];
  const rockDark = [0.55, 0.40, 0.33];
  const wall = [0.82, 0.76, 0.66];
  const roof = [0.70, 0.58, 0.42];
  const bush = [0.30, 0.40, 0.26];

  add(world, MESHES.ground, sand, 0, 0, 0, 900, 1, 900);
  noShadow(world);

  // جبل موسى: قمة عالية وقمتين أقل
  add(world, MESHES.cone, rock, 0, 0, -125, 150, 88, 150);
  add(world, MESHES.cone, rockDark, 95, 0, -100, 90, 56, 90);
  add(world, MESHES.cone, rock, -100, 0, -105, 76, 44, 76);

  // دير سانت كاترين: سور مربع بأربع حواجز
  addBox(world, wall, 40, 34, 40, 8, 1.6);
  addBox(world, wall, 40, 14, 40, 8, 1.6);
  addBox(world, wall, 21, 24, 1.6, 8, 20);
  addBox(world, wall, 59, 24, 1.6, 8, 20);

  // الكنيسة والقبة
  addBox(world, wall, 40, 26, 18, 11, 13);
  addSphere(world, roof, 40, 13, 26, 12, 8, 12);
  addSphere(world, [0.90, 0.78, 0.45], 40, 19, 26, 1.2, 1.4, 1.2);

  // مئذنة الدير
  addColumn(world, wall, 27, 26, 1, 15);
  add(world, MESHES.cone, roof, 27, 15, 26, 2.2, 4, 2.2);

  // شجيرات قليلة
  [[10, 44], [66, 46], [4, 12], [74, 8]].forEach(function (spot) {
    addSphere(world, bush, spot[0], 0.8, spot[1], 3.6, 2, 3.6);
  });

  // خليج العقبة في البعيد
  world.water = true;
  add(world, MESHES.water, [0.14, 0.44, 0.56], 0, 0.12, -260, 900, 1, 190);
}

// ---------------------------------------------------------------------------
// 8) الإسكندرية: قلعة قايتباي والمكتبة والكورنيش
// ---------------------------------------------------------------------------
function buildAlexandria(world) {
  const stone = [0.87, 0.83, 0.75];
  const stoneDark = [0.70, 0.66, 0.58];
  const sand = [0.90, 0.84, 0.70];
  const glass = [0.34, 0.47, 0.56];
  const trunk = [0.45, 0.34, 0.22];
  const leaf = [0.24, 0.46, 0.28];

  // البحر قدام، والكورنيش وراه ناحية الكاميرا
  world.water = true;
  add(world, MESHES.water, [0.09, 0.36, 0.50], 0, 0, -160, 900, 1, 300);

  // الكورنيش: شريط رملية وجدار حماية على حافة البحر
  addBox(world, sand, 0, 25, 420, 1.6, 70);
  noShadow(world);
  addBox(world, stoneDark, 0, -6, 400, 0.9, 8);
  noShadow(world);

  // جزيرة صغيرة شايلة قلعة قايتباي
  addBox(world, sand, -4, -34, 60, 1.4, 52);
  noShadow(world);

  // قلعة قايتباي: سور مربع + أربع أبراج دائرية + حصن في النص
  addBox(world, stone, -4, -34, 30, 10, 26);
  [[-18, -46], [10, -46], [-18, -22], [10, -22]].forEach(function (t) {
    addColumn(world, stone, t[0], t[1], 3, 12);
    add(world, MESHES.cone, stoneDark, t[0], 12, t[1], 6.6, 3, 6.6);
  });
  addBox(world, stoneDark, -4, -34, 14, 15, 12);
  add(world, MESHES.cone, stone, -4, 15, -34, 14, 5, 12);

  // أسنان السور (شرفات) على الوش القبلي
  for (let i = 0; i < 6; i++) {
    addBox(world, stoneDark, -16 + i * 5, -46, 2.2, 1.4, 2.2);
  }

  // مكتبة الإسكندرية: قرص مائل
  addBox(world, sand, 62, -30, 56, 1.2, 48);
  noShadow(world);
  add(world, MESHES.column, glass, 62, 4, -30, 32, 7, 32, { x: 0.52 });
  addBox(world, stone, 62, -30, 26, 3, 26);
  addBox(world, [0.95, 0.92, 0.84], 62, -38, 18, 1, 7);

  // عمارات الكورنيش على الجناب، عشان تفتح النص على البحر
  const blocks = [[-132, 45, 15, 24], [-106, 50, 13, 30], [-80, 46, 14, 22], [80, 46, 14, 26], [106, 50, 13, 32], [132, 45, 15, 22]];
  blocks.forEach(function (b) {
    addBox(world, [0.82, 0.78, 0.70], b[0], b[1], b[2], b[3], b[2]);
    addBox(world, [0.55, 0.62, 0.66], b[0], b[1], b[2] + 0.2, 1.4, b[2] * 0.6);
  });

  // نخيل على الكورنيش
  [[-18, 12, 6], [-4, 14, 5.5], [12, 12, 6], [26, 14, 5], [-32, 14, 5.5]].forEach(function (spot) {
    addPalm(world, spot[0], spot[1], spot[2], trunk, leaf);
  });

  // مراكب في المية
  addBoxAt(world, [0.55, 0.40, 0.24], 62, 1.2, -96, 11, 2, 4);
  addColumn(world, [0.42, 0.30, 0.18], 62, -96, 0.18, 7);
  addBoxAt(world, [0.55, 0.40, 0.24], -18, 1.2, -120, 10, 1.8, 3.6);
}

// ---------------------------------------------------------------------------
// بيانات المعالم
// ---------------------------------------------------------------------------
const LANDMARKS = [
  {
    id: 'giza',
    name: 'أهرامات الجيزة',
    nameEn: 'Pyramids of Giza',
    taglineEn: 'The last standing wonder of the ancient world',
    descriptionEn: 'The Giza plateau complex: the Great Pyramid of Khufu, Khafre and Menkaure, and the Sphinx. Built during the Fourth Dynasty, around 2600-2500 BC.',
    short: 'الجيزة',
    region: 'الجيزة',
    tagline: 'آخر عجيبة باقية من عجائب الدنيا السبع',
    description: 'مجمع أهرامات الجيزة على الهضبة: الهرم الأكبر لخوفو، وهرم خفرع، وهرم منقرع، وأبو الهول. اتبنى في عهد الأسرة الرابعة بين 2600 و2500 قبل الميلاد.',
    facts: [
      { title: 'العصر', value: 'الأسرة الرابعة، 2600–2500 ق.م' },
      { title: 'أفضل وقت', value: 'من أكتوبر لمارس، أول الصبح' },
      { title: 'مدة الزيارة', value: '٣–٤ ساعات' }
    ],
    tip: 'الصبح بدري الجو أبرد والزحمة أقل، وخد معاك مياه وقبعة.',
    photos: [
      { src: 'assets/photos/giza-1.jpg', caption: 'الأهرامات وأبو الهول من بعيد', credit: 'kallerna · CC BY-SA 3.0' },
      { src: 'assets/photos/giza-2.jpg', caption: 'أبو الهول', credit: 'Hamerani · CC BY-SA 4.0' }
    ],
    sky: { top: [0.36, 0.60, 0.88], bottom: [0.96, 0.88, 0.70] },
    fog: { color: [0.96, 0.88, 0.70], near: 110, far: 430 },
    shadow: [0.64, 0.53, 0.38],
    light: { dir: [-0.55, -0.62, -0.40], color: [1.0, 0.95, 0.85], ambient: 0.34 },
    camera: { target: [0, 11, 0], yaw: 0.60, pitch: 0.22, distance: 96, walk: [0, 74], walkYaw: Math.PI },
    build: buildGiza
  },
  {
    id: 'luxor', birds: true,
    name: 'معبد الأقصر',
    nameEn: 'Luxor Temple',
    taglineEn: 'A temple that has been in use for three thousand years',
    descriptionEn: 'Luxor Temple stands on the east bank of the Nile, built around 1400 BC and expanded by later kings.',
    short: 'الأقصر',
    region: 'الأقصر',
    tagline: 'معبد آمون رع على ضفة النيل الشرقية',
    description: 'معبد الأقصر اتأسس حوالي 1400 قبل الميلاد لعبادة آمون رع وزوجته موت وابنهما خونسو. أهم مبانيه اللي بناها أمنحوتب الثالث، وكمّلها رمسيس الثاني بصرح ضخم ومسلتين.',
    facts: [
      { title: 'العصر', value: 'الأسرة الثامنة عشرة، 1400 ق.م' },
      { title: 'أفضل وقت', value: 'من أكتوبر لأبريل، بعد العصر' },
      { title: 'مدة الزيارة', value: '٢–٣ ساعات' }
    ],
    tip: 'الزيارة بالليل بإضاءة المعبد تجربة تانية خالص.',
    photos: [
      { src: 'assets/photos/luxor-1.jpg', caption: 'بهو الأعمدة في معبد الأقصر', credit: 'Marc Ryckaert · CC BY-SA 4.0' },
      { src: 'assets/photos/luxor-2.jpg', caption: 'قاعة الأعمدة في الكرنك', credit: 'Tsyganov Sergey · CC0' }
    ],
    sky: { top: [0.32, 0.54, 0.86], bottom: [0.98, 0.83, 0.64] },
    fog: { color: [0.98, 0.83, 0.64], near: 100, far: 400 },
    shadow: [0.63, 0.53, 0.39],
    light: { dir: [0.58, -0.62, -0.34], color: [1.0, 0.92, 0.78], ambient: 0.36 },
    camera: { target: [0, 10, -8], yaw: 0.95, pitch: 0.30, distance: 84, walk: [0, 44], walkYaw: Math.PI },
    build: buildLuxor
  },
  {
    id: 'sea',
    name: 'البحر الأحمر',
    nameEn: 'The Red Sea',
    taglineEn: 'Coral reefs and clear water',
    descriptionEn: 'The Red Sea coast: reefs, diving sites and resort towns along the eastern shore.',
    short: 'البحر الأحمر',
    region: 'الغردقة ومرسى علم',
    tagline: 'شعاب مرجانية ومياه صافية',
    description: 'البحر الأحمر بين إفريقيا وآسيا، وأشهر سواحله المصرية الغردقة ومرسى علم. مياه دافية وشعاب مرجانية قريبة من الشط، عشان كده هو من أشهر أماكن الغوص في العالم.',
    facts: [
      { title: 'المكان', value: 'الغردقة، سفاجا، مرسى علم' },
      { title: 'أفضل وقت', value: 'من مايو لأكتوبر' },
      { title: 'مدة الزيارة', value: 'يوم كامل' }
    ],
    tip: 'أحسن وقت للغطس أول الصبح، والمياه بتبان أوضح.',
    photos: [
      { src: 'assets/photos/sea-1.jpg', caption: 'شط الغردقة على البحر الأحمر', credit: 'Hipatius · CC BY-SA 4.0' },
      { src: 'assets/photos/sea-2.jpg', caption: 'شعاب مرجانية قريب من مرسى علم', credit: 'Thomas Hubauer · CC BY-SA 2.0' }
    ],
    sky: { top: [0.20, 0.38, 0.70], bottom: [0.99, 0.72, 0.48] },
    fog: { color: [0.99, 0.72, 0.48], near: 100, far: 400 },
    /* ظل النخيل على الرمل (٢٥٧): لون الظل رمل غامق مش أسود، عشان يبان
       طبيعي على الشط بدل ما يبقى بقعة سودة. */
    shadow: [0.79, 0.71, 0.55],
    light: { dir: [-0.30, -0.45, -0.85], color: [1.0, 0.88, 0.72], ambient: 0.50 },
    camera: { target: [0, 3, -18], yaw: 0.10, pitch: 0.20, distance: 86, walk: [0, 40], walkYaw: Math.PI },
    build: buildRedSea
  },
  {
    id: 'cairo',
    name: 'القاهرة الإسلامية',
    nameEn: 'Islamic Cairo',
    taglineEn: 'A thousand years of mosques and markets',
    descriptionEn: 'Historic Cairo: mosques, madrasas and the old bazaar, one of the densest collections of Islamic monuments in the world.',
    short: 'القاهرة',
    region: 'القاهرة',
    tagline: 'قاهرة المعز: ألف سنة من العمارة',
    description: 'القاهرة الإسلامية (قاهرة المعز) هي المنطقة التاريخية حوالين المدينة المسوّرة وقلعة القاهرة. فيها واحد من أكبر تجمعات العمارة الإسلامية في العالم: الأزهر، وخان الخليلي، ومسجد محمد علي.',
    facts: [
      { title: 'العصر', value: 'من 969 ميلادي' },
      { title: 'أفضل وقت', value: 'من نوفمبر لمارس' },
      { title: 'مدة الزيارة', value: '٤–٥ ساعات' }
    ],
    tip: 'ابدأ من خان الخليلي وخلص بمسجد محمد علي في القلعة قبل الغروب.',
    photos: [
      { src: 'assets/photos/cairo-1.jpg', caption: 'خان الخليلي', credit: 'The Erica Chang · CC BY 3.0' },
      { src: 'assets/photos/cairo-2.jpg', caption: 'مسجد محمد علي بالقلعة', credit: 'ولاء · ملك عام' }
    ],
    sky: { top: [0.26, 0.44, 0.72], bottom: [0.95, 0.81, 0.62] },
    fog: { color: [0.95, 0.81, 0.62], near: 110, far: 420 },
    shadow: [0.55, 0.51, 0.46],
    light: { dir: [-0.55, -0.66, -0.42], color: [1.0, 0.93, 0.82], ambient: 0.36 },
    camera: { target: [0, 12, -8], yaw: 0.45, pitch: 0.26, distance: 88, walk: [0, 50], walkYaw: Math.PI },
    build: buildCairo
  }
  ,
  {
    /* مشهد تاسع (٢٥٠): نفس معبد الأقصر بس بالليل، بإضاءة المعبد.
       alwaysNight بيخلّي الإضاءة على ٢١:٣٠ مهما كانت ساعة الزائر. */
    id: 'luxor-night', alwaysNight: true,
    name: 'الأقصر بالليل',
    nameEn: 'Luxor by night',
    taglineEn: 'The temple lit up after sunset',
    descriptionEn: 'Luxor Temple after dark, when the columns and statues are lit and the sky is deep blue.',
    short: 'الأقصر ليلاً',
    region: 'الأقصر',
    tagline: 'المعبد منوّر بعد ما الشمس تغيب',
    description: 'نفس معبد الأقصر بعد الغروب: الأعمدة والتماثيل منوّرة بكشافات دافية، والسما بقت كحلي غامق، والناس بتتمشى في بهو الأعمدة على ضوء الكشافات.',
    facts: [
      { title: 'أفضل وقت', value: 'بعد المغرب لحد ١٠ بالليل' },
      { title: 'مدة الزيارة', value: 'ساعة ونص' }
    ],
    tip: 'خد كاميرا بإعداد ليلي، الإضاءة الدافية بتطلع صور أحلى من النهار.',
    photos: [
      { src: 'assets/photos/luxor-1.jpg', caption: 'بهو الأعمدة في معبد الأقصر', credit: 'Marc Ryckaert · CC BY-SA 4.0' }
    ],
    sky: { top: [0.06, 0.09, 0.24], bottom: [0.16, 0.14, 0.28] },
    fog: { color: [0.10, 0.11, 0.22], near: 80, far: 360 },
    shadow: null,
    light: { dir: [-0.40, -0.55, -0.45], color: [1.0, 0.86, 0.62], ambient: 0.30 },
    camera: { target: [0, 6, 0], yaw: 0.55, pitch: 0.16, distance: 62, walk: [0, 40], walkYaw: Math.PI },
    build: buildLuxorNight
  }  ,
  {
    id: 'abu-simbel', birds: true,
    name: 'أبو سمبل',
    nameEn: 'Abu Simbel',
    taglineEn: 'Two temples carved into the rock by Ramesses II',
    descriptionEn: 'Abu Simbel sits near the Sudan border, carved into the rock around 1264 BC with four colossal statues of Ramesses II at the entrance.',
    short: 'أبو سمبل',
    region: 'أسوان',
    tagline: 'معبد رمسيس الثاني المنحوت في الصخر',
    description: 'أبو سمبل معبدين نحتهم رمسيس الثاني في الصخر حوالي ١٢٦٤ قبل الميلاد، على بعد ٢٨٠ كم جنوب أسوان وقريب من حدود السودان. الواجهة فيها أربع تماثيل جالسة ارتفاعها حوالي ٢٠ متر، والمعبد الكبير متوجّه عشان أول شعاع شمس يدخل جوّه مرتين في السنة.',
    facts: [
      { title: 'الموقع', value: 'أسوان · ٢٨٠ كم جنوب المدينة' },
      { title: 'مدة الزيارة', value: '٢–٣ ساعات' }
    ],
    tip: 'الزيارة بتبدأ بدري جدًا بسبب المسافة، وفيه رحلات طيران من أسوان.',
    photos: [],
    sky: { top: [0.30, 0.52, 0.86], bottom: [0.98, 0.86, 0.68] },
    fog: { color: [0.98, 0.86, 0.68], near: 120, far: 460 },
    shadow: [0.66, 0.56, 0.40],
    light: { dir: [-0.62, -0.60, -0.38], color: [1.0, 0.94, 0.82], ambient: 0.36 },
    camera: { target: [0, 11, -8], yaw: 0.34, pitch: 0.24, distance: 124, walk: [0, 56], walkYaw: Math.PI },
    build: buildAbuSimbel
  },
  {
    id: 'wadi-hitan',
    name: 'وادي الحيتان',
    nameEn: 'Wadi al-Hitan',
    taglineEn: 'A desert valley full of fossil whales',
    descriptionEn: 'Wadi al-Hitan in Fayoum holds fossils of whales that lived around 40 million years ago, when the desert was a sea.',
    short: 'وادي الحيتان',
    region: 'الفيوم',
    tagline: 'حيتان متحجرة وسط الصحرا',
    description: 'وادي الحيتان في الفيوم موقع تراث عالمي لليونسكو: صحرا فيها هياكل حيتان متحجرة عمرها حوالي ٤٠ مليون سنة، من وقت ما كان المكان ده بحر. الهياكل سايبها في مكانها زي ما اتكشفت.',
    facts: [
      { title: 'الموقع', value: 'الفيوم · محمية وادي الحيتان' },
      { title: 'مدة الزيارة', value: 'ساعتين' }
    ],
    tip: 'مفيش ظل في الوادي، خد مياه وقبعة وروح بدري.',
    photos: [],
    sky: { top: [0.34, 0.58, 0.88], bottom: [0.99, 0.90, 0.74] },
    fog: { color: [0.99, 0.90, 0.74], near: 140, far: 520 },
    shadow: [0.72, 0.62, 0.46],
    light: { dir: [-0.48, -0.70, -0.36], color: [1.0, 0.96, 0.88], ambient: 0.40 },
    camera: { target: [0, 4, -12], yaw: 0.50, pitch: 0.18, distance: 70, walk: [0, 44], walkYaw: Math.PI },
    build: buildWadiHitan
  }
,
  {
    id: 'aswan', birds: true,
    name: 'أسوان وجزيرة فيلة',
    nameEn: 'Aswan and Philae',
    taglineEn: 'Nubian colours on the Nile',
    descriptionEn: 'Aswan and Philae island: the temple of Isis, granite quarries and Nubian villages along the Nile.',
    short: 'أسوان',
    region: 'أسوان',
    tagline: 'معبد فيلة على الميه والسد العالي',
    silhouette: 'temple',
    description: 'جزيرة فيلة في أسوان فيها معبد إيزيس، واتنقل حجر حجر في الستينات لما ارتفعت مية السد العالي. والسد نفسه من أكبر مشاريع القرن العشرين.',
    facts: [
      { title: 'المكان', value: 'أسوان، أول كتاراكت' },
      { title: 'أفضل وقت', value: 'من أكتوبر لمارس' },
      { title: 'مدة الزيارة', value: '٣–٤ ساعات' }
    ],
    tip: 'روح فيلة بالليل، فيه عرض صوت وضوء على المعبد.',
    photos: [
      { src: 'assets/photos/aswan-1.jpg', caption: 'معبد فيلة على جزيرة أجيليكا', credit: 'Marc Ryckaert · CC BY 3.0' },
      { src: 'assets/photos/aswan-2.jpg', caption: 'معابد أبو سمبل المنحوتة في الصخر', credit: 'Diego Delso · CC BY-SA 4.0' }
    ],
    sky: { top: [0.30, 0.56, 0.88], bottom: [0.98, 0.86, 0.66] },
    fog: { color: [0.98, 0.86, 0.66], near: 110, far: 430 },
    shadow: [0.62, 0.55, 0.42],
    light: { dir: [-0.50, -0.60, -0.45], color: [1.0, 0.94, 0.84], ambient: 0.36 },
    water: { deep: [0.06, 0.30, 0.30], shallow: [0.16, 0.58, 0.50], waves: 0.35 },
    camera: { target: [0, 10, -10], yaw: 0.70, pitch: 0.26, distance: 112, walk: [0, 42], walkYaw: Math.PI },
    build: buildAswan
  },
  {
    id: 'siwa',
    name: 'واحة سيوة',
    nameEn: 'Siwa Oasis',
    taglineEn: 'Palms and salt lakes in the Western Desert',
    descriptionEn: 'Siwa: an oasis in the Western Desert with salt lakes, palm groves and the old mud-brick fortress.',
    short: 'سيوة',
    region: 'مطروح',
    tagline: 'نخيل وملح وميه فيروزي في قلب الصحرا',
    silhouette: 'water',
    description: 'واحة سيوة في الصحرا الغربية، فيها بحيرات ملح طبيعية وعيون ونخيل، وقلعة شالي الطينية اللي بناها أهل الواحة من قرون.',
    facts: [
      { title: 'المكان', value: 'الصحرا الغربية، مطروح' },
      { title: 'أفضل وقت', value: 'من أكتوبر لأبريل' },
      { title: 'مدة الزيارة', value: 'يومين' }
    ],
    tip: 'العوم في بحيرة الملح بيخليك طافي لوحدك، وخد شاور ميه عادية بعدها.',
    photos: [
      { src: 'assets/photos/siwa-1.jpg', caption: 'قلعة شالي القديمة في سيوة', credit: 'Vyacheslav Argenberg · CC BY 4.0' },
      { src: 'assets/photos/siwa-2.jpg', caption: 'واحة سيوة من فوق', credit: 'Michael Hermann · CC BY-SA 4.0' }
    ],
    sky: { top: [0.34, 0.58, 0.86], bottom: [0.99, 0.90, 0.72] },
    fog: { color: [0.99, 0.90, 0.72], near: 120, far: 460 },
    shadow: [0.66, 0.58, 0.44],
    light: { dir: [-0.45, -0.68, -0.38], color: [1.0, 0.96, 0.86], ambient: 0.38 },
    water: { deep: [0.10, 0.52, 0.52], shallow: [0.52, 0.88, 0.86], waves: 0.08 },
    camera: { target: [0, 6, -22], yaw: 0.45, pitch: 0.30, distance: 135, walk: [0, 46], walkYaw: Math.PI },
    build: buildSiwa
  },
  {
    id: 'sinai',
    name: 'سيناء وجبل موسى',
    nameEn: 'Sinai and Mount Moses',
    taglineEn: 'Mountains and a monastery',
    descriptionEn: 'South Sinai: the mountains around Saint Catherine monastery and Mount Sinai.',
    short: 'سيناء',
    region: 'جنوب سيناء',
    tagline: 'الجبل المقدس ودير سانت كاترين',
    silhouette: 'pyramid',
    description: 'جبل موسى في جنوب سيناء، وجنبه دير سانت كاترين اللي بناه الإمبراطور جستنيان في القرن السادس، وهو من أقدم الأديرة اللي لسه شغالة في العالم.',
    facts: [
      { title: 'المكان', value: 'جنوب سيناء' },
      { title: 'أفضل وقت', value: 'من سبتمبر لمايو' },
      { title: 'مدة الزيارة', value: 'يوم كامل' }
    ],
    tip: 'طلعة الجبل بتبدأ بعد نص الليل عشان تلحق الشروق من فوق.',
    photos: [
      { src: 'assets/photos/sinai-1.jpg', caption: 'دير سانت كاترين', credit: 'Berthold Werner · CC BY-SA 3.0' },
      { src: 'assets/photos/sinai-2.jpg', caption: 'جبل موسى', credit: 'Tamerlan · ملك عام' }
    ],
    sky: { top: [0.28, 0.48, 0.80], bottom: [0.96, 0.84, 0.70] },
    fog: { color: [0.96, 0.84, 0.70], near: 140, far: 500 },
    shadow: [0.60, 0.50, 0.40],
    light: { dir: [-0.58, -0.55, -0.40], color: [1.0, 0.93, 0.82], ambient: 0.36 },
    water: { deep: [0.04, 0.26, 0.42], shallow: [0.14, 0.56, 0.68], waves: 0.5 },
    camera: { target: [0, 16, -40], yaw: 0.45, pitch: 0.24, distance: 165, walk: [0, 54], walkYaw: Math.PI },
    build: buildSinai
  },
  {
    id: 'alex',
    name: 'الإسكندرية',
    nameEn: 'Alexandria',
    taglineEn: 'The Mediterranean city',
    descriptionEn: 'Alexandria: the Bibliotheca, the corniche and the Qaitbay citadel on the Mediterranean.',
    short: 'إسكندرية',
    region: 'الإسكندرية',
    tagline: 'قلعة قايتباي والمكتبة والكورنيش',
    silhouette: 'fort',
    description: 'الإسكندرية على البحر المتوسط: قلعة قايتباي اللي اتبنت في مكان فنار الإسكندرية القديم، ومكتبة الإسكندرية الجديدة، وكورنيش طويل على البحر.',
    facts: [
      { title: 'المكان', value: 'الساحل الشمالي' },
      { title: 'أفضل وقت', value: 'من مايو لأكتوبر' },
      { title: 'مدة الزيارة', value: 'يوم كامل' }
    ],
    tip: 'امشي على الكورنيش بعد المغرب، الجو أحسن والدنيا بتنوّر.',
    photos: [
      { src: 'assets/photos/alex-1.jpg', caption: 'قلعة قايتباي', credit: 'Argenberg · CC BY 2.0' },
      { src: 'assets/photos/alex-2.jpg', caption: 'مكتبة الإسكندرية من جوه', credit: 'Mono Abo-Abda · CC BY-SA 4.0' }
    ],
    sky: { top: [0.24, 0.44, 0.74], bottom: [0.96, 0.86, 0.72] },
    fog: { color: [0.96, 0.86, 0.72], near: 120, far: 450 },
    shadow: [0.56, 0.53, 0.48],
    light: { dir: [-0.52, -0.62, -0.44], color: [1.0, 0.94, 0.86], ambient: 0.38 },
    camera: { target: [0, 8, -26], yaw: 0.30, pitch: 0.26, distance: 152, walk: [0, 48], walkYaw: Math.PI },
    build: buildAlexandria
  }
];

// بنلاقي معلم بالمعرف (id)
function findLandmark(id) {
  for (let i = 0; i < LANDMARKS.length; i++) {
    if (LANDMARKS[i].id === id) {
      return LANDMARKS[i];
    }
  }
  return LANDMARKS[0];
}
