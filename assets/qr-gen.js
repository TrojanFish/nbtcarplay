(function (global) {
  'use strict';

  // Self-contained ISO/IEC 18004 QR Code encoder (Byte mode, EC Level M, Versions 1-14).
  // Classic non-module script for 100% offline / file:// compatibility with zero external requests.

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGalois() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < degree; i++) {
      const next = new Uint8Array(poly.length + 1);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // EC Level M table (Versions 1..14):
  // [totalDataCW, ecCWPerBlock, g1Blocks, g1DataCW, g2Blocks, g2DataCW]
  const EC_M_SPECS = [
    null,
    [16, 10, 1, 16, 0, 0],
    [28, 16, 1, 28, 0, 0],
    [44, 26, 1, 44, 0, 0],
    [64, 18, 2, 32, 0, 0],
    [86, 24, 2, 43, 0, 0],
    [108, 16, 4, 27, 0, 0],
    [124, 18, 4, 31, 0, 0],
    [154, 22, 2, 38, 2, 39],
    [182, 22, 3, 36, 2, 37],
    [216, 26, 4, 43, 1, 44],
    [254, 30, 1, 50, 4, 51],
    [290, 22, 6, 36, 2, 37],
    [334, 22, 8, 37, 1, 38],
    [365, 24, 4, 40, 5, 41],
  ];

  const ALIGNMENT_CENTERS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
  ];

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(String(str || ''));
    }
    const raw = unescape(encodeURIComponent(String(str || '')));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function pickVersion(byteLen) {
    for (let v = 1; v < EC_M_SPECS.length; v++) {
      const countBits = v <= 9 ? 8 : 16;
      const capacityBits = EC_M_SPECS[v][0] * 8;
      if (4 + countBits + byteLen * 8 <= capacityBits) return v;
    }
    throw new Error('QR payload exceeds supported length');
  }

  function encodeDataCodewords(bytes, version) {
    const totalDataCW = EC_M_SPECS[version][0];
    const capacityBits = totalDataCW * 8;
    const countBits = version <= 9 ? 8 : 16;
    const bits = [];

    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    // Mode indicator: Byte mode = 0100
    pushBits(0b0100, 4);
    pushBits(bytes.length, countBits);
    for (let i = 0; i < bytes.length; i++) {
      pushBits(bytes[i], 8);
    }

    // Terminator (up to 4 zero bits)
    const termLen = Math.min(4, capacityBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);

    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = new Uint8Array(totalDataCW);
    let idx = 0;
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords[idx++] = b;
    }

    // Pad bytes: 0xEC, 0x11 alternating
    let padToggle = false;
    while (idx < totalDataCW) {
      codewords[idx++] = padToggle ? 0x11 : 0xec;
      padToggle = !padToggle;
    }
    return codewords;
  }

  function buildFinalCodewords(dataCW, version) {
    const [, ecPerBlock, g1Count, g1DataCW, g2Count, g2DataCW] = EC_M_SPECS[version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i++) {
      const blk = dataCW.subarray(offset, offset + g1DataCW);
      offset += g1DataCW;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlock));
    }
    for (let i = 0; i < g2Count; i++) {
      const blk = dataCW.subarray(offset, offset + g2DataCW);
      offset += g2DataCW;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlock));
    }

    const totalOut = dataCW.length + (g1Count + g2Count) * ecPerBlock;
    const out = new Uint8Array(totalOut);
    let pos = 0;
    const maxDataLen = Math.max(g1DataCW, g2DataCW);

    for (let col = 0; col < maxDataLen; col++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (col < dataBlocks[b].length) out[pos++] = dataBlocks[b][col];
      }
    }
    for (let col = 0; col < ecPerBlock; col++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        out[pos++] = ecBlocks[b][col];
      }
    }
    return out;
  }

  function makeMatrix(size) {
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    return { size, modules, isFunc };
  }

  function setFunctionModule(mat, r, c, dark) {
    if (r < 0 || c < 0 || r >= mat.size || c >= mat.size) return;
    mat.modules[r][c] = dark ? 1 : 0;
    mat.isFunc[r][c] = 1;
  }

  function drawFinder(mat, top, left) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= mat.size || c >= mat.size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunctionModule(mat, r, c, inOuter && (onBorder || inCore));
      }
    }
  }

  function drawAlignment(mat, cr, cc) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFunctionModule(mat, cr + dr, cc + dc, dist !== 1);
      }
    }
  }

  function reserveFormatAreas(mat) {
    const n = mat.size;
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunctionModule(mat, 8, i, false);
        setFunctionModule(mat, i, 8, false);
      }
    }
    for (let i = n - 8; i < n; i++) {
      setFunctionModule(mat, 8, i, false);
      setFunctionModule(mat, i, 8, false);
    }
    // Dark module
    setFunctionModule(mat, n - 8, 8, true);
  }

  function computeBch(data, gen, shift) {
    let rem = data << shift;
    const genDeg = Math.floor(Math.log2(gen));
    for (let i = 31; i >= genDeg; i--) {
      if ((rem >>> i) & 1) {
        rem ^= gen << (i - genDeg);
      }
    }
    return (data << shift) | rem;
  }

  function drawVersionInfo(mat, version) {
    if (version < 7) return;
    const bits = computeBch(version, 0x1f25, 12);
    const n = mat.size;
    for (let i = 0; i < 18; i++) {
      const dark = Boolean((bits >>> i) & 1);
      const a = n - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunctionModule(mat, a, b, dark);
      setFunctionModule(mat, b, a, dark);
    }
  }

  function drawFormatInfo(mat, mask) {
    // EC Level M = 00
    const data = (0b00 << 3) | mask;
    const bits = computeBch(data, 0x537, 10) ^ 0x5412;
    const n = mat.size;

    // Around top-left finder
    for (let i = 0; i <= 5; i++) setFunctionModule(mat, 8, i, Boolean((bits >>> (14 - i)) & 1));
    setFunctionModule(mat, 8, 7, Boolean((bits >>> 8) & 1));
    setFunctionModule(mat, 8, 8, Boolean((bits >>> 7) & 1));
    setFunctionModule(mat, 7, 8, Boolean((bits >>> 6) & 1));
    for (let i = 0; i <= 5; i++) setFunctionModule(mat, 5 - i, 8, Boolean((bits >>> (5 - i)) & 1));

    // Bottom-left and top-right
    for (let i = 0; i < 7; i++) setFunctionModule(mat, n - 1 - i, 8, Boolean((bits >>> (14 - i)) & 1));
    for (let i = 0; i < 8; i++) setFunctionModule(mat, 8, n - 8 + i, Boolean((bits >>> (7 - i)) & 1));
  }

  function placeCodewords(mat, codewords) {
    const n = mat.size;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;

    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < n; step++) {
        const r = upward ? n - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (mat.isFunc[r][c]) continue;
          let dark = 0;
          if (bitIdx < totalBits) {
            dark = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          mat.modules[r][c] = dark;
        }
      }
      upward = !upward;
    }
  }

  function maskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyMask(mat, mask) {
    const n = mat.size;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!mat.isFunc[r][c] && maskBit(mask, r, c)) {
          mat.modules[r][c] ^= 1;
        }
      }
    }
  }

  function penaltyScore(mat) {
    const n = mat.size;
    const m = mat.modules;
    let score = 0;

    // Rule 1: runs of 5+ same color in rows and columns
    for (let r = 0; r < n; r++) {
      let runColor = m[r][0];
      let runLen = 1;
      for (let c = 1; c < n; c++) {
        if (m[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = m[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let c = 0; c < n; c++) {
      let runColor = m[0][c];
      let runLen = 1;
      for (let r = 1; r < n; r++) {
        if (m[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = m[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }

    // Rule 2: 2x2 blocks of same color
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    // Rule 3: finder-like patterns 10111010000 or 00001011101
    for (let r = 0; r < n; r++) {
      for (let c = 0; c <= n - 11; c++) {
        const a = m[r][c] && !m[r][c + 1] && m[r][c + 2] && m[r][c + 3] && m[r][c + 4] && !m[r][c + 5] && m[r][c + 6] && !m[r][c + 7] && !m[r][c + 8] && !m[r][c + 9] && !m[r][c + 10];
        const b = !m[r][c] && !m[r][c + 1] && !m[r][c + 2] && !m[r][c + 3] && m[r][c + 4] && !m[r][c + 5] && m[r][c + 6] && m[r][c + 7] && m[r][c + 8] && !m[r][c + 9] && m[r][c + 10];
        if (a || b) score += 40;
      }
    }
    for (let c = 0; c < n; c++) {
      for (let r = 0; r <= n - 11; r++) {
        const a = m[r][c] && !m[r + 1][c] && m[r + 2][c] && m[r + 3][c] && m[r + 4][c] && !m[r + 5][c] && m[r + 6][c] && !m[r + 7][c] && !m[r + 8][c] && !m[r + 9][c] && !m[r + 10][c];
        const b = !m[r][c] && !m[r + 1][c] && !m[r + 2][c] && !m[r + 3][c] && m[r + 4][c] && !m[r + 5][c] && m[r + 6][c] && m[r + 7][c] && m[r + 8][c] && !m[r + 9][c] && m[r + 10][c];
        if (a || b) score += 40;
      }
    }

    // Rule 4: dark ratio balance
    let dark = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) dark += m[r][c];
    }
    const total = n * n;
    const k = Math.floor(Math.abs(dark * 20 - total * 10) / total);
    score += k * 10;

    return score;
  }

  function encode(text) {
    const bytes = toUtf8Bytes(text);
    const version = pickVersion(bytes.length);
    const size = version * 4 + 17;
    const dataCW = encodeDataCodewords(bytes, version);
    const finalCW = buildFinalCodewords(dataCW, version);

    const mat = makeMatrix(size);

    // Timing patterns first (so finders & alignments overwrite cleanly)
    for (let i = 0; i < size; i++) {
      setFunctionModule(mat, 6, i, i % 2 === 0);
      setFunctionModule(mat, i, 6, i % 2 === 0);
    }

    // Finder patterns + separators
    drawFinder(mat, 0, 0);
    drawFinder(mat, 0, size - 7);
    drawFinder(mat, size - 7, 0);

    // Alignment patterns
    const centers = ALIGNMENT_CENTERS[version];
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        const isTopLeft = i === 0 && j === 0;
        const isTopRight = i === 0 && j === centers.length - 1;
        const isBottomLeft = i === centers.length - 1 && j === 0;
        if (isTopLeft || isTopRight || isBottomLeft) continue;
        drawAlignment(mat, centers[i], centers[j]);
      }
    }

    reserveFormatAreas(mat);
    drawVersionInfo(mat, version);
    placeCodewords(mat, finalCW);

    let bestMask = 0;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      applyMask(mat, mask);
      drawFormatInfo(mat, mask);
      const score = penaltyScore(mat);
      if (score < bestScore) {
        bestScore = score;
        bestMask = mask;
      }
      applyMask(mat, mask);
    }

    applyMask(mat, bestMask);
    drawFormatInfo(mat, bestMask);

    return {
      version,
      size,
      mask: bestMask,
      modules: mat.modules,
    };
  }

  function drawToCanvas(ctx, qr, x, y, drawSize, options) {
    const opts = options || {};
    const quiet = opts.quietModules != null ? opts.quietModules : 3;
    const fg = opts.fg || '#0F172A';
    const bg = opts.bg || '#FFFFFF';
    const totalModules = qr.size + quiet * 2;
    const cell = Math.floor(drawSize / totalModules);
    const actualSize = cell * totalModules;
    const offsetX = Math.round(x + (drawSize - actualSize) / 2);
    const offsetY = Math.round(y + (drawSize - actualSize) / 2);

    ctx.fillStyle = bg;
    ctx.fillRect(x, y, drawSize, drawSize);

    ctx.fillStyle = fg;
    for (let r = 0; r < qr.size; r++) {
      const row = qr.modules[r];
      for (let c = 0; c < qr.size; c++) {
        if (row[c]) {
          ctx.fillRect(offsetX + (c + quiet) * cell, offsetY + (r + quiet) * cell, cell, cell);
        }
      }
    }
  }

  global.NBT_QR = {
    encode,
    drawToCanvas,
  };
})(typeof window !== 'undefined' ? window : globalThis);
