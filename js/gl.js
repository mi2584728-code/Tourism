/* ==========================================================================
   gl.js — تجهيز WebGL: ترجمة الشيدرز (shaders)، بناء البرامج (programs)،
   ورفع المخازن (buffers) على كارت الشاشة.
   ========================================================================== */

// ترجمة شيدر واحد، ولو فيه غلط بنرميه برسالة واضحة
function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error('خطأ في الشيدر: ' + gl.getShaderInfoLog(shader));
  }
  return shader;
}

// برنامج = شيدر رؤوس (vertex) + شيدر ألوان (fragment) متوصلين ببعض
function createProgram(gl, vertexSource, fragmentSource) {
  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error('خطأ في ربط البرنامج: ' + gl.getProgramInfoLog(program));
  }
  return program;
}

// بنرفع بيانات الشكل مرة واحدة على الكارت، وبنحتفظ بعدد الرؤوس
function createMeshBuffer(gl, mesh) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
  return { buffer: buffer, count: mesh.count };
}

// بنجيب أماكن الـ uniforms مرة واحدة بدل كل فريم
function getUniforms(gl, program, names) {
  const uniforms = {};
  names.forEach(function (name) {
    uniforms[name] = gl.getUniformLocation(program, name);
  });
  return uniforms;
}

// بنوصّل مخزن الرؤوس بالـ attribute اللي في الشيدر
// كل رأس 6 أرقام: 3 للمكان + 3 لاتجاه السطح = 24 بايت
function bindAttributes(gl, program, meshBuffer) {
  const position = gl.getAttribLocation(program, 'aPosition');
  const normal = gl.getAttribLocation(program, 'aNormal');
  gl.bindBuffer(gl.ARRAY_BUFFER, meshBuffer.buffer);
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(normal);
  gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
}
