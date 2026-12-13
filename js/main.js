/* ==========================================================================
   main.js — قلب التطبيق:
   1) بيجهّز WebGL والشيدرز.
   2) بيرسم المشهد كل فريم (60 مرة في الثانية).
   3) بيوصل الكاميرا بالماوس واللمس والكيبورد.
   4) بيبني الواجهة (التبويبات، الكارت، أزرار الوضع).
   ========================================================================== */

const canvas = document.getElementById('scene');
const infoBox = document.getElementById('info');
const tabsBox = document.getElementById('tabs');
const modeButton = document.getElementById('modeBtn');
const resetButton = document.getElementById('resetBtn');
const stickBox = document.getElementById('stick');
const stickKnob = document.getElementById('stickKnob');
const loader = document.getElementById('loader');
const fallback = document.getElementById('fallback');
const veil = document.getElementById('veil');
const compassBox = document.getElementById('compass');
const scaleBar = document.getElementById('scaleBar');
const scaleText = document.getElementById('scaleText');
const tourButton = document.getElementById('tourBtn');
const quickButton = document.getElementById('quickBtn');
const lowButton = document.getElementById('lowBtn');
const timeButton = document.getElementById('timeBtn');
const toastBox = document.getElementById('toast');
const menuButton = document.getElementById('menuBtn');
const menuBox = document.getElementById('menu');
const proofBox = document.getElementById('proof');
const proofFps = document.getElementById('proofFps');
const proofObjects = document.getElementById('proofObjects');
const proofTriangles = document.getElementById('proofTriangles');
const proofCalls = document.getElementById('proofCalls');
const proofMatrix = document.getElementById('proofMatrix');
const compareButton = document.getElementById('compareBtn');
const compareBar = document.getElementById('compareBar');
const compareSelect = document.getElementById('compareSelect');
const pickLabel = document.getElementById('pickLabel');
const tourCaption = document.getElementById('tourCaption');

/* ------------------------------ الشيدرز ------------------------------ */

// شيدر الرؤوس: بيحوّل كل رأس من مكانه في المشهد لموقع على الشاشة
const VERTEX_SHADER = `
attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModel;            // مكان وحجم الجسم
uniform mat3 uNormalMatrix;     // تصحيح اتجاه السطح بعد التكبير
uniform mat4 uViewProjection;   // الكاميرا × المنظور

varying vec3 vNormal;
varying vec3 vWorld;

void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vWorld = world.xyz;
  vNormal = uNormalMatrix * aNormal;
  gl_Position = uViewProjection * world;
}
`;

// شيدر الألوان: إضاءة بسيطة (ambient + diffuse) + ضباب
const FRAGMENT_SHADER = `
precision mediump float;

varying vec3 vNormal;
varying vec3 vWorld;

uniform vec3 uColor;
uniform float uFlat;              // 1 = لون ثابت من غير إضاءة (للظل)
uniform vec3 uLightDirection;
uniform vec3 uLightColor;
uniform float uAmbient;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uCameraPosition;

void main() {
  vec3 normal = normalize(vNormal);
  // الضوء جاي في اتجاه uLightDirection، فالسطح اللي بيبص عكسه بياخد نور أكتر
  float diffuse = max(dot(normal, -uLightDirection), 0.0);
  vec3 lit = uColor * (uAmbient + diffuse * uLightColor);
  vec3 color = mix(lit, uColor, uFlat);
  // ضباب: كل ما الجسم يبعد عن الكاميرا لونه يقرب من لون الأفق
  float distance = length(uCameraPosition - vWorld);
  float fog = clamp((distance - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  gl_FragColor = vec4(mix(color, uFogColor, fog), 1.0);
}
`;

// شيدر المياه: بيحرّك الرؤوس بموجتين (sin) وبيحسب ميل السطح من المشتقة
const WATER_VERTEX_SHADER = `
attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform float uTime;
uniform float uWaveScale;       // 1 = بحر مفتوح، أقل = ميه ضحلة زي بحيرات الملح

varying vec3 vNormal;
varying vec3 vWorld;
varying float vHeight;

void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);

  // موجتين باتجاهين مختلفين، والوقت بيزوّد الطور فتبان متحركة
  float wave1 = sin(world.x * 0.22 + uTime * 0.9) * 0.5 * uWaveScale;
  float wave2 = sin(world.z * 0.16 - uTime * 0.7) * 0.4 * uWaveScale;
  world.y += wave1 + wave2;

  // ميل السطح = مشتقة الموجة بالنسبة للمكان
  float slopeX = cos(world.x * 0.22 + uTime * 0.9) * 0.22 * 0.5 * uWaveScale;
  float slopeZ = cos(world.z * 0.16 - uTime * 0.7) * 0.16 * 0.4 * uWaveScale;
  vNormal = normalize(vec3(-slopeX, 1.0, -slopeZ));

  vWorld = world.xyz;
  vHeight = wave1 + wave2;
  gl_Position = uViewProjection * world;
}
`;

const WATER_FRAGMENT_SHADER = `
precision mediump float;

varying vec3 vNormal;
varying vec3 vWorld;
varying float vHeight;

uniform vec3 uDeepColor;
uniform vec3 uShallowColor;
uniform vec3 uLightDirection;
uniform vec3 uLightColor;
uniform vec3 uCameraPosition;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;

void main() {
  vec3 normal = normalize(vNormal);
  float diffuse = max(dot(normal, -uLightDirection), 0.0);

  // اللون بيتغير مع ارتفاع الموجة: العالي فاتح والواطي غامق
  float mixAmount = clamp(vHeight * 0.9 + 0.5, 0.0, 1.0);
  vec3 color = mix(uDeepColor, uShallowColor, mixAmount);
  color *= 0.72 + diffuse * 0.5;

  // لمعة الشمس: أقوى لما اتجاه الانعكاس يبقى قريب من اتجاه الكاميرا
  vec3 viewDirection = normalize(uCameraPosition - vWorld);
  vec3 halfDirection = normalize(viewDirection - uLightDirection);
  float specular = pow(max(dot(normal, halfDirection), 0.0), 40.0);
  color += specular * 0.55;

  /* انعكاس الشمس على الميه (٢٥٦): بنعكس شعاع النظر على سطح الموجة، ولو
     الشعاع العاكس رايح ناحية الشمس يبقى ده مكان اللمعة. الأس ٩٠ بيدي
     مسار ضيق زي اللي بنشوفه على البحر، والأس ١٢ بيدي هالة أوسع حواليه. */
  vec3 reflected = reflect(-viewDirection, normal);
  float sunAlign = max(dot(reflected, -uLightDirection), 0.0);
  color += uLightColor * (pow(sunAlign, 90.0) * 1.3 + pow(sunAlign, 12.0) * 0.16);

  float distance = length(uCameraPosition - vWorld);
  float fog = clamp((distance - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  gl_FragColor = vec4(mix(color, uFogColor, fog), 1.0);
}
`;

// شيدر السماء: مستطيل بيغطي الشاشة، وكل بكسل بيحسب شعاعه في العالم
// عشان التدرج والشمس والنجوم يتحركوا مع الكاميرا مش مع الشاشة.
const SKY_VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vNdc;

void main() {
  vNdc = aPosition;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const SKY_FRAGMENT_SHADER = `
precision mediump float;

varying vec2 vNdc;

uniform vec3 uTopColor;
uniform vec3 uBottomColor;
uniform vec3 uSunColor;
uniform vec3 uSunDirection;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uFovTan;
uniform float uAspect;
uniform float uNight;
uniform float uTime;

// دالة عشوائية صغيرة: نفس المدخل بيدي نفس الرقم، عشان النجوم تبقى ثابتة.
// بنستخدم ٣ معاملات مختلفة عشان النجوم تتنثر ومتصفش في خطوط قطرية.
float starHash(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

void main() {
  // شعاع الكاميرا عبر البكسل = قدام + يمين × x + فوق × y
  vec3 dir = normalize(uForward
    + uRight * (vNdc.x * uFovTan * uAspect)
    + uUp * (vNdc.y * uFovTan));

  // التدرج بيتبع ارتفاع الشعاع فوق الأفق
  float height = clamp(dir.y * 6.0 + 0.02, 0.0, 1.0);
  vec3 color = mix(uBottomColor, uTopColor, height);

  // قرص الشمس وتوهجها حولين المكان اللي هي فيه
  float sunAmount = max(dot(dir, uSunDirection), 0.0);
  color += uSunColor * pow(sunAmount, 220.0) * 1.5;
  color += uSunColor * pow(sunAmount, 10.0) * 0.20;

  // نجوم بالليل: شبكة في السما، وأي خلية رقمها قريب من ١ تبقى نجمة
  if (uNight > 0.02) {
    /* النجوم بتلف ببطء مع الوقت (٤٤٤): بنلف اتجاه الشعاع حوالين المحور
       الرأسي بمقدار صغير، فالشبكة كلها بتزحف زي السما الحقيقية. */
    float spin = uTime * 0.004;
    vec3 spun = vec3(
      dir.x * cos(spin) - dir.z * sin(spin),
      dir.y,
      dir.x * sin(spin) + dir.z * cos(spin)
    );
    vec3 cell = floor(spun * 260.0);
    float star = step(0.994, starHash(cell));
    float fade = smoothstep(0.0, 0.35, uNight) * smoothstep(0.02, 0.30, dir.y);
    color += vec3(star * fade);
  }

  gl_FragColor = vec4(color, 1.0);
}
`;

/* ------------------------------ الحالة ------------------------------ */

const gl = canvas.getContext('webgl', { antialias: true });

const camera = createCamera();
const state = {
  landmark: LANDMARKS[0],
  world: null,
  hour: 12,             // الساعة اللي بنحسب عليها الإضاءة
  hourMode: 'auto',     // auto = ساعة الزائر، أو وقت ثابت من زرار الوقت
  manualHour: 12,
  timeIndex: 0,
  tourMode: null,       // 'tour' جولة، 'quick' زيارة سريعة
  tourClock: 0,
  lowAngle: false,
  proof: false,          // وضع الإثبات: بيوري أرقام الأداء على الشاشة
  drawCalls: 0,
  triangles: 0,
  frames: 0,
  fpsClock: 0,
  fps: 0,
  fov: Math.PI / 3,
  viewProjection: null,   // آخر مصفوفة كاميرا، بنستخدمها في تحديد الأجسام بالضغط
  compareId: null,        // المكان التاني في وضع المقارنة
  compareWorld: null,
  quality: { shadows: true, water: true, detail: 'high' }   // جودة الرسم من الخيارات
};

// أسماء بسيطة لكل شكل، عشان لما الزائر يضغط على جسم نعرف نقول له إيه
const MESH_NAMES = {
  box: 'مبنى', pyramid: 'هرم', column: 'عمود', cone: 'قمة',
  sphere: 'قبة', tower: 'صرح', obelisk: 'مسلة', water: 'مياه', ground: 'أرض'
};

const keys = {};
const stick = { x: 0, y: 0 };
let skyProgram = null;
let mainProgram = null;
let waterProgram = null;
let mainUniforms = null;
let waterUniforms = null;
let skyUniforms = null;
let skyBuffer = null;
let lastTime = 0;

/* ------------------------------ التجهيز ------------------------------ */

function setupWebGL() {
  mainProgram = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
  /* شيدر المياه غالي في التجهيز، و٧ مشاهد من ٨ مالهاش مياه.
     فبنجهّزه أول مرة نشوف فيها مياه بدل ما ندفع تمنه في كل مشهد (٢٨٤). */
  skyProgram = createProgram(gl, SKY_VERTEX_SHADER, SKY_FRAGMENT_SHADER);

  mainUniforms = getUniforms(gl, mainProgram, [
    'uModel', 'uNormalMatrix', 'uViewProjection', 'uColor', 'uFlat',
    'uLightDirection', 'uLightColor', 'uAmbient',
    'uFogColor', 'uFogNear', 'uFogFar', 'uCameraPosition'
  ]);



  skyUniforms = getUniforms(gl, skyProgram, [
    'uTopColor', 'uBottomColor', 'uSunColor', 'uSunDirection',
    'uRight', 'uUp', 'uForward', 'uFovTan', 'uAspect', 'uNight', 'uTime'
  ]);

  // كل شكل بيترفع على الكارت مرة واحدة وبيتخزن جوه نفسه
  Object.keys(MESHES).forEach(function (name) {
    MESHES[name].buffer = createMeshBuffer(gl, MESHES[name]);
  });

  // مستطيل السماء: مثلثين بيغطوا الشاشة كلها
  skyBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, skyBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1, 1, -1, 1, 1,
    -1, -1, 1, 1, -1, 1
  ]), gl.STATIC_DRAW);

  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 1);
}

/* كاش المشاهد (١٠٩): بناء المشهد شغل حسابي، فبنحفظه أول مرة
   ونرجّعه تاني لو رجعنا لنفس المكان، وبنبني المشهد اللي بعده في وقت فراغ. */
const worldCache = new Map();


/* دمج الأشكال الثابتة (٦٩): بدل ما نرسم كل صندوق وعمود بنداء رسم لوحده،
   بنجمّع كل الأجسام اللي ليها نفس الشكل ونفس اللون في جسم واحد،
   فعدد نداءات الرسم بيقل والمشهد بيفضل زي ما هو بالظبط. */
function mergeStatic(world) {
  const groups = new Map();

  world.objects.forEach(function (object) {
    // الفوانيس بتترسم مرتين (عادي + منوّر)، فبنسيبها لوحدها
    if (object.glow || object.drift) {
      return;
    }
    const key = object.mesh.count + '|' + object.color.join(',') + '|' + (object.noShadow ? 1 : 0);
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(object);
  });

  const merged = [];
  const kept = world.objects.filter(function (object) {
    return object.glow || object.drift;
  });

  groups.forEach(function (list) {
    if (list.length < 4) {
      merged.push.apply(merged, list);
      return;
    }
    const mesh = list[0].mesh;
    const perVertex = 6;
    const out = new Float32Array(mesh.data.length * list.length);
    let offset = 0;

    list.forEach(function (object) {
      const matrix = object.model;
      const normal = mat3NormalFromMat4(matrix);
      for (let i = 0; i < mesh.data.length; i += perVertex) {
        const x = mesh.data[i];
        const y = mesh.data[i + 1];
        const z = mesh.data[i + 2];
        out[offset++] = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
        out[offset++] = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
        out[offset++] = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
        const nx = mesh.data[i + 3];
        const ny = mesh.data[i + 4];
        const nz = mesh.data[i + 5];
        let tx = normal[0] * nx + normal[3] * ny + normal[6] * nz;
        let ty = normal[1] * nx + normal[4] * ny + normal[7] * nz;
        let tz = normal[2] * nx + normal[5] * ny + normal[8] * nz;
        const length = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
        out[offset++] = tx / length;
        out[offset++] = ty / length;
        out[offset++] = tz / length;
      }
    });

    const mergedMesh = { data: out, count: out.length / perVertex };
    mergedMesh.buffer = createMeshBuffer(gl, mergedMesh);
    merged.push({
      mesh: mergedMesh,
      color: list[0].color,
      model: mat4Identity(),
      noShadow: list[0].noShadow,
      merged: true
    });
  });

  world.objects = merged.concat(kept);
  world.mergedGroups = groups.size;
}

function worldFor(landmark) {
  if (worldCache.has(landmark.id)) {
    return worldCache.get(landmark.id);
  }
  const world = createWorld();
  landmark.build(world);
  mergeStatic(world);
  addClouds(world);
  if (landmark.birds) {
    addBirds(world);
  }

  // فوانيس للوضع الليلي: لو المشهد ملوش فوانيس بنحط اتنين جنب الهدف
  const hasLantern = world.objects.some(function (object) {
    return object.glow;
  });
  if (!hasLantern) {
    const spot = landmark.camera.target;
    addLantern(world, spot[0] - 9, 3.4, spot[2] + 12);
    addLantern(world, spot[0] + 9, 3.4, spot[2] + 12);
  }

  worldCache.set(landmark.id, world);
  return world;
}

/* تحميل مسبق في الخلفية: بنجهّز المشهد اللي بعده بعد ما الصفحة تهدى. */
function prefetchNextScene(landmark) {
  const index = LANDMARKS.indexOf(landmark);
  const next = LANDMARKS[(index + 1) % LANDMARKS.length];
  const idle = window.requestIdleCallback || function (callback) {
    setTimeout(callback, 1200);
  };
  idle(function () {
    worldFor(next);
  });
}

// بنبني المشهد: الجيومترى + الكاميرا + التبويبات + الكارت
function buildScene(landmark) {
  const world = worldFor(landmark);

  state.landmark = landmark;
  state.world = world;
  state.lowAngle = false;
  lowButton.setAttribute('aria-pressed', 'false');

  resetCamera(camera, landmark.camera);
  renderTabs();
  renderInfo();
  document.title = landmarkName(landmark) + ' · مصر ٣٦٠';

  if (location.hash !== '#' + landmark.id) {
    history.replaceState(null, '', '#' + landmark.id);
  }

  prefetchNextScene(landmark);

  // بنفتكر آخر مكان، عشان الزائر يرجع يفتح عليه المرة الجاية
  try {
    localStorage.setItem('misr360.lastPlace', landmark.id);
  } catch (error) {
    // التخزين ممكن يكون مقفول في التصفح الخاص، ومش مشكلة
  }
}

/* فتح مكان. لو fade موجود، بنغطي الشاشة بستارة ونبدّل المشهد في النص،
   فالانتقال يبان ناعم بدل قطع مفاجئ. */
function loadLandmark(id, options) {
  /* تسجيل الزيارة (٣٦٩): كل مشهد بيفتح بيتحفظ في قايمة الزيارات. */
  if (typeof markVisited === 'function') {
    markVisited(id);
    if (typeof updateVisitedCount === 'function') {
      updateVisitedCount();
    }
  }
  const landmark = findLandmark(id) || LANDMARKS[0];
  if (!(options && options.fade)) {
    buildScene(landmark);
    return;
  }
  veil.classList.add('is-on');
  setTimeout(function () {
    buildScene(landmark);
    veil.classList.remove('is-on');
  }, 300);
}

/* ------------------------------ الرسم ------------------------------ */

function resizeCanvas() {
  /* سقف كثافة البكسل (٤٠٣، ٤١١): على الموبايل بنقفل السقف عند ١٫٥
     عشان الشاشات عالية الكثافة ما تستهلكش المعالج في بكسل مش باين. */
  const maxRatio = window.innerWidth < 700 ? 1.5 : 2;
  const ratio = Math.min(window.devicePixelRatio || 1, maxRatio);
  const width = Math.floor(canvas.clientWidth * ratio);
  const height = Math.floor(canvas.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
}

// أساس الكاميرا: قدام ويمين وفوق. بنستخدمه في شيدر السماء عشان كل بكسل
// يعرف شعاعه في العالم.
function cameraBasis() {
  const forward = vecNormalize(vecSubtract(camera.target, camera.eye));
  const right = vecNormalize(vecCross(forward, [0, 1, 0]));
  const up = vecCross(right, forward);
  return { forward: forward, right: right, up: up };
}

function drawSky(lighting, basis, aspect, seconds) {
  gl.useProgram(skyProgram);
  const position = gl.getAttribLocation(skyProgram, 'aPosition');
  gl.bindBuffer(gl.ARRAY_BUFFER, skyBuffer);
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.uniform3fv(skyUniforms.uTopColor, lighting.skyTop);
  gl.uniform3fv(skyUniforms.uBottomColor, lighting.skyBottom);
  gl.uniform3fv(skyUniforms.uSunColor, lighting.color);
  gl.uniform3fv(skyUniforms.uSunDirection, lighting.sun);
  gl.uniform3fv(skyUniforms.uRight, basis.right);
  gl.uniform3fv(skyUniforms.uUp, basis.up);
  gl.uniform3fv(skyUniforms.uForward, basis.forward);
  gl.uniform1f(skyUniforms.uTime, seconds || 0);
  gl.uniform1f(skyUniforms.uFovTan, Math.tan(state.fov / 2));
  gl.uniform1f(skyUniforms.uAspect, aspect);
  gl.uniform1f(skyUniforms.uNight, lighting.night);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}

/* مصفوفة الظل: بنسقط كل نقطة على الأرض (y = 0) في اتجاه الضوء.
   الشعاع اللي بيطلع من النقطة p في اتجاه L بيقابل الأرض عند t = -p.y / L.y،
   فالنقطة الجديدة: x' = x - p.y * L.x / L.y  و  z' = z - p.y * L.z / L.y.
   ده إسقاط هندسي (planar projection) مش ظل حقيقي بحسابات ضوء ناعمة. */
function shadowMatrix(lightDirection) {
  const lx = lightDirection[0] / lightDirection[1];
  const lz = lightDirection[2] / lightDirection[1];
  return new Float32Array([
    1, 0, 0, 0,
    -lx, 0, -lz, 0,
    0, 0, 1, 0,
    0, 0.06, 0, 1
  ]);
}

function drawObjects(landmark, world, viewProjection, lighting) {
  gl.useProgram(mainProgram);
  gl.uniformMatrix4fv(mainUniforms.uViewProjection, false, viewProjection);
  gl.uniform3fv(mainUniforms.uLightDirection, lighting.dir);
  gl.uniform3fv(mainUniforms.uLightColor, lighting.color);
  gl.uniform1f(mainUniforms.uAmbient, lighting.ambient);
  gl.uniform3fv(mainUniforms.uFogColor, lighting.fog);
  gl.uniform1f(mainUniforms.uFogNear, landmark.fog.near);
  /* ضباب متحرك خفيف (٤٤٣): مدى الضباب بيتنفس شوية مع الوقت. */
  const fogBreath = Math.sin(sceneSeconds * 0.15) * 12;
  gl.uniform1f(mainUniforms.uFogFar, landmark.fog.far + fogBreath);
  gl.uniform3fv(mainUniforms.uCameraPosition, camera.eye);

  const shadow = shadowMatrix(lighting.dir);

  world.objects.forEach(function (object) {
    if (object.mesh === MESHES.water) {
      return;   // المياه بترسم ببرنامج تاني
    }
    bindAttributes(gl, mainProgram, object.mesh.buffer);

    // الأول الظل: نفس الجسم مسقوط على الأرض بلون غامق
    if (state.quality.shadows && landmark.shadow && !object.noShadow) {
      gl.uniformMatrix4fv(mainUniforms.uModel, false, mat4Multiply(shadow, object.model));
      gl.uniform3fv(mainUniforms.uColor, landmark.shadow);
      gl.uniform1f(mainUniforms.uFlat, 1);
      gl.drawArrays(gl.TRIANGLES, 0, object.mesh.buffer.count);
    }

    // بعدين الجسم نفسه، بإضاءته الطبيعية
    gl.uniformMatrix4fv(mainUniforms.uModel, false, object.model);
    gl.uniformMatrix3fv(mainUniforms.uNormalMatrix, false, mat3NormalFromMat4(object.model));
    gl.uniform3fv(mainUniforms.uColor, object.color);
    gl.uniform1f(mainUniforms.uFlat, 0);
    gl.drawArrays(gl.TRIANGLES, 0, object.mesh.buffer.count);
    state.drawCalls++;
    state.triangles += object.mesh.buffer.count / 3;

    // الفوانيس بالليل: بنرسمها من غير إضاءة وبلون أقوى، فتبان منوّرة
    if (object.glow && lighting.night > 0.25) {
      const bright = object.color.map(function (channel) {
        return Math.min(1, channel * (1 + lighting.night * 1.2));
      });
      gl.uniform3fv(mainUniforms.uColor, bright);
      gl.uniform1f(mainUniforms.uFlat, 1);
      gl.drawArrays(gl.TRIANGLES, 0, object.mesh.buffer.count);
      state.drawCalls++;
      state.triangles += object.mesh.buffer.count / 3;
    }
  });
}

function setupWater() {
  if (waterProgram) {
    return;
  }
  waterProgram = createProgram(gl, WATER_VERTEX_SHADER, WATER_FRAGMENT_SHADER);
  waterUniforms = getUniforms(gl, waterProgram, [
    'uModel', 'uViewProjection', 'uTime', 'uWaveScale', 'uDeepColor', 'uShallowColor',
    'uLightDirection', 'uLightColor', 'uCameraPosition', 'uFogColor', 'uFogNear', 'uFogFar'
  ]);
}

function drawWater(landmark, world, viewProjection, seconds, lighting) {
  if (!world.water) {
    return;
  }
  setupWater();
  gl.useProgram(waterProgram);
  gl.uniformMatrix4fv(waterUniforms.uViewProjection, false, viewProjection);
  // في وضع توفير الطاقة بنجمّد الموج (الوقت ثابت = مياه ساكنة)
  const stillWater = state.lowPower || !state.quality.water;
  gl.uniform1f(waterUniforms.uTime, stillWater ? 0 : seconds);
  // كل مشهد بيقدر يحدد لون مياهه وقوة الموج بتاعته
  const water = landmark.water || {};
  // بالليل الميه بتغمق مع ضوء القمر بدل ما تفضل بنفس لون النهار
  const dim = 0.3 + 0.7 * (1 - lighting.night);
  const deep = (water.deep || [0.03, 0.22, 0.34]).map(function (channel) { return channel * dim; });
  const shallow = (water.shallow || [0.12, 0.62, 0.66]).map(function (channel) { return channel * dim; });
  gl.uniform3fv(waterUniforms.uDeepColor, deep);
  gl.uniform3fv(waterUniforms.uShallowColor, shallow);
  gl.uniform1f(waterUniforms.uWaveScale, state.quality.water ? (water.waves === undefined ? 1 : water.waves) : 0);
  gl.uniform3fv(waterUniforms.uLightDirection, lighting.dir);
  gl.uniform3fv(waterUniforms.uLightColor, lighting.color);
  gl.uniform3fv(waterUniforms.uCameraPosition, camera.eye);
  gl.uniform3fv(waterUniforms.uFogColor, lighting.fog);
  gl.uniform1f(waterUniforms.uFogNear, landmark.fog.near);
  gl.uniform1f(waterUniforms.uFogFar, landmark.fog.far);

  world.objects.forEach(function (object) {
    if (object.mesh !== MESHES.water) {
      return;
    }
    bindAttributes(gl, waterProgram, object.mesh.buffer);
    gl.uniformMatrix4fv(waterUniforms.uModel, false, object.model);
    gl.drawArrays(gl.TRIANGLES, 0, object.mesh.buffer.count);
    state.drawCalls++;
    state.triangles += object.mesh.buffer.count / 3;
  });
}

/* حركة السحاب والطيور (٢٥٤، ٢٥٥): بنزحزح الجسم أفقياً، ولما يخرج من
   حدود المشهد بنرجّعه للناحية التانية عشان الحركة تفضل مستمرة. */
function driftObjects(world, delta) {
  world.objects.forEach(function (object) {
    if (!object.drift) {
      return;
    }
    object.drift.offset += object.drift.speed * delta;
    if (object.drift.offset > object.drift.span) {
      object.drift.offset -= object.drift.span * 2;
    }
    object.model = mat4Multiply(mat4Translate(object.drift.offset, 0, 0), object.home);
  });
}

let slowFrames = 0;

function watchFrameRate(delta) {
  if (!state.quality.shadows || delta <= 0) {
    return;
  }
  const fps = 1 / delta;
  slowFrames = fps < 25 ? slowFrames + delta : 0;
  if (slowFrames > 2) {
    state.quality.shadows = false;
    slowFrames = 0;
    showToast('الأداء بقى تقيل، فطفّينا الظل عشان الحركة تفضل سلسة.');
  }
}

let sceneSeconds = 0;

function draw(seconds) {
  sceneSeconds = seconds || 0;
  resizeCanvas();
  const landmark = state.landmark;
  const aspect = canvas.width / Math.max(1, canvas.height);

  /* على الموبايل بالطول الشاشة ضيقة، فلو استخدمنا نفس زاوية الرؤية
     المشهد بيتقص من الجنب. بنحسب زاوية الرؤية الأفقي (horizontal)،
     ولو بقت أقل من 50 درجة بنوسّع الرأسي لحد ما ترجع 50. */
  function fovFor(ratio) {
    const horizontal = 2 * Math.atan(Math.tan(camera.fov / 2) * ratio);
    return horizontal < 0.87 ? 2 * Math.atan(Math.tan(0.435) / ratio) : camera.fov;
  }

  const fov = fovFor(aspect);
  state.fov = fov;
  /* مشاهد ليها وقت ثابت (زي الأقصر بالليل، ٢٥٠): بنستخدم ساعتهم
     بدل ساعة الزائر عشان الإضاءة تفضل زي ما المفروض. */
  const sceneHour = landmark.alwaysNight ? 21.5 : state.hour;
  const lighting = lightingFor(landmark, sceneHour);
  /* تباين المشهد (٤٦٠): في وضع التباين العالي بنرفع الإضاءة المحيطة
     عشان تفاصيل المشهد تبان أوضح. */
  if (document.body.classList.contains('high-contrast')) {
    lighting.ambient = Math.min(1, lighting.ambient + 0.22);
  }
  const basis = cameraBasis();

  state.drawCalls = 0;
  state.triangles = 0;
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // وضع المقارنة: نفس الكاميرا بترسم مشهدين، كل واحد في نص الشاشة
  if (state.compareId && state.compareWorld) {
    const half = Math.floor(canvas.width / 2);
    const halfAspect = half / Math.max(1, canvas.height);
    const halfFov = fovFor(halfAspect);
    const halfProjection = mat4Perspective(halfFov, halfAspect, 0.1, 500);
    const halfView = mat4Multiply(halfProjection, cameraView(camera));

    const other = findLandmark(state.compareId);
    const otherLighting = lightingFor(other, other.alwaysNight ? 21.5 : state.hour);

    drawHalf(0, half, landmark, state.world, halfView, lighting, basis, halfAspect, seconds);
    drawHalf(half, canvas.width - half, other, state.compareWorld, halfView, otherLighting, basis, halfAspect, seconds);
    state.viewProjection = halfView;
    return;
  }

  const projection = mat4Perspective(fov, aspect, 0.1, 500);
  const viewProjection = mat4Multiply(projection, cameraView(camera));
  state.viewProjection = viewProjection;

  gl.viewport(0, 0, canvas.width, canvas.height);

  // السماء الأول، من غير اختبار عمق عشان تغطي الشاشة كلها
  gl.disable(gl.DEPTH_TEST);
  gl.depthMask(false);
  drawSky(lighting, basis, aspect, seconds);
  gl.depthMask(true);
  gl.enable(gl.DEPTH_TEST);

  drawObjects(landmark, state.world, viewProjection, lighting);
  drawWater(landmark, state.world, viewProjection, seconds, lighting);
}

// نص الشاشة الواحد: سماء + أجسام + مياه، في منطقة محددة من الكانفس
function drawHalf(x, width, landmark, world, viewProjection, lighting, basis, aspect, seconds) {
  gl.viewport(x, 0, width, canvas.height);
  gl.disable(gl.DEPTH_TEST);
  gl.depthMask(false);
  drawSky(lighting, basis, aspect, seconds);
  gl.depthMask(true);
  gl.enable(gl.DEPTH_TEST);
  drawObjects(landmark, world, viewProjection, lighting);
  drawWater(landmark, world, viewProjection, seconds, lighting);
}

/* ------------------------------ الحلقة ------------------------------ */

/* سقف للإطارات (٧٤): بنرسم ٦٠ إطار في التانية كحد أقصى حتى لو الشاشة ١٢٠،
   عشان البطارية ما تتصرفش على رسم مش باين. */
let lastDrawAt = 0;

function frame(now) {
  const seconds = now / 1000;
  const delta = lastTime ? Math.min(0.05, seconds - lastTime) : 0;
  lastTime = seconds;

  /* التاب في الخلفية (٧٣): بنوقف الرسم والحركة خالص،
     ولما نرجع بنصفّر الوقت عشان ما يحصلش نقلة كبيرة. */
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }

  const frameMinMs = state.lowPower ? 1000 / 30 : 1000 / 60;
  if (now - lastDrawAt < frameMinMs - 1) {
    requestAnimationFrame(frame);
    return;
  }
  lastDrawAt = now;

  updateHour();
  updateMovement(delta);
  updateTour(delta);
  if (state.world) {
    driftObjects(state.world, delta);
  }
  draw(seconds);
  updateCompass();
  updateScale();
  updateProof(delta);

  /* إيقاف الظل تلقائيًا (٤٠٦): لو المعدل نزل تحت ٢٥ إطار لمدة ٢ ثانية
     بنطفي الظل ونقول للزائر، بدل ما الموقع يبقى تقيل عليه. */
  watchFrameRate(delta);

  requestAnimationFrame(frame);
}

// الساعة اللي بنحسب عليها: ساعة الزائر الحقيقية، أو وقت ثابت لو اختار وقت
function updateHour() {
  state.hour = state.hourMode === 'auto' ? localHour() : state.manualHour;
}

/* الجولة التلقائية والزيارة السريعة:
   - tour: بيلف حوالين كل الأماكن لوحده.
   - quick: ٣٠ ثانية على أهم مكان، بكاميرا بتلف أسرع. */
function updateTour(delta) {
  if (!state.tourMode) {
    return;
  }
  state.tourClock += delta;
  camera.orbit.yaw += delta * (state.tourMode === 'quick' ? 0.42 : 0.16);
  updateCamera(camera);

  /* جولة موجّهة بشرح مكتوب (٢٦١): الكاميرا بتلف، وكل ~٤٫٥ ثانية
     بتظهر جملة من وصف المكان، فالزائر بيقرا وهو بيتفرج. */
  const lines = [landmarkTagline(state.landmark), landmarkDescription(state.landmark)];
  const index = Math.floor(state.tourClock / 4.5) % lines.length;
  tourCaption.textContent = lines[index] || '';
  tourCaption.hidden = false;

  if (state.tourMode === 'quick' && state.tourClock > 30) {
    stopTour();
    showToast('خلصت الزيارة السريعة. جرّب باقي الأماكن من التبويبات فوق.');
    return;
  }
  if (state.tourMode === 'tour' && state.tourClock > 11) {
    state.tourClock = 0;
    const index = LANDMARKS.findIndex(function (landmark) {
      return landmark.id === state.landmark.id;
    });
    loadLandmark(LANDMARKS[(index + 1) % LANDMARKS.length].id, { fade: true });
  }
}

function startTour(mode) {
  state.tourMode = mode;
  state.tourClock = 0;
  if (mode === 'quick') {
    loadLandmark('giza', { fade: true });
    showToast('زيارة سريعة ٣٠ ثانية: بنلف حوالين الأهرامات.');
  } else {
    showToast('جولة تلقائية بين الأماكن. أي لمسة بتوقفها.');
  }
  tourButton.setAttribute('aria-pressed', mode === 'tour' ? 'true' : 'false');
}

function stopTour() {
  state.tourMode = null;
  state.tourClock = 0;
  tourButton.setAttribute('aria-pressed', 'false');
  tourCaption.hidden = true;
}

// البوصلة: بيلف عكس الكاميرا، فسهم الشمال بيفضل في اتجاه الشمال الحقيقي
function updateCompass() {
  const yaw = camera.mode === 'orbit' ? camera.orbit.yaw : camera.walk.yaw;
  compassBox.style.transform = 'rotate(' + (yaw * 180 / Math.PI) + 'deg)';
  updateHere();
}

/* مؤشر «أنت هنا» (٢٦٢): في وضع المشي بنقول للزائر هو بعيد قد إيه
   عن قلب المكان، عشان ما يتوهش وهو بيمشي. */
function updateHere() {
  const pill = document.getElementById('herePill');
  const dist = document.getElementById('hereDist');
  if (!pill || !dist) {
    return;
  }
  if (camera.mode !== 'walk' || !state.landmark) {
    pill.hidden = true;
    return;
  }
  const target = state.landmark.camera.target;
  const dx = camera.eye[0] - target[0];
  const dz = camera.eye[2] - target[2];
  const meters = Math.round(Math.sqrt(dx * dx + dz * dz));
  pill.hidden = false;
  dist.textContent = arabicNumber(meters) + ' م من قلب المكان';
}

/* مقياس الرسم: بنحسب كام متر بيمثله البكسل عند مسافة الهدف،
   وبعدين نختار أقرب رقم مدور ونرسم شريط بالمقاس ده. */
function updateScale() {
  const distance = camera.mode === 'orbit' ? camera.orbit.distance : 34;
  const metersPerPixel = (2 * Math.tan(state.fov / 2) * distance) / Math.max(1, canvas.clientHeight);
  const wanted = 90 * metersPerPixel;
  const steps = [5, 10, 25, 50, 100, 200, 500];
  let chosen = steps[0];
  for (let i = 0; i < steps.length; i++) {
    if (steps[i] <= wanted) {
      chosen = steps[i];
    }
  }
  scaleBar.style.width = Math.round(chosen / metersPerPixel) + 'px';
  scaleText.textContent = arabicNumber(chosen) + ' م';
}

/* وضع الإثبات: بيحسب الإطارات في الثانية ويوري عدد الأجسام والمثلثات
   ونداءات الرسم، وكمان مصفوفة الكاميرا — مفيد في العرض والدفاع. */
function updateProof(delta) {
  if (!state.proof) {
    return;
  }
  state.frames++;
  state.fpsClock += delta;
  if (state.fpsClock >= 0.5) {
    state.fps = Math.round(state.frames / state.fpsClock);
    state.frames = 0;
    state.fpsClock = 0;
    proofFps.textContent = arabicNumber(state.fps);
    proofObjects.textContent = arabicNumber(state.world ? state.world.objects.length : 0);
    proofTriangles.textContent = arabicNumber(Math.round(state.triangles));
    proofCalls.textContent = arabicNumber(state.drawCalls);
    const view = cameraView(camera);
    proofMatrix.textContent = view.slice(0, 12).map(function (value) {
      return value.toFixed(2);
    }).join(' ');
  }
}

// قايمة الخيارات: ملء الشاشة، وضع التصوير، تباين عالي، وضع الإثبات، مسح البيانات
function setupMenu() {
  menuButton.addEventListener('click', function () {
    const open = menuBox.hidden;
    menuBox.hidden = !open;
    menuButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* كيبورد (٨٥ + ٩٢): الأرقام ١–٨ بتنقل بين المعالم،
     وحرف T بيشغّل ويوقف الجولة التلقائية، وEsc بيقفل. */
  document.addEventListener('keydown', function (event) {
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
      return;
    }
    const index = Number(event.key) - 1;
    if (index >= 0 && index < LANDMARKS.length) {
      loadLandmark(LANDMARKS[index].id);
    }
    if (event.key === 't' || event.key === 'T') {
      startTour(state.tourMode === 'tour' ? null : 'tour');
    }
    /* وضع العرض (٢٦٥): حرف F بيخفي كل الواجهة للعرض على شاشة كبيرة. */
    if (event.key === 'f' || event.key === 'F') {
      const on = document.body.classList.toggle('presentation-mode');
      showToast(on ? 'وضع العرض: الواجهة اتخفت. اضغط F أو Esc للرجوع.' : 'رجعت الواجهة.');
    }
    if (event.key === 'Escape' && document.body.classList.contains('presentation-mode')) {
      document.body.classList.remove('presentation-mode');
    }
    if (event.key === 'Escape' && document.body.classList.contains('photo-mode')) {
      document.body.classList.remove('photo-mode');
      showToast('رجعت الواجهة.');
    }
    if (event.key === 'Escape') {
      closeVideo();
    }
    if (event.key === 'Escape' && !menuBox.hidden) {
      menuBox.hidden = true;
      menuButton.setAttribute('aria-expanded', 'false');
    }
  });

  menuBox.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-act]');
    if (!button) {
      return;
    }
    const action = button.dataset.act;

    if (action === 'video') {
      openVideo();
      return;
    }

    if (action === 'fullscreen') {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen();
      }
    }

    if (action === 'photo') {
      const on = document.body.classList.toggle('photo-mode');
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      showToast(on ? 'وضع التصوير شغال. دوس Esc أو افتح الخيارات تاني عشان ترجع.' : 'رجعت الواجهة.');
    }

    if (action === 'lang') {
      applyLanguage(i18nState.lang === 'en' ? 'ar' : 'en');
    }

    if (action === 'top') {
      /* «من فوق» (٤٥٤): بنرفع الكاميرا فوق الهدف وتبص لتحت. */
      camera.orbit.pitch = 1.35;
      updateCamera(camera);
      showToast('الكاميرا بقت من فوق.');
    }

    if (action === 'night') {
      /* تبديل ليل/نهار (٤٤١): بنثبت الساعة على ٢١:٣٠ أو نرجّعها تلقائي. */
      const isNight = state.hourMode !== 'auto' && state.manualHour >= 19;
      state.hourMode = isNight ? 'auto' : 'manual';
      state.manualHour = 21.5;
      button.setAttribute('aria-pressed', isNight ? 'false' : 'true');
      showToast(isNight ? 'رجعت لساعة الجهاز.' : 'ثبّتنا المشهد على الليل.');
    }

    if (action === 'motion') {
      /* إيقاف الحركة (٤٧١): بيوقف الانتقالات والحركات في الواجهة،
         وبيتحفظ عشان يفضل شغال في الزيارة اللي بعدها. */
      const off = document.body.classList.toggle('reduce-motion');
      button.setAttribute('aria-pressed', off ? 'true' : 'false');
      try {
        localStorage.setItem('misr360.motion', off ? 'off' : 'on');
      } catch (error) {
        // التخزين ممكن يكون مقفول
      }
      showToast(off ? 'الحركة اتوقفت.' : 'الحركة رجعت.');
    }

    if (action === 'register') {
      applyRegister(i18nState.register === 'fusha' ? 'ammeya' : 'fusha');
    }

    if (action === 'contrast') {
      const on = document.body.classList.toggle('high-contrast');
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      try {
        localStorage.setItem('misr360.contrast', on ? '1' : '0');
      } catch (error) {
        // التخزين ممكن يكون مقفول
      }
      showToast(on ? 'ألوان عالية التباين.' : 'رجعنا الألوان الأساسية.');
    }

    if (action === 'text') {
      const big = document.body.classList.toggle('text-lg');
      button.setAttribute('aria-pressed', big ? 'true' : 'false');
      showToast(big ? 'الخط أكبر.' : 'الخط زي الأصل.');
      return;
    }

    if (action === 'proof') {
      state.proof = !state.proof;
      proofBox.hidden = !state.proof;
      button.setAttribute('aria-pressed', state.proof ? 'true' : 'false');
    }

    if (action === 'shadows') {
      state.quality.shadows = !state.quality.shadows;
      saveQuality();
      updateQualityButtons();
    }

    if (action === 'detail') {
      state.quality.detail = state.quality.detail === 'low' ? 'high' : 'low';
      saveQuality();
      updateQualityButtons();
      worldCache.clear();
      buildScene(state.landmark);
      showToast(state.quality.detail === 'low'
        ? 'تفاصيل أقل: المشهد أخف على الأجهزة الضعيفة.'
        : 'تفاصيل أعلى: أشكال أنعم.');
    }

    if (action === 'water') {
      state.quality.water = !state.quality.water;
      saveQuality();
      updateQualityButtons();
    }

    if (action === 'download') {
      downloadForOffline(button);
    }

    if (action === 'shot') {
      saveSceneShot();
    }

    if (action === 'offline') {
      showOfflineStatus();
    }

    if (action === 'cb') {
      /* ألوان آمنة (٤٧٠) */
      const on = document.body.classList.toggle('cb-safe');
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      try {
        localStorage.setItem('misr360.cb', on ? '1' : '0');
      } catch (error) {
        // التخزين مقفول
      }
      showToast(on ? 'ألوان آمنة لعمى الألوان.' : 'رجعت الألوان الأساسية.');
    }

    if (action === 'tryoffline') {
      /* تجربة الأوفلاين (٣٩٥): بنخلي كل الطلبات تفشل لمدة ٥ ثواني،
         فتشوف بعينك إيه اللي بيفضل شغال من الكاش. */
      const realFetch = window.fetch;
      window.fetch = function () {
        return Promise.reject(new Error('offline demo'));
      };
      showToast('قطعنا الشبكة ٥ ثواني. جرّب تتنقل وشوف إيه اللي بيفتح.');
      setTimeout(function () {
        window.fetch = realFetch;
        showToast('رجّعنا الشبكة.');
      }, 5000);
    }

    if (action === 'visited') {
      showVisited();
    }

    if (action === 'clear') {
      if (window.confirm('هتمسح خطة الرحلة وآخر مكان زرته من الجهاز. تكمل؟')) {
        try {
          localStorage.removeItem('misr360.plan');
          localStorage.removeItem('misr360.lastPlace');
        } catch (error) {
          // التخزين مقفول، مفيش حاجة نمسحها
        }
        showToast('اتمسحت البيانات المحفوظة.');
      }
    }
  });
}

let walkBobPhase = 0;

let toastTimer = null;
function showToast(text) {
  toastBox.textContent = text;
  toastBox.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toastBox.hidden = true;
  }, 4500);
}

// حركة المشي: الكيبورد + عصاية اللمس
function updateMovement(delta) {
  if (camera.mode !== 'walk') {
    return;
  }
  let forward = 0;
  let strafe = 0;

  if (keys['w'] || keys['arrowup']) { forward += 1; }
  if (keys['s'] || keys['arrowdown']) { forward -= 1; }
  if (keys['d'] || keys['arrowright']) { strafe += 1; }
  if (keys['a'] || keys['arrowleft']) { strafe -= 1; }

  forward += -stick.y;
  strafe += stick.x;

  if (forward !== 0 || strafe !== 0) {
    /* جري (٤٤٦): Shift بيضاعف السرعة. */
    const run = keys['shift'] ? 2.2 : 1;
    walkCamera(camera, forward * run, strafe * run, delta);
    /* حدود المشهد (٤٤٩): بنقفل الحركة في مربع ٤٤٠ متر حوالين المركز
       عشان الزائر ما يخرجش بره المشهد ويضيع. */
    camera.walk.pos[0] = Math.max(-220, Math.min(220, camera.walk.pos[0]));
    camera.walk.pos[1] = Math.max(-220, Math.min(220, camera.walk.pos[1]));
    /* اهتزاز المشي (٢٥٨): ارتفاع العين بيطلع وينزل شوية مع كل خطوة،
       زي ما بتحصل في أي فيلم مصوّر بكاميرا محمولة. */
    walkBobPhase += delta * 9;
    camera.walk.bob = Math.sin(walkBobPhase) * 0.05;
  } else {
    camera.walk.bob = 0;
  }
}

/* ------------------------------ الواجهة ------------------------------ */

function renderTabs() {
  tabsBox.innerHTML = '';
  LANDMARKS.forEach(function (landmark) {
    if (landmark.demoHidden) {
      return;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tab' + (landmark.id === state.landmark.id ? ' is-active' : '');
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', landmark.id === state.landmark.id ? 'true' : 'false');
    button.textContent = landmark.short;
    button.addEventListener('click', function () {
      loadLandmark(landmark.id);
    });
    tabsBox.appendChild(button);
  });

  // بنخلي التبويب المختار يبان في وسط الشريط (مهم على الموبايل)
  // بنقيس الفرق بين مركز التبويب ومركز الشريط، وبنزحزح الشريط بالمقدار ده
  const active = tabsBox.querySelector('.tab.is-active');
  if (active) {
    const box = tabsBox.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    tabsBox.scrollLeft += (tab.left + tab.width / 2) - (box.left + box.width / 2);
  }
}

/* رسمة بديلة بنفس هوية الموقع (كريمي ودهبي) لما المكان ملوش صورة.
   بترجع SVG مكتوب بالإيد ومتحوّل لـ data URI، فمفيش أي طلب شبكة. */
function fallbackPhoto(landmark) {
  const motifs = {
    pyramid: '<path d="M30 150 L110 55 L190 150 Z" fill="#c8a24a"/>',
    temple: '<path d="M45 150 V80 L110 52 L175 80 V150 Z" fill="#c8a24a"/><rect x="95" y="105" width="30" height="45" fill="#1a1712"/>',
    water: '<path d="M20 118 q45 -20 90 0 t90 0 V150 H20 Z" fill="#c8a24a"/><path d="M20 132 q45 -16 90 0 t90 0 V150 H20 Z" fill="#e0c07a"/>',
    dome: '<path d="M110 58 a52 52 0 0 0 -52 52 h104 a52 52 0 0 0 -52 -52 Z" fill="#c8a24a"/><rect x="58" y="110" width="104" height="40" fill="#c8a24a"/>',
    fort: '<rect x="50" y="92" width="120" height="58" fill="#c8a24a"/><rect x="84" y="58" width="52" height="38" fill="#c8a24a"/><rect x="60" y="80" width="14" height="14" fill="#1a1712"/><rect x="146" y="80" width="14" height="14" fill="#1a1712"/>'
  };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 180">' +
    '<rect width="220" height="180" fill="#1a1712"/>' +
    '<circle cx="172" cy="42" r="17" fill="#c8a24a" opacity="0.45"/>' +
    (motifs[landmark.silhouette] || motifs.pyramid) +
    '</svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// صفحات المعالم اللي ليها مشهد ثلاثي الأبعاد (باقي الأماكن بنوديها لصفحة المحافظة)
const SCENE_PAGES = {
  giza: 'place/Q3613336.html',
  luxor: 'place/Q319841.html',
  aswan: 'place/Q1503673.html',
  siwa: 'place/Q2008735.html',
  sinai: 'place/Q185362.html',
  cairo: 'place/Q312342.html',
  sea: 'places.html?gov=%D8%A7%D9%84%D8%A8%D8%AD%D8%B1%20%D8%A7%D9%84%D8%A3%D8%AD%D9%85%D8%B1',
  alex: 'places.html?gov=%D8%A7%D9%84%D8%A5%D8%B3%D9%83%D9%86%D8%AF%D8%B1%D9%8A%D8%A9'
};

function scenePageLink(landmark) {
  return SCENE_PAGES[landmark.id] || 'places.html';
}

/* في الوضع الإنجليزي بنستخدم الأسماء والوصف الإنجليزي لو موجود (٣١). */
function isEnglish() {
  return typeof i18nState !== 'undefined' && i18nState.lang === 'en';
}

function landmarkName(landmark) {
  return isEnglish() && landmark.nameEn ? landmark.nameEn : landmark.name;
}

function landmarkTagline(landmark) {
  return isEnglish() && landmark.taglineEn ? landmark.taglineEn : landmark.tagline;
}

function landmarkDescription(landmark) {
  return isEnglish() && landmark.descriptionEn ? landmark.descriptionEn : landmark.description;
}

function renderInfo() {
  const landmark = state.landmark;

  const facts = landmark.facts.map(function (fact) {
    return '<div class="fact"><span>' + fact.title + '</span><strong>' + fact.value + '</strong></div>';
  }).join('');

  // لو المكان ملوش صور حقيقية بنرسم شكل بنفس هوية الموقع بدل ما الكارت يبقى فاضي
  const photoList = landmark.photos.length
    ? landmark.photos
    : [{ src: fallbackPhoto(landmark), caption: 'رسمة توضيحية لـ' + landmark.name, credit: 'رسمة من المشروع' }];

  const photos = photoList.map(function (photo) {
    return '<figure class="photo">' +
      '<img src="' + photo.src + '" alt="' + photo.caption + '" loading="lazy">' +
      '<figcaption>' + photo.caption + '<small>' + photo.credit + '</small></figcaption>' +
      '</figure>';
  }).join('');

/* المدى (٠٧:٠٠–١٦:٠٠) في نص عربي بيتقلب ترتيبه: الاتجاه بيحط الرقم التاني
   على الشمال، فبيتقري من الكبير للصغير. بنعزل المدى في bdi dir=ltr عشان
   يتقري من الأصغر للأكبر زي ما هو مكتوب في البيانات. */
function bdiRanges(text) {
  /* محرف LRM (U+200E) حوالين الشرطة مش زينة: من غيره الوسم bdi لوحده مش بيمنع
     قلب الترتيب، لأن الأرقام العربية بتتعامل مع الاتجاه المحايد كأنها RTL. */
  return String(text).replace(/([\u0660-\u0669]+(?::[\u0660-\u0669]+)?)\s*–\s*([\u0660-\u0669]+(?::[\u0660-\u0669]+)?)/g,
    '<bdi dir="ltr">$1\u200e–\u200e$2</bdi>');
}

/* نفس الحاجة للكانفس: محارف العزل (LRI/PDI) بدل وسم HTML. */
function isolateRanges(text) {
  return String(text).replace(/([\u0660-\u0669]+(?::[\u0660-\u0669]+)?)\s*–\s*([\u0660-\u0669]+(?::[\u0660-\u0669]+)?)/g,
    '\u2066$1\u200e–\u200e$2\u2069');
}

  // معلومات عملية من data.js: تذاكر ومواعيد ومطار ومحطة
  const info = (typeof PLACE_INFO !== 'undefined' && PLACE_INFO[landmark.id]) || null;
  const practical = info ? [
    { title: 'التذكرة', value: bdiRanges(info.ticket) },
    { title: 'المواعيد', value: bdiRanges(info.hours) },
    { title: 'أقرب مطار', value: info.airport },
    { title: 'أقرب محطة', value: info.station }
  ].map(function (row) {
    return '<div class="fact"><span>' + row.title + '</span><strong>' + row.value + '</strong></div>';
  }).join('') : '';

  const sources = info && info.sources ? info.sources.map(function (source) {
    return '<li><a href="' + source.url + '" target="_blank" rel="noopener noreferrer">' + source.label + '</a></li>';
  }).join('') : '';

  const tips = info && info.tips ? info.tips.map(function (tip) {
    return '<li>' + tip + '</li>';
  }).join('') : '';

  const disclaimer = info
    ? '<p class="info-note">الأسعار تقديرية (' + info.ticketDate + ') وبتتغير، راجع الموقع الرسمي قبل الزيارة. المعلومات التاريخية مبسطة لأغراض تعليمية.</p>'
    : '';

  // الموسم، والأكل القريب، والأماكن اللي بعدها، والمواصلات
  const seasonal = info && info.seasonal
    ? '<p class="info-season"><b>أحسن موسم:</b> ' + info.seasonal + '</p>'
    : '';

  const food = info && info.food ? info.food.map(function (item) {
    return '<li>' + item.name + ' — <span>' + item.note + '</span></li>';
  }).join('') : '';

  const transport = info && info.transport ? info.transport.map(function (row) {
    const target = findLandmark(row.to);
    const name = target ? target.name : row.to;
    return '<li>إلى ' + name + ': ' + row.time + ' · ' + row.price + '</li>';
  }).join('') : '';

  const nearby = info && info.nearby ? info.nearby.map(function (id) {
    const target = findLandmark(id);
    if (!target) {
      return '';
    }
    return '<a class="info-chip" href="#' + target.id + '">' + target.name + '</a>';
  }).join('') : '';

  // الخط الزمني: بنعرض المحطات اللي ليها علاقة بالمكان ده + المحطات العامة
  const timeline = (typeof TIMELINE !== 'undefined' ? TIMELINE : []).filter(function (row) {
    return !row.places || row.places.indexOf(landmark.id) !== -1;
  }).map(function (row) {
    return '<li><b>' + row.year + '</b> ' + row.text + '</li>';
  }).join('');

  infoBox.innerHTML =
    '<button class="info-toggle" id="infoToggle" type="button" aria-expanded="true">' +
      '<span class="info-head"><small>' + landmark.region + '</small><strong>' + landmarkName(landmark) + '</strong></span>' +
      '<span class="info-toggle-text">التفاصيل</span>' +
    '</button>' +
    '<div class="info-body">' +
      '<p class="info-tagline">' + landmarkTagline(landmark) + '</p>' +
      '<p class="info-text">' + landmarkDescription(landmark) + '</p>' +
      '<div class="facts">' + facts + '</div>' +
      (practical ? '<h3 class="info-h3">معلومات عملية</h3><div class="facts">' + practical + '</div>' : '') +
      (info && info.long ? '<details class="info-more"><summary>الوصف الطويل</summary><p>' + info.long + '</p></details>' : '') +
      '<div class="photos">' + photos + '</div>' +
      '<p class="info-tip"><b>نصيحة:</b> ' + landmark.tip + '</p>' +
      (tips ? '<h3 class="info-h3">نصايح عملية</h3><ul class="info-list">' + tips + '</ul>' : '') +
      seasonal +
      (food ? '<h3 class="info-h3">أكل قريب</h3><ul class="info-list">' + food + '</ul>' : '') +
      (transport ? '<h3 class="info-h3">المواصلات</h3><ul class="info-list">' + transport + '</ul>' : '') +
      (nearby ? '<h3 class="info-h3">بعد كده زور</h3><p class="info-chips">' + nearby + '</p>' : '') +
      (timeline ? '<details class="info-more"><summary>المكان في التاريخ</summary><ul class="info-list">' + timeline + '</ul></details>' : '') +
      (typeof GLOSSARY !== 'undefined' ? '<details class="info-more"><summary>قاموس مصطلحات سياحية</summary><ul class="info-list">' +
        GLOSSARY.map(function (row) { return '<li>' + row.ar + ' — ' + row.en + '</li>'; }).join('') + '</ul></details>' : '') +
      (sources ? '<h3 class="info-h3">المصادر</h3><ul class="info-list info-sources">' + sources + '</ul>' : '') +
      '<p class="info-links"><a class="info-link" href="' + scenePageLink(landmark) + '">صفحة المعلم الكاملة</a>' +
      '<a class="info-link" href="places.html">كل معالم مصر</a></p>' +
      '<p class="info-links share-row">' +
        '<button class="info-link" type="button" id="shareLinkBtn">شارك لينك المكان</button>' +
        '<button class="info-link" type="button" id="shareCardBtn">شارك كارت المكان كصورة</button>' +
        '<button class="info-link" type="button" id="speakBtn">اقرا التفاصيل بصوت عالي</button>' +
        '<button class="info-link" type="button" id="speakEnBtn">اسمع الاسم بالإنجليزي</button>' +
        '<button class="info-link" type="button" id="speakSceneBtn">وصف صوتي للمشهد</button>' +
      '</p>' +
      disclaimer +
      priceReviewWarning(info) +
    '</div>';

  infoBox.classList.toggle('is-open', window.innerWidth >= 900);

  document.getElementById('infoToggle').addEventListener('click', function () {
    const open = infoBox.classList.toggle('is-open');
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.getElementById('shareLinkBtn').addEventListener('click', function () {
    sharePlaceLink(landmark);
  });

  document.getElementById('speakBtn').addEventListener('click', function () {
    speakPlace(landmark, this);
  });

  document.getElementById('speakSceneBtn').addEventListener('click', function () {
    speakScene(this);
  });

  document.getElementById('speakEnBtn').addEventListener('click', function () {
    speakEnglishName(landmark, this);
  });

  document.getElementById('shareCardBtn').addEventListener('click', function () {
    sharePlaceCard(landmark);
  });
}

/* شارة «زرت X مكان» (٣٦٩) وتصدير القايمة (٣٧٢) */
function visitedPlaces() {
  try {
    return JSON.parse(localStorage.getItem('misr360.visited') || '[]');
  } catch (error) {
    return [];
  }
}

function markVisited(id) {
  let list = visitedPlaces();
  if (list.indexOf(id) === -1) {
    list.push(id);
    /* آخر ١٠ زيارات بس (٣٨٩) عشان القايمة ما تكبرش بلا فايدة. */
    if (list.length > 10) {
      list = list.slice(list.length - 10);
    }
    try {
      localStorage.setItem('misr360.visited', JSON.stringify(list));
    } catch (error) {
      // التخزين مقفول
    }
  }
  return list.length;
}

/* عرض الأماكن اللي اتزارت + تصديرها */
function showVisited() {
  const list = visitedPlaces();
  if (list.length === 0) {
    showToast('لسه مفيش أماكن اتزارت. افتح أي مشهد وهو هيتسجل.');
    return;
  }
  exportVisited();
}

function updateVisitedCount() {
  const box = document.getElementById('visitedCount');
  if (box) {
    box.textContent = arabicNumber(visitedPlaces().length);
  }
}

function exportVisited() {
  const list = visitedPlaces();
  if (list.length === 0) {
    showToast('لسه مفيش أماكن اتزارت.');
    return;
  }
  const lines = list.map(function (id) {
    const landmark = findLandmark(id);
    return (landmark ? landmark.name : id) + ' — ' + location.origin + location.pathname + '#' + id;
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'misr360-visited.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 1000);
}

/* النسخة المخصصة للعميل (١٧٦) */
function applyBrand(file) {
  fetch('assets/' + file + '.json')
    .then(function (response) { return response.json(); })
    .then(function (brand) {
      const root = document.documentElement.style;
      if (brand.colors) {
        if (brand.colors.gold) { root.setProperty('--gold', brand.colors.gold); }
        if (brand.colors.cream) { root.setProperty('--cream', brand.colors.cream); }
        if (brand.colors.dark) { root.setProperty('--dark', brand.colors.dark); }
      }
      if (brand.name) {
        document.title = brand.name + ' — ' + (brand.tagline || '');
        const title = document.querySelector('.brand-title');
        if (title) { title.textContent = brand.name; }
      }
      showToast('النسخة المخصصة اتظبطت على ألوان العميل.');
    })
    .catch(function () {
      showToast('ملف الهوية مش موجود، رجعنا الألوان الأساسية.');
    });
}

/* النسخة التجريبية لمكان واحد (١٧٣) */
function startDemo() {
  const keep = state.landmark ? state.landmark.id : 'giza';
  LANDMARKS.filter(function (landmark) {
    return landmark.id !== keep;
  }).forEach(function (landmark) {
    landmark.demoHidden = true;
  });
  renderTabs();
  showToast('دي نسخة تجريبية بمكان واحد. النسخة الكاملة فيها كل المشاهد.');
}

/* لينك المكان الحالي: بنستخدم مشاركة النظام لو موجودة، وإلا بننسخ اللينك. */
function placeLink(landmark) {
  return location.origin + location.pathname + '#' + landmark.id;
}

function sharePlaceLink(landmark) {
  const url = placeLink(landmark);
  const data = { title: landmark.name + ' — مصر ٣٦٠', text: landmark.tagline, url: url };

  if (navigator.share) {
    navigator.share(data).catch(function () {
      // المستخدم قفل نافذة المشاركة، مفيش حاجة نعملها
    });
    return;
  }

  navigator.clipboard.writeText(url).then(function () {
    showToast('اتنسخ لينك المكان');
  }).catch(function () {
    showToast('اللينك: ' + url);
  });
}

/* كارت المكان كصورة: بنرسمه على canvas (١٠٨٠×١٣٥٠) وبنشاركه أو بننزّله. */
function sharePlaceCard(landmark) {
  const canvas = document.getElementById('cardCanvas');
  const ctx = canvas.getContext('2d');
  const photo = landmark.photos && landmark.photos.length ? landmark.photos[0].src : null;

  const draw = function (image) {
    ctx.fillStyle = '#f6f1e8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // الصورة فوق بنسبة ٤:٣، ولو مفيش صورة بنسيب مساحة بهوية الموقع
    const photoHeight = 760;
    if (image) {
      const scale = Math.max(canvas.width / image.width, photoHeight / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      ctx.drawImage(image, (canvas.width - w) / 2, (photoHeight - h) / 2, w, h);
    } else {
      ctx.fillStyle = '#e7dcc4';
      ctx.fillRect(0, 0, canvas.width, photoHeight);
    }

    // شريط ذهبي فاصل
    ctx.fillStyle = '#c8a24a';
    ctx.fillRect(0, photoHeight, canvas.width, 8);

    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#0d0b08';
    ctx.font = 'bold 62px Cairo, Tahoma, sans-serif';
    ctx.fillText(landmark.name, canvas.width - 60, photoHeight + 110);

    ctx.fillStyle = '#6b5b3e';
    ctx.font = '34px Cairo, Tahoma, sans-serif';
    ctx.fillText(landmark.region, canvas.width - 60, photoHeight + 168);

    ctx.fillStyle = '#0d0b08';
    ctx.font = '38px Cairo, Tahoma, sans-serif';
    wrapText(ctx, landmark.tagline, canvas.width - 60, photoHeight + 240, canvas.width - 120, 52);

    // سطرين معلومات عملية يملوا المساحة تحت
    const info = (typeof PLACE_INFO !== 'undefined' && PLACE_INFO[landmark.id]) || null;
    if (info) {
      ctx.fillStyle = '#0d0b08';
      ctx.font = '32px Cairo, Tahoma, sans-serif';
      ctx.fillText('التذكرة: ' + info.ticket, canvas.width - 60, photoHeight + 360);
      ctx.fillText('المواعيد: ' + isolateRanges(info.hours), canvas.width - 60, photoHeight + 420);
    }

    ctx.fillStyle = '#8a7a5c';
    ctx.font = '28px Cairo, Tahoma, sans-serif';
    ctx.fillText('مصر ٣٦٠ · mi2584728-code.github.io/Tourism', canvas.width - 60, canvas.height - 60);

    canvas.toBlob(function (blob) {
      if (!blob) {
        showToast('مش قادر أعمل الصورة');
        return;
      }
      const file = new File([blob], 'place-' + landmark.id + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: landmark.name }).catch(function () {
          // قفل نافذة المشاركة
        });
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 4000);
      showToast('اتنزّل كارت المكان');
    }, 'image/png');
  };

  if (!photo) {
    draw(null);
    return;
  }

  const image = new Image();
  image.onload = function () {
    draw(image);
  };
  image.onerror = function () {
    draw(null);
  };
  image.src = photo;
}

// تقسيم النص على سطور بعرض معيّن (بنقيس العرض قبل ما نرسم)
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cursorY = y;
  words.forEach(function (word) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
      return;
    }
    line = test;
  });
  ctx.fillText(line, x, cursorY);
}

function updateModeButton() {
  if (camera.mode === 'walk') {
    modeButton.textContent = 'وضع الدوران';
    stickBox.hidden = false;
  } else {
    modeButton.textContent = 'وضع المشي';
    stickBox.hidden = true;
  }
}

/* ------------------------------ أدوات الواجهة ------------------------------ */

// أوقات جاهزة للزائر: تلقائي (ساعته) أو وقت ثابت يختاره
const TIME_MODES = [
  { id: 'auto', label: 'الوقت: تلقائي' },
  { id: 'noon', label: 'الوقت: نهار', hour: 12 },
  { id: 'sunset', label: 'الوقت: غروب', hour: 18.2 },
  { id: 'night', label: 'الوقت: ليل', hour: 21.5 }
];

function cycleTime() {
  state.timeIndex = (state.timeIndex + 1) % TIME_MODES.length;
  const mode = TIME_MODES[state.timeIndex];
  state.hourMode = mode.id;
  state.manualHour = mode.hour;
  timeButton.textContent = mode.label;
  timeButton.setAttribute('aria-pressed', mode.id === 'night' ? 'true' : 'false');
}

// زاوية منخفضة: الكاميرا تنزل قريب من الأرض فالمباني تبان أضخم
function toggleLowAngle() {
  const preset = state.landmark.camera;
  state.lowAngle = !state.lowAngle;
  if (state.lowAngle) {
    camera.orbit.pitch = 0.03;
    camera.orbit.distance = preset.distance * 0.6;
    camera.orbit.target[1] = preset.target[1] * 0.4;
  } else {
    camera.orbit.pitch = preset.pitch;
    camera.orbit.distance = preset.distance;
    camera.orbit.target[1] = preset.target[1];
  }
  updateCamera(camera);
  lowButton.setAttribute('aria-pressed', state.lowAngle ? 'true' : 'false');
}

/* اختيار جسم في المشهد بالضغط عليه: بنحوّل مركز كل جسم لإحداثيات الشاشة
   بنفس مصفوفة الكاميرا، وبعدين نقرب لأقرب جسم للضغطة. */
function pickObject(clientX, clientY) {
  if (!state.viewProjection || !state.world) {
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const vp = state.viewProjection;
  const meshKeys = Object.keys(MESHES);
  let best = null;
  let bestDistance = 46;      // أقصى مسافة بالبكسل نعتبر الضغطة عليها

  state.world.objects.forEach(function (object) {
    const m = object.model;
    const x = m[12];
    const y = m[13];
    const z = m[14];
    // ضرب المصفوفة في النقطة: clip = VP × (x, y, z, 1)
    const clipX = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
    const clipY = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
    const clipW = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (clipW <= 0.1) {
      return;               // الجسم ورا الكاميرا
    }
    const screenX = (clipX / clipW * 0.5 + 0.5) * rect.width;
    const screenY = (0.5 - clipY / clipW * 0.5) * rect.height;
    const distance = Math.hypot(screenX - (clientX - rect.left), screenY - (clientY - rect.top));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { object: object, x: screenX, y: screenY };
    }
  });

  if (!best) {
    pickLabel.hidden = true;
    return;
  }
  let name = 'جزء من المشهد';
  meshKeys.forEach(function (key) {
    if (MESHES[key] === best.object.mesh && MESH_NAMES[key]) {
      name = MESH_NAMES[key];
    }
  });
  /* بطاقة صغيرة (٢٥٩): اسم الجزء اللي اتدوس عليه + لينك لصفحة المكان
     الكاملة، فالزائر يقدر ينط من المشهد للتفاصيل على طول. */
  const landmark = state.landmark;
  pickLabel.innerHTML = '<strong>' + name + '</strong>' +
    (landmark ? '<a href="' + scenePageLink(landmark) + '">صفحة ' + landmarkName(landmark) + '</a>' : '');
  pickLabel.style.left = (rect.left + best.x) + 'px';
  pickLabel.style.top = (rect.top + best.y) + 'px';
  pickLabel.hidden = false;
  clearTimeout(pickObject.timer);
  pickObject.timer = setTimeout(function () {
    pickLabel.hidden = true;
  }, 4200);
}

/* وضع المقارنة: نفس الكاميرا بترسم مكانين جنب بعض (لازم شاشة كبيرة) */
function setupCompare() {
  compareSelect.innerHTML = LANDMARKS.map(function (landmark) {
    return '<option value="' + landmark.id + '">' + landmark.name + '</option>';
  }).join('');

  compareButton.hidden = window.innerWidth < 900;
  window.addEventListener('resize', function () {
    compareButton.hidden = window.innerWidth < 900;
    if (window.innerWidth < 900) {
      closeCompare();
    }
  });

  compareButton.addEventListener('click', function () {
    if (state.compareId) {
      closeCompare();
    } else {
      const index = LANDMARKS.findIndex(function (landmark) {
      return landmark.id === state.landmark.id;
    });
      setComparePlace(LANDMARKS[(index + 1) % LANDMARKS.length].id);
      showToast('مقارنة: نفس الكاميرا على مكانين. اختار المكان التاني من الشريط تحت.');
    }
  });

  compareSelect.addEventListener('change', function () {
    setComparePlace(compareSelect.value);
  });
}

function setComparePlace(id) {
  const other = findLandmark(id);
  if (!other) {
    return;
  }
  const world = createWorld();
  other.build(world);
  state.compareWorld = world;
  state.compareId = other.id;
  compareSelect.value = other.id;
  compareBar.hidden = false;
  compareButton.setAttribute('aria-pressed', 'true');
}

function closeCompare() {
  state.compareId = null;
  state.compareWorld = null;
  compareBar.hidden = true;
  compareButton.setAttribute('aria-pressed', 'false');
}

function setupHud() {
  tourButton.addEventListener('click', function () {
    if (state.tourMode === 'tour') {
      stopTour();
    } else {
      startTour('tour');
    }
  });
  quickButton.addEventListener('click', function () {
    startTour('quick');
  });
  lowButton.addEventListener('click', toggleLowAngle);
  timeButton.addEventListener('click', cycleTime);
  setupCompare();
}

/* ------------------------------ المدخلات ------------------------------ */

/* أول زيارة (١٠٣): شرح مرة واحدة إن العصاية بتظهر في وضع المشي،
   والشرح بيتخزن عشان ما يتكررش. */
function setupFirstTime() {
  const key = 'misr360.seenWalkHint';
  if (localStorage.getItem(key)) {
    return;
  }
  const box = document.createElement('div');
  box.className = 'first-time';
  box.innerHTML = 'وضع المشي بيخليك تتحرك جوّه المشهد بالعصاية، ' +
    'واسحب بإصبعين للتكبير والتصغير.' +
    '<br><button type="button" class="btn-ghost">تمام</button>';
  box.querySelector('button').addEventListener('click', function () {
    localStorage.setItem(key, '1');
    box.remove();
  });
  document.body.appendChild(box);
}

/* إشعار التثبيت (١١٠): لما المتصفح يثبت التطبيق بنقول للزائر إنه بقى على الشاشة. */
function setupInstallNotice() {
  window.addEventListener('appinstalled', function () {
    const box = document.createElement('div');
    box.className = 'first-time';
    box.textContent = 'اتثبت على جهازك — هتلاقيه على الشاشة الرئيسية ويفتح من غير نت.';
    document.body.appendChild(box);
    setTimeout(function () {
      box.remove();
    }, 6000);
  });
}

function setupHint() {
  const hint = document.getElementById('hint');
  setTimeout(function () {
    hint.classList.add('is-gone');
  }, 14000);
  canvas.addEventListener('pointerdown', function () {
    hint.classList.add('is-gone');
  });
}

function setupInput() {
  const pointers = new Map();
  let pinchDistance = 0;

  let pressPoint = null;

  canvas.addEventListener('pointerdown', function (event) {
    if (state.tourMode) {
      stopTour();          // الزائر مسك الكاميرا بنفسه، الجولة تقف
    }
    pressPoint = { x: event.clientX, y: event.clientY, time: Date.now() };
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const list = Array.from(pointers.values());
      pinchDistance = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
    }
  });

  canvas.addEventListener('pointermove', function (event) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) {
      return;
    }
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    if (pointers.size === 1) {
      rotateCamera(camera, dx, dy);
    } else if (pointers.size === 2) {
      const list = Array.from(pointers.values());
      const distance = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
      zoomCamera(camera, (pinchDistance - distance) * 2);
      pinchDistance = distance;
    }
  });

  function endPointer(event) {
    pointers.delete(event.pointerId);
    pinchDistance = 0;
    // لو دي كانت ضغطة قصيرة من غير سحب، نعتبرها اختيار جسم في المشهد
    if (pressPoint && event.type === 'pointerup') {
      const moved = Math.hypot(event.clientX - pressPoint.x, event.clientY - pressPoint.y);
      if (moved < 8 && Date.now() - pressPoint.time < 450) {
        pickObject(event.clientX, event.clientY);
      }
    }
    pressPoint = null;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', function (event) {
    event.preventDefault();
    zoomCamera(camera, event.deltaY);
  }, { passive: false });

  window.addEventListener('keydown', function (event) {
    keys[event.key.toLowerCase()] = true;
  });
  window.addEventListener('keyup', function (event) {
    keys[event.key.toLowerCase()] = false;
  });

  /* شريط الساعة (٤٤٢): بيثبت ساعة المشهد على أي ساعة يختارها الزائر. */
  const hourSlider = document.getElementById('hourSlider');
  if (hourSlider) {
    hourSlider.addEventListener('input', function () {
      state.hourMode = 'manual';
      state.manualHour = Number(this.value);
    });
  }

  modeButton.addEventListener('click', function () {
    setCameraMode(camera, camera.mode === 'walk' ? 'orbit' : 'walk');
    updateModeButton();
  });

  resetButton.addEventListener('click', function () {
    resetCamera(camera, state.landmark.camera);
  });

  setupStick();
}

// عصاية اللمس (joystick) اللي بتمشي بيها في وضع المشي
function setupStick() {
  let activePointer = null;
  const radius = 46;

  function move(event) {
    const box = stickBox.getBoundingClientRect();
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;
    const length = Math.hypot(dx, dy);
    if (length > radius) {
      dx = (dx / length) * radius;
      dy = (dy / length) * radius;
    }
    stickKnob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    stick.x = dx / radius;
    stick.y = dy / radius;
  }

  stickBox.addEventListener('pointerdown', function (event) {
    activePointer = event.pointerId;
    stickBox.setPointerCapture(event.pointerId);
    move(event);
  });

  stickBox.addEventListener('pointermove', function (event) {
    if (event.pointerId === activePointer) {
      move(event);
    }
  });

  function release(event) {
    if (event.pointerId !== activePointer) {
      return;
    }
    activePointer = null;
    stick.x = 0;
    stick.y = 0;
    stickKnob.style.transform = 'translate(0, 0)';
  }

  stickBox.addEventListener('pointerup', release);
  stickBox.addEventListener('pointercancel', release);
}

/* ------------------------------ التشغيل ------------------------------ */

/* وضع توفير الطاقة (١١٣ + ١١٤): لو البطارية أقل من ٢٠٪ ومش بتتشحن،
   أو المستخدم طالب تقليل الحركة، بنوقف الموج المتحرك وننزل لـ٣٠ إطار. */
function setupPowerMode() {
  state.lowPower = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!navigator.getBattery) {
    return;
  }
  navigator.getBattery().then(function (battery) {
    function update() {
      state.lowPower = (battery.level <= 0.2 && !battery.charging) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    update();
    battery.addEventListener('levelchange', update);
    battery.addEventListener('chargingchange', update);
  }).catch(function () {
    // المتصفح مش مدعم، بنكمل عادي
  });
}

/* الفيديو التعريفي: بيتفتح في نافذة، وبيتوقف لما تتقفل. */
function openVideo() {
  const modal = document.getElementById('videoModal');
  const video = document.getElementById('tourVideo');
  modal.hidden = false;
  video.play().catch(function () {
    // المتصفح ممكن يمنع التشغيل التلقائي، والمستخدم بيضغط تشغيل
  });
}

function closeVideo() {
  const modal = document.getElementById('videoModal');
  const video = document.getElementById('tourVideo');
  if (!modal || modal.hidden) {
    return;
  }
  video.pause();
  modal.hidden = true;
}

/* جودة الرسم: الظل والماء بيتقفلوا من الخيارات على الأجهزة الضعيفة.
   الاختيار بيتحفظ في المتصفح عشان يفضل مع الزائر في الزيارة اللي بعدها. */
function loadContrast() {
  try {
    if (localStorage.getItem('misr360.contrast') === '1') {
      document.body.classList.add('high-contrast');
      const button = document.querySelector('[data-act="contrast"]');
      if (button) {
        button.setAttribute('aria-pressed', 'true');
      }
    }
  } catch (error) {
    // التخزين ممكن يكون مقفول
  }
}

function loadQuality() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem('misr360.quality') || 'null');
  } catch (error) {
    saved = null;
  }
  state.quality = {
    shadows: !saved || saved.shadows !== false,
    water: !saved || saved.water !== false,
    detail: saved && saved.detail === 'low' ? 'low' : 'high'
  };
  updateQualityButtons();
}

function saveQuality() {
  try {
    localStorage.setItem('misr360.quality', JSON.stringify(state.quality));
  } catch (error) {
    // التخزين ممكن يكون مقفول في وضع التصفح الخاص
  }
}

function updateQualityButtons() {
  const shadowButton = document.querySelector('[data-act="shadows"]');
  const waterButton = document.querySelector('[data-act="water"]');
  if (shadowButton) {
    shadowButton.textContent = 'الظل: ' + (state.quality.shadows ? 'مفتوح' : 'مقفول');
    shadowButton.setAttribute('aria-pressed', state.quality.shadows ? 'true' : 'false');
  }
  if (waterButton) {
    waterButton.textContent = 'ماء متحرك: ' + (state.quality.water ? 'مفتوح' : 'مقفول');
    waterButton.setAttribute('aria-pressed', state.quality.water ? 'true' : 'false');
  }
  const detailButton = document.querySelector('[data-act="detail"]');
  if (detailButton) {
    detailButton.textContent = state.quality.detail === 'low' ? 'تفاصيل أقل (جهاز ضعيف)' : 'تفاصيل أعلى';
    detailButton.setAttribute('aria-pressed', state.quality.detail === 'low' ? 'true' : 'false');
  }
}


/* تحميل الموقع للأوفلاين (٢٩٧ + ٢٩٨): بنحفظ الصفحات الأساسية وصور المعالم
   اللي على الشاشة، وبنقول للزائر الحجم التقريبي اللي اتحفظ. */
const OFFLINE_SHELL = [
  './', 'index.html', 'places.html', 'how-to.html', 'privacy.html',
  'credits.html', 'contribute.html', 'offline.html', 'style.css', 'manifest.webmanifest',
  'js/min/math.js', 'js/min/gl.js', 'js/min/shapes.js', 'js/min/scenes.js',
  'js/min/light.js', 'js/min/data.js', 'js/min/camera.js', 'js/min/plan.js',
  'js/min/main.js', 'js/min/egypt-map.js', 'js/min/places-ui.js'
];

function offlinePhotos() {
  const photos = state.landmark.photos || [];
  return photos.map(function (photo) {
    return photo.src;
  });
}

function downloadForOffline(button) {
  if (!('caches' in window)) {
    showToast('المتصفح ده مش بيدعم التخزين للأوفلاين.');
    return;
  }
  /* حد أقصى للتحميل حسب الجهاز (٣٩٤): على الموبايل بنحمّل أول ٦٠ صورة بس
     عشان ما ناكلش مساحة الجهاز. */
  const mobile = window.innerWidth < 700;
  const photoLimit = mobile ? 60 : 400;
  button.disabled = true;
  const files = OFFLINE_SHELL.concat(offlinePhotos().slice(0, photoLimit));
  /* تقدير الحجم قبل التحميل (٣٨٤): بنحسب عدد الصور × متوسط ١٢٠ كيلو،
     وده تقدير مش رقم مؤكد، وبنقول للزائر كده. */
  const estimate = Math.round((files.length * 120) / 1024);
  button.textContent = 'بنحمّل… (تقديري ~' + arabicNumber(estimate) + ' ميجا)';
  /* شريط تقدم (٣٨٣) */
  const bar = document.getElementById('offlineBar');
  if (bar) {
    bar.hidden = false;
    bar.value = 0;
    bar.max = files.length;
  }
  caches.open('misr360-v2').then(function (cache) {
    let done = 0;
    let bytes = 0;
    return Promise.all(files.map(function (file) {
      return fetch(file).then(function (response) {
        if (!response.ok) {
          return null;
        }
        const clone = response.clone();
        return cache.put(file, response).then(function () {
          return clone.blob();
        });
      }).then(function (blob) {
        done++;
        bytes += blob ? blob.size : 0;
        if (bar) {
          bar.value = done;
        }
      }).catch(function () {
        done++;
      });
    })).then(function () {
      const size = bytes > 1024 * 1024
        ? (bytes / (1024 * 1024)).toFixed(1) + ' ميجا'
        : Math.round(bytes / 1024) + ' كيلو';
      button.textContent = 'حمّل للأوفلاين (' + size + ')';
      button.disabled = false;
      if (bar) {
        bar.hidden = true;
      }
      showToast('اتحفظ ' + arabicNumber(done) + ' ملف (' + size + ') وتقدر تفتح الموقع من غير نت.');
    });
  }).catch(function () {
    button.textContent = 'حمّل للأوفلاين';
    button.disabled = false;
    showToast('التخزين مش متاح في المتصفح ده.');
  });
}

/* حالة الأوفلاين: بنقرا الكاش الفعلي بتاع الـService Worker
   ونقول للزائر إيه المحفوظ على جهازه. */
/* المساحة المستخدمة (٣٨٥) وحذف الكاش (٣٨٦) */
function offlineSpace() {
  const text = document.getElementById('offlineText');
  if (!navigator.storage || !navigator.storage.estimate) {
    text.textContent = 'المتصفح ده مش بيدّينا تقدير للمساحة.';
    return;
  }
  navigator.storage.estimate().then(function (info) {
    const used = (info.usage / (1024 * 1024)).toFixed(1);
    const quota = Math.round(info.quota / (1024 * 1024));
    text.textContent = 'المستخدم: ' + arabicNumber(used) + ' ميجا من أصل ' + arabicNumber(quota) + ' ميجا متاحة.';
  }).catch(function () {
    text.textContent = 'مش قادر أجيب المساحة المستخدمة.';
  });
}

function clearOfflineCache() {
  if (!('caches' in window)) {
    return;
  }
  caches.delete('misr360-v2').then(function () {
    showToast('اتمسح الكاش المحفوظ للأوفلاين.');
    showOfflineStatus();
  });
}

function showOfflineStatus() {
  const box = document.getElementById('offlineBox');
  const text = document.getElementById('offlineText');
  box.hidden = false;

  if (!('serviceWorker' in navigator)) {
    text.textContent = 'المتصفح ده مش بيدعم العمل بدون إنترنت.';
    return;
  }

  const lines = [
    navigator.serviceWorker.controller ? 'الصفحة شغالة من الكاش: أيوه' : 'الصفحة شغالة من الكاش: لأ (اعمل تحديث مرة)',
  ];
  text.textContent = lines.join(' · ');

  if (!('caches' in window)) {
    text.textContent = lines.concat('المتصفح مش بيدعم الكاش.').join(' · ');
    return;
  }

  /* لو المتصفح اتأخر في الرد، منسيبش الرسالة معلّقة. */
  const guard = setTimeout(function () {
    if (text.textContent.indexOf('بنجهّز') === 0) {
      text.textContent = lines.concat('المتصفح مبطّي في الرد على الكاش.').join(' · ');
    }
  }, 2500);

  /* بنقرا الكاش الفعلي بتاع الـService Worker ونقول للزائر إيه المحفوظ على جهازه. */
  caches.keys().then(function (keys) {
    clearTimeout(guard);
    const own = keys.filter(function (key) {
      return key.indexOf('misr360') === 0;
    });
    if (!own.length) {
      text.textContent = lines.concat('مفيش ملفات محفوظة لسه، أول زيارة بتحمّل الصفحة بس.').join(' · ');
      return null;
    }
    return Promise.all(own.map(function (key) {
      return caches.open(key).then(function (cache) {
        return cache.keys().then(function (requests) {
          return key + ': ' + requests.length + ' ملف';
        });
      });
    })).then(function (details) {
      text.textContent = lines.concat(details, 'الموقع بيشتغل من غير إنترنت بعد أول زيارة للصفحات اللي زرتها.').join(' · ');
    });
  }).catch(function () {
    text.textContent = lines.concat('مش قادر أقرا حالة الكاش في المتصفح ده.').join(' · ');
  });
}

/* الوصف الصوتي (٨٤): صوت المتصفح العربي، من غير ملفات صوت ولا خدمة خارجية. */
function speakPlace(landmark, button) {
  if (!('speechSynthesis' in window)) {
    showToast('المتصفح ده مش بيدعم القراءة الصوتية.');
    return;
  }
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    button.textContent = 'اقرا التفاصيل بصوت عالي';
    return;
  }
  const text = landmark.name + '. ' + landmark.tagline + '. ' + landmark.description;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ar-EG';
  utterance.rate = 0.95;
  utterance.onend = function () {
    button.textContent = 'اقرا التفاصيل بصوت عالي';
  };
  speechSynthesis.speak(utterance);
  button.textContent = 'وقّف القراءة';
}


/* وصف صوتي للمشهد (٢٨٩): بنوصف اللي في المشهد من عدّ الأجسام نفسها،
   فالكلام مطابق للمشهد اللي قدام المستخدم مش وصف متألف. */
function sceneDescription() {
  if (!state.world) {
    return '';
  }
  const counts = {};
  state.world.objects.forEach(function (object) {
    Object.keys(MESHES).forEach(function (key) {
      if (MESHES[key] === object.mesh && MESH_NAMES[key]) {
        counts[key] = (counts[key] || 0) + 1;
      }
    });
  });
  const parts = Object.keys(counts)
    .filter(function (key) { return key !== 'ground' && counts[key] > 0; })
    .map(function (key) { return arabicNumber(counts[key]) + ' ' + MESH_NAMES[key]; });
  return parts.join('، ');
}

function speakScene(button) {
  if (!('speechSynthesis' in window)) {
    showToast('المتصفح ده مش بيدعم القراءة الصوتية.');
    return;
  }
  const landmark = state.landmark;
  const text = 'المشهد ده ' + landmarkName(landmark) + '. ' +
    landmarkTagline(landmark) + '. ' + sceneDescription() + '.';
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ar-EG';
  utterance.rate = 0.95;
  utterance.onend = function () {
    button.textContent = 'وصف صوتي للمشهد';
  };
  speechSynthesis.speak(utterance);
  button.textContent = 'وقّف الوصف';
}

/* قاموس النطق (٢٣٦): بنسمع الاسم الإنجليزي بصوت إنجليزي من المتصفح،
   فالنطق بيطلع من محرّك صوت حقيقي مش من كتابة تقديرية. */
function speakEnglishName(landmark, button) {
  const name = landmark.nameEn || landmark.name;
  if (!('speechSynthesis' in window) || !name) {
    showToast('المتصفح ده مش بيدعم القراءة الصوتية.');
    return;
  }
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    button.textContent = 'اسمع الاسم بالإنجليزي';
    return;
  }
  const utterance = new SpeechSynthesisUtterance(name);
  utterance.lang = 'en-US';
  utterance.rate = 0.85;
  utterance.onend = function () {
    button.textContent = 'اسمع الاسم بالإنجليزي';
  };
  speechSynthesis.speak(utterance);
  button.textContent = 'وقّف النطق';
}

/* تنبيه مراجعة السعر (٢٣٨): لو آخر مراجعة للسعر بقالها أكتر من ٦ شهور
   بنقول للزائر إن الرقم محتاج مراجعة، بدل ما نقدّمه كأنه حديث. */
const ARABIC_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function arabicDigitsToNumber(text) {
  return Number(String(text).replace(/[٠-٩]/g, function (digit) {
    return String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit));
  }));
}

function monthsSinceReview(ticketDate) {
  const parts = String(ticketDate || '').split(' ');
  const monthIndex = ARABIC_MONTHS.indexOf(parts[1]);
  const year = arabicDigitsToNumber(parts[2]);
  if (monthIndex === -1 || !year) {
    return null;
  }
  const reviewed = new Date(year, monthIndex, 1);
  const now = new Date();
  return (now.getFullYear() - reviewed.getFullYear()) * 12 + (now.getMonth() - reviewed.getMonth());
}

function priceReviewWarning(info) {
  const months = monthsSinceReview(info && info.ticketDate);
  if (months === null || months < 6) {
    return '';
  }
  return '<p class="info-stale">آخر مراجعة للسعر بقالها ' + months + ' شهر (' + info.ticketDate +
    ')، الأرقام محتاجة مراجعة من المصدر الرسمي قبل الاعتماد عليها.</p>';
}

/* لقطة PNG من المشهد (٢٦٤): بناخد الـcanvas نفسه وننزّله كصورة. */
function saveSceneShot() {
  try {
    const link = document.createElement('a');
    link.download = 'misr360-' + state.landmark.id + '.png';
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('الصورة اتنزلت.');
  } catch (error) {
    showToast('المتصفح منع حفظ الصورة هنا. جرّب من الموقع المنشور.');
  }
}

/* سجل أخطاء بسيط (١٤٥): أي خطأ جافاسكريبت بيتسجل في آخر ٢٠ خطأ
   في الذاكرة المحلية، ويظهر في وضع الإثبات. */
function setupErrorLog() {
  function record(message, source, line) {
    try {
      const log = JSON.parse(localStorage.getItem('misr360.errors') || '[]');
      log.push({ at: new Date().toISOString(), message: String(message).slice(0, 200), source: source || '', line: line || 0 });
      localStorage.setItem('misr360.errors', JSON.stringify(log.slice(-20)));
    } catch (error) {
      // لو التخزين مقفول بنسيبها
    }
  }
  window.addEventListener('error', function (event) {
    record(event.message, event.filename, event.lineno);
  });
  window.addEventListener('unhandledrejection', function (event) {
    record('promise: ' + event.reason);
  });
}

/* التشغيل على خطوات (٧٨): كل خطوة بتتكتب على شاشة التحميل
   والشريط بيتقدم بنسبة الخطوات اللي خلصت، وبننسيب فرصة للمتصفح
   يرسم الشاشة بين الخطوات. */
function runStartSteps(steps, index) {
  const loaderText = document.getElementById('loaderText');
  const loaderFill = document.getElementById('loaderFill');
  if (index >= steps.length) {
    loader.hidden = true;
    requestAnimationFrame(frame);
    return;
  }
  loaderText.textContent = steps[index].label;
  loaderFill.style.width = Math.round((index / steps.length) * 100) + '%';
  setTimeout(function () {
    steps[index].run();
    runStartSteps(steps, index + 1);
  }, 16);
}

function start() {
  if (!gl) {
    fallback.hidden = false;
    loader.hidden = true;
    return;
  }

  const steps = [
    { label: 'بنجهّز WebGL…', run: setupWebGL },
    { label: 'بنظبط الكاميرا واللمس…', run: setupInput },
    { label: 'بنبني الواجهة…', run: function () {
      setupHint();
      setupHud();
      setupMenu();
      setupFirstTime();
      setupInstallNotice();
      setupErrorLog();
      setupPowerMode();
      loadQuality();
  loadContrast();
  loadLanguage();
  loadRegister();
  /* استرجاع إعداد الألوان الآمنة (٤٧٠) */
  try {
    if (localStorage.getItem('misr360.cb') === '1') {
      document.body.classList.add('cb-safe');
      const cbButton = document.querySelector('[data-act="cb"]');
      if (cbButton) {
        cbButton.setAttribute('aria-pressed', 'true');
      }
    }
  } catch (error) {
    // التخزين مقفول
  }

  /* أول تفاعل (٤١٤): بنسجل وقت أول ضغطة/لمسة عشان نقيس زمن الاستجابة. */
  const markFirstInput = function () {
    if (window.performance && performance.mark) {
      performance.mark('first-input');
    }
    window.removeEventListener('pointerdown', markFirstInput);
  };
  window.addEventListener('pointerdown', markFirstInput);

  /* استرجاع إعداد إيقاف الحركة (٤٧١) */
  try {
    if (localStorage.getItem('misr360.motion') === 'off') {
      document.body.classList.add('reduce-motion');
      const motionButton = document.querySelector('[data-act="motion"]');
      if (motionButton) {
        motionButton.setAttribute('aria-pressed', 'true');
      }
    }
  } catch (error) {
    // التخزين مقفول
  }
      document.getElementById('videoClose').addEventListener('click', closeVideo);
      document.getElementById('offlineSpace').addEventListener('click', offlineSpace);
  document.getElementById('offlineClear').addEventListener('click', clearOfflineCache);
  document.getElementById('offlineClose').addEventListener('click', function () {
        document.getElementById('offlineBox').hidden = true;
      });
      document.getElementById('videoModal').addEventListener('click', function (event) {
        if (event.target.id === 'videoModal') {
          closeVideo();
        }
      });
    } },
    { label: 'بنرسم المشهد…', run: function () {
      startScene();
    } }
  ];

  runStartSteps(steps, 0);
}

// كل حاجة بعد تجهيز الأساسيات: الساعة، المكان الأول، اللينكات، لوحة الخطة
function startScene() {
  // ممكن نثبّت الساعة من اللينك (?hour=21) للاختبار أو للعرض
  const params = new URLSearchParams(location.search);
  const forcedHour = parseFloat(params.get('hour'));
  if (!isNaN(forcedHour)) {
    state.hourMode = 'manual';
    state.manualHour = forcedHour;
  }

  // آخر مكان زاره الزائر، وإلا المكان اللي في اللينك، وإلا الجيزة
  let startId = (location.hash || '').slice(1);
  if (!startId) {
    try {
      startId = localStorage.getItem('misr360.lastPlace') || '';
    } catch (error) {
      startId = '';
    }
  }
  loadLandmark(startId || 'giza');
  updateModeButton();
  updateVisitedCount();

  // لينكات بتشغّل الجولة على طول: ?tour=1 جولة، ?quick=1 زيارة سريعة
  if (params.get('compare')) {
    setComparePlace(params.get('compare'));
  }
  /* ?offline=1 بيبدأ تحميل الأوفلاين على طول (مفيد للينك واختبار التحقق). */
  if (params.get('offline') === '1') {
    setTimeout(function () {
      const button = document.getElementById('offlineBtn') || document.querySelector('[data-act="offline"]');
      if (button) {
        downloadForOffline(button);
      }
    }, 600);
  }

  /* النسخة المخصصة (١٧٦): ?brand=اسم ملف بيقرا منه الاسم واللوجو والألوان،
     عشان أي عميل يبقى ليه نسخة بألوانه من غير ما نلمس الكود. */
  if (params.get('brand')) {
    applyBrand(params.get('brand'));
  }

  /* نسخة تجريبية (١٧٣): ?demo=1 بتخلي الموقع على مشهد واحد كعينة مجانية
     لمكتب سياحة، وباقي المشاهد بتختفي من التبويبات. */
  if (params.get('demo') === '1') {
    startDemo();
  }

  /* ?mode=walk بيفتح على وضع المشي على طول (مفيد للينك مشترك أو لاختبار). */
  if (params.get('mode') === 'walk') {
    setCameraMode(camera, 'walk');
    updateModeButton();
  }
  if (params.get('tour') === '1') {
    startTour('tour');
  } else if (params.get('quick') === '1') {
    startTour('quick');
  }

  /* إشعار «بقيت أوفلاين» (٣٩١) */
  window.addEventListener('offline', function () {
    showToast('بقيت أوفلاين. الصفحات المحفوظة هتفضل شغالة.');
  });
  window.addEventListener('online', function () {
    showToast('النت رجع.');
  });

  window.addEventListener('hashchange', function () {
    const id = location.hash.slice(1);
    if (id && id !== state.landmark.id) {
      loadLandmark(id);
    }
  });

  // وضع التصوير من اللينك (?photo=1) — بيخفي الواجهة كلها للتصوير أو الفيديو
  if (params.get('photo') === '1') {
    document.body.classList.add('photo-mode');
  }

  // لوحة خطة الرحلة موجودة في plan.js
  if (typeof setupPlan === 'function') {
    setupPlan();
  }

  // اختبارات سريعة: ?test=1 (بتفتح js/tests.js وبتشغلها)
  if (params.get('test') === '1') {
    const script = document.createElement('script');
    script.src = 'js/tests.js';
    script.onload = function () {
      runTests();
    };
    document.body.appendChild(script);
  }
}

start();

/* بانر انقطاع النت (٦٦٤): بيظهر لما الزائر يبقى أوفلاين وهو بيتنقل في الخطة. */
(function offlineBanner() {
  const banner = document.createElement('div');
  banner.className = 'offline-banner';
  banner.setAttribute('role', 'status');
  banner.textContent = 'النت قطع — اللي محفوظ على جهازك شغال، والخطة اللي لسه ماحفظتهاش ممكن تضيع لو قفلت الصفحة.';
  banner.hidden = navigator.onLine;
  document.body.appendChild(banner);
  window.addEventListener('offline', function () { banner.hidden = false; });
  window.addEventListener('online', function () { banner.hidden = true; });
})();
