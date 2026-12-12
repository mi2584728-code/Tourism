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

// مشهد جديد: قايمة فاضية من الأجسام
function createWorld() {
  return { objects: [], water: false };
}

/* إضافة جسم للمشهد.
   المصفوفة بتتبني بالترتيب: نقل × دوران Y × دوران X × دوران Z × تكبير.
   يعني الجسم بيتكبّر الأول، بعدين بيلف، بعدين بيتنقل لمكانه. */
function add(world, mesh, color, x, y, z, sx, sy, sz, rotation) {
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

// كرة: الحجم هنا قطر الكرة في كل اتجاه
function addSphere(world, color, x, y, z, sx, sy, sz) {
  add(world, MESHES.sphere, color, x, y, z, sx, sy, sz);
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
// بيانات المعالم
// ---------------------------------------------------------------------------
const LANDMARKS = [
  {
    id: 'giza',
    name: 'أهرامات الجيزة',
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
    id: 'luxor',
    name: 'معبد الأقصر',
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
    shadow: null,
    light: { dir: [-0.30, -0.45, -0.85], color: [1.0, 0.88, 0.72], ambient: 0.50 },
    camera: { target: [0, 3, -18], yaw: 0.10, pitch: 0.20, distance: 86, walk: [0, 40], walkYaw: Math.PI },
    build: buildRedSea
  },
  {
    id: 'cairo',
    name: 'القاهرة الإسلامية',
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
