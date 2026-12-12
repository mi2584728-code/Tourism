/* ==========================================================================
   qr.js — مولّد كود QR صغير من غير أي مكتبة.
   بيستخدم الوضع الثنائي (byte) ومستوى تصحيح الأخطاء L (بيتحمل ٧٪ تلف)،
   وبيختار أصغر إصدار (version) يكفي اللينك.

   الخطوات بالترتيب:
   ١) نحوّل النص لبتات: ٤ بت وضع + ٨ أو ١٦ بت طول + بيانات.
   ٢) نقسّمه بلوكات ونحسب لكل بلوك كود تصحيح خطأ (Reed–Solomon على GF(256)).
   ٣) نرسم المصفوفة: أنماط الزوايا والتوقيت والمحاذاة، وبعدها البيانات بمسار متعرّج.
   ٤) نجرّب ٨ أقنعة (masks) ونختار الأقل عقابًا، ونكتب معلومات التنسيق.
   ========================================================================== */

// جدول مستوى L: [عدد الكودات الكلي، كود تصحيح لكل بلوك، بلوكات ج١، بيانات/بلوك ج١، بلوكات ج٢، بيانات/بلوك ج٢]
const QR_TABLE = {
  1: [26, 7, 1, 19, 0, 0],
  2: [44, 10, 1, 34, 0, 0],
  3: [70, 15, 1, 55, 0, 0],
  4: [100, 20, 1, 80, 0, 0],
  5: [134, 26, 1, 108, 0, 0],
  6: [172, 18, 2, 68, 0, 0],
  7: [196, 20, 2, 78, 0, 0],
  8: [242, 24, 2, 97, 0, 0],
  9: [292, 30, 2, 116, 0, 0],
  10: [346, 18, 2, 68, 2, 69]
};

const QR_ALIGN = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
  6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
};

// ضرب في GF(256) بمعامل ٠x11D (كثير الحدود القياسي لكود QR)
function gfMul(a, b) {
  let result = 0;
  for (let i = 0; i < 8; i++) {
    if (b & 1) {
      result ^= a;
    }
    const high = a & 0x80;
    a = (a << 1) & 0xff;
    if (high) {
      a ^= 0x1d;
    }
    b >>= 1;
  }
  return result;
}

/* كثير حدود المولّد لعدد كودات تصحيح معين:
   (x − α⁰)(x − α¹)…(x − α^(n−1))، وبنحسب α^i بالضرب المتكرر جوّه GF(256)
   لأن α^i بيتعدى ٢٥٥ بسرعة. */
function rsGenerator(degree) {
  let poly = [1];
  let root = 1;
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
    root = gfMul(root, 2);
  }
  return poly;
}

// كود تصحيح بلوك واحد (قسمة كثيرات حدود)
function rsEncode(data, ecLength) {
  const gen = rsGenerator(ecLength);
  const result = new Array(ecLength).fill(0);
  data.forEach(function (byte) {
    const factor = byte ^ result[0];
    result.shift();
    result.push(0);
    for (let i = 0; i < ecLength; i++) {
      result[i] ^= gfMul(gen[i + 1], factor);
    }
  });
  return result;
}

function utf8Bytes(text) {
  const bytes = [];
  for (const char of unescape(encodeURIComponent(text))) {
    bytes.push(char.charCodeAt(0));
  }
  return bytes;
}

// ١) البتات
function dataBits(text, version) {
  const bytes = utf8Bytes(text);
  const countBits = version < 10 ? 8 : 16;
  const bits = [];
  function push(value, length) {
    for (let i = length - 1; i >= 0; i--) {
      bits.push((value >> i) & 1);
    }
  }
  push(4, 4);
  push(bytes.length, countBits);
  bytes.forEach(function (byte) {
    push(byte, 8);
  });
  return bits;
}

function pickVersion(text) {
  const needed = utf8Bytes(text).length + 2;
  for (let version = 1; version <= 10; version++) {
    const dataCodewords = QR_TABLE[version][2] * QR_TABLE[version][3] + QR_TABLE[version][4] * QR_TABLE[version][5];
    if (needed <= dataCodewords) {
      return version;
    }
  }
  return 10;
}

// ٢) الكودات النهائية بعد التقسيم والتصحيح والدمج
function codewords(text, version) {
  const spec = QR_TABLE[version];
  const ecPerBlock = spec[1];
  const dataTotal = spec[2] * spec[3] + spec[4] * spec[5];
  const bits = dataBits(text, version);

  const capacity = dataTotal * 8;
  const terminator = Math.min(4, capacity - bits.length);
  for (let i = 0; i < terminator; i++) {
    bits.push(0);
  }
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | bits[i + j];
    }
    data.push(byte);
  }
  const pads = [0xec, 0x11];
  let padIndex = 0;
  while (data.length < dataTotal) {
    data.push(pads[padIndex % 2]);
    padIndex++;
  }

  const blocks = [];
  let offset = 0;
  for (let i = 0; i < spec[2]; i++) {
    blocks.push(data.slice(offset, offset + spec[3]));
    offset += spec[3];
  }
  for (let i = 0; i < spec[4]; i++) {
    blocks.push(data.slice(offset, offset + spec[5]));
    offset += spec[5];
  }

  const ecBlocks = blocks.map(function (block) {
    return rsEncode(block, ecPerBlock);
  });

  const out = [];
  const maxData = Math.max.apply(null, blocks.map(function (block) { return block.length; }));
  for (let i = 0; i < maxData; i++) {
    blocks.forEach(function (block) {
      if (i < block.length) {
        out.push(block[i]);
      }
    });
  }
  for (let i = 0; i < ecPerBlock; i++) {
    ecBlocks.forEach(function (block) {
      out.push(block[i]);
    });
  }
  return out;
}

// ٣) المصفوفة
function emptyMatrix(size, fill) {
  return Array.from({ length: size }, function () {
    return new Array(size).fill(fill === undefined ? null : fill);
  });
}

/* كل مصفوفة معاها مصفوفة تانية بتعلّم خلايا الأنماط الثابتة،
   عشان الأقنعة ما تلمسهاش (matrix.reserved). */

function markReserved(matrix, row, col) {
  if (matrix.reserved && row >= 0 && col >= 0 && row < matrix.length && col < matrix.length) {
    matrix.reserved[row][col] = true;
  }
}

function placeFinder(matrix, row, col) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = row + r;
      const cc = col + c;
      if (rr < 0 || cc < 0 || rr >= matrix.length || cc >= matrix.length) {
        continue;
      }
      const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const ring = (r === 0 || r === 6 || c === 0 || c === 6);
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      matrix[rr][cc] = inside && (ring || core) ? 1 : 0;
      markReserved(matrix, rr, cc);
    }
  }
}

function placeFunctionPatterns(matrix, version) {
  const size = matrix.length;
  placeFinder(matrix, 0, 0);
  placeFinder(matrix, 0, size - 7);
  placeFinder(matrix, size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0 ? 1 : 0;
    matrix[i][6] = i % 2 === 0 ? 1 : 0;
    markReserved(matrix, 6, i);
    markReserved(matrix, i, 6);
  }

  QR_ALIGN[version].forEach(function (row) {
    QR_ALIGN[version].forEach(function (col) {
      if (matrix[row][col] !== null) {
        return;
      }
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const edge = Math.max(Math.abs(r), Math.abs(c));
          matrix[row + r][col + c] = edge === 1 ? 0 : 1;
          markReserved(matrix, row + r, col + c);
        }
      }
    });
  });

  matrix[size - 8][8] = 1;   // الخلية الغامقة الثابتة
  markReserved(matrix, size - 8, 8);
  reserveFormat(matrix);
}

function reserveFormat(matrix) {
  const size = matrix.length;
  for (let i = 0; i < 9; i++) {
    if (matrix[8][i] === null) { matrix[8][i] = 0; }
    if (matrix[i][8] === null) { matrix[i][8] = 0; }
    markReserved(matrix, 8, i);
    markReserved(matrix, i, 8);
  }
  // النسخة التانية: ٧ بتات رأسيًا (صفوف size-1…size-7) و٨ بتات أفقيًا (أعمدة size-8…size-1)
  for (let i = 0; i < 7; i++) {
    matrix[size - 1 - i][8] = 0;
    markReserved(matrix, size - 1 - i, 8);
  }
  for (let i = 7; i < 15; i++) {
    matrix[8][size - 15 + i] = 0;
    markReserved(matrix, 8, size - 15 + i);
  }
}

function isFunctionCell(matrix, row, col) {
  return !!(matrix.reserved && matrix.reserved[row] && matrix.reserved[row][col]);
}

function placeData(matrix, version, codewordsList) {
  const size = matrix.length;
  const bits = [];
  codewordsList.forEach(function (byte) {
    for (let i = 7; i >= 0; i--) {
      bits.push((byte >> i) & 1);
    }
  });

  let index = 0;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) {
      col--;
    }
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let c = 0; c < 2; c++) {
        const cc = col - c;
        if (isFunctionCell(matrix, row, cc)) {
          continue;
        }
        matrix[row][cc] = index < bits.length ? bits[index] : 0;
        index++;
      }
    }
    upward = !upward;
  }
}

const MASKS = [
  function (row, col) { return (row + col) % 2 === 0; },
  function (row) { return row % 2 === 0; },
  function (row, col) { return col % 3 === 0; },
  function (row, col) { return (row + col) % 3 === 0; },
  function (row, col) { return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0; },
  function (row, col) { return ((row * col) % 2) + ((row * col) % 3) === 0; },
  function (row, col) { return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0; },
  function (row, col) { return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0; }
];

function penalty(matrix) {
  const size = matrix.length;
  let score = 0;

  for (let row = 0; row < size; row++) {
    let run = 1;
    for (let col = 1; col < size; col++) {
      if (matrix[row][col] === matrix[row][col - 1]) {
        run++;
        if (run === 5) { score += 3; } else if (run > 5) { score++; }
      } else {
        run = 1;
      }
    }
  }

  for (let col = 0; col < size; col++) {
    let run = 1;
    for (let row = 1; row < size; row++) {
      if (matrix[row][col] === matrix[row - 1][col]) {
        run++;
        if (run === 5) { score += 3; } else if (run > 5) { score++; }
      } else {
        run = 1;
      }
    }
  }

  for (let row = 0; row < size - 1; row++) {
    for (let col = 0; col < size - 1; col++) {
      const value = matrix[row][col];
      if (value === matrix[row][col + 1] && value === matrix[row + 1][col] && value === matrix[row + 1][col + 1]) {
        score += 3;
      }
    }
  }

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size - 10; col++) {
      const pattern = matrix[row].slice(col, col + 11).join('');
      if (pattern === '10111010000' || pattern === '00001011101') {
        score += 40;
      }
    }
  }

  for (let col = 0; col < size; col++) {
    for (let row = 0; row < size - 10; row++) {
      let pattern = '';
      for (let i = 0; i < 11; i++) {
        pattern += matrix[row + i][col];
      }
      if (pattern === '10111010000' || pattern === '00001011101') {
        score += 40;
      }
    }
  }

  const dark = matrix.reduce(function (sum, row) {
    return sum + row.filter(function (cell) { return cell === 1; }).length;
  }, 0);
  const ratio = Math.abs((dark * 100) / (size * size) - 50);
  score += Math.floor(ratio / 5) * 10;
  return score;
}

function bchFormat(mask) {
  const data = (1 << 3) | mask; // 01 = مستوى L
  let value = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((value >> i) & 1) {
      value ^= 0x537 << (i - 10);
    }
  }
  return ((data << 10) | value) ^ 0x5412;
}

function writeFormat(matrix, mask) {
  const size = matrix.length;
  const bits = bchFormat(mask);
  for (let i = 0; i < 15; i++) {
    // بنكتب من أعلى بت (١٤) لأقل بت، لأن الترتيب القياسي في QR كده
    const bit = (bits >> (14 - i)) & 1;
    if (i < 6) {
      matrix[8][i] = bit;
    } else if (i < 8) {
      matrix[8][i + 1] = bit;
    } else if (i === 8) {
      matrix[7][8] = bit;
    } else {
      matrix[14 - i][8] = bit;
    }

    // النسخة التانية: البتات ٠–٦ رأسيًا في العمود ٨، والبتات ٧–١٤ أفقيًا على صف ٨
    if (i < 7) {
      matrix[size - 1 - i][8] = bit;
    } else {
      matrix[8][size - 15 + i] = bit;
    }
  }
  matrix[size - 8][8] = 1;
}

function writeVersion(matrix, version) {
  if (version < 7) {
    return;
  }
  let value = version << 12;
  for (let i = 17; i >= 12; i--) {
    if ((value >> i) & 1) {
      value ^= 0x1f25 << (i - 12);
    }
  }
  const bits = (version << 12) | value;
  const size = matrix.length;
  for (let i = 0; i < 18; i++) {
    const bit = (bits >> (17 - i)) & 1;
    const row = Math.floor(i / 3);
    const col = i % 3;
    matrix[row][size - 11 + col] = bit;
    matrix[size - 11 + col][row] = bit;
    markReserved(matrix, row, size - 11 + col);
    markReserved(matrix, size - 11 + col, row);
  }
}

/* الدالة الرئيسية: بترجع مصفوفة 0/1 */
function qrMatrix(text) {
  const version = pickVersion(text);
  const size = 17 + version * 4;
  const base = emptyMatrix(size);
  base.reserved = emptyMatrix(size, false);
  placeFunctionPatterns(base, version);
  placeData(base, version, codewords(text, version));

  let best = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map(function (row) { return row.slice(); });
    candidate.reserved = base.reserved;
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (isFunctionCell(candidate, row, col)) {
          continue;
        }
        if (MASKS[mask](row, col)) {
          candidate[row][col] ^= 1;
        }
      }
    }
    writeFormat(candidate, mask);
    writeVersion(candidate, version);
    const score = penalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}

/* بترسم الكود كـSVG جاهز للطباعة.
   بنسيب هامش أبيض ٤ خلايا (quiet zone) لأن أي ماسح محتاجه عشان يقرأ الكود. */
function qrSvg(text, sizePx) {
  const matrix = qrMatrix(text);
  const margin = 4;
  const total = matrix.length + margin * 2;
  const cells = matrix.map(function (row, rowIndex) {
    return row.map(function (cell, colIndex) {
      return cell ? '<rect x="' + (colIndex + margin) + '" y="' + (rowIndex + margin) + '" width="1" height="1"/>' : '';
    }).join('');
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total +
    '" width="' + sizePx + '" height="' + sizePx + '" shape-rendering="crispEdges" role="img" aria-label="كود QR يفتح الخطة">' +
    '<rect width="100%" height="100%" fill="#fff"/>' +
    '<g fill="#000">' + cells + '</g></svg>';
}
