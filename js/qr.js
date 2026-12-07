/* Generador de códigos QR (modo byte, corrección M, versiones 1 a 10) sin dependencias. */
(function (global) {
  "use strict";
  // Por versión (nivel M): [codewords totales, codewords ECC por bloque, número de bloques]
  var SPEC = [null, [26, 10, 1], [44, 16, 1], [70, 26, 1], [100, 18, 2], [134, 24, 2], [172, 16, 4],
              [196, 18, 4], [242, 22, 2, 2], [292, 22, 3, 2], [346, 26, 4, 1]];
  // Versiones 8–10 tienen dos grupos de bloques: [total, ecc, bloquesG1, bloquesG2]
  var ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  var EXP = new Array(512), LOG = new Array(256);
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function gmul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function rsGen(n) { var g = [1]; for (var i = 0; i < n; i++) { var ng = new Array(g.length + 1).fill(0);
      for (var j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= gmul(g[j], EXP[i]); } g = ng; } return g; }
  function rsEcc(data, n) { var g = rsGen(n), r = data.concat(new Array(n).fill(0));
    for (var i = 0; i < data.length; i++) { var c = r[i]; if (c) for (var j = 0; j < g.length; j++) r[i + j] ^= gmul(g[j], c); }
    return r.slice(data.length); }

  function blocksFor(v) {
    var s = SPEC[v], total = s[0], ecc = s[1], nb, sizes = [];
    if (s.length === 3) { nb = s[2]; var dataTotal = total - ecc * nb; for (var i = 0; i < nb; i++) sizes.push(dataTotal / nb); }
    else { nb = s[2] + s[3]; var dt = total - ecc * nb, short = Math.floor(dt / nb);
      for (i = 0; i < s[2]; i++) sizes.push(short); for (i = 0; i < s[3]; i++) sizes.push(short + 1); }
    return { ecc: ecc, sizes: sizes, data: sizes.reduce(function (a, b) { return a + b; }, 0) };
  }

  function encode(text) {
    var bytes = Array.from(new TextEncoder().encode(text)), v, b;
    for (v = 1; v <= 10; v++) { b = blocksFor(v); var cap = b.data * 8 - 4 - (v < 10 ? 8 : 16); if (bytes.length * 8 <= cap) break; }
    if (v > 10) throw new Error("Texto demasiado largo para el QR");
    var bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (x) { put(x, 8); });
    var capBits = b.data * 8; put(0, Math.min(4, capBits - bits.length));
    while (bits.length % 8) bits.push(0);
    var data = []; for (var i = 0; i < bits.length; i += 8) { var x = 0; for (var j = 0; j < 8; j++) x = (x << 1) | bits[i + j]; data.push(x); }
    for (var pad = 0; data.length < b.data; pad++) data.push(pad % 2 ? 0x11 : 0xec);
    // Bloques e intercalado
    var blocks = [], eccs = [], off = 0;
    b.sizes.forEach(function (sz) { var d = data.slice(off, off + sz); off += sz; blocks.push(d); eccs.push(rsEcc(d, b.ecc)); });
    var out = [], maxLen = Math.max.apply(null, b.sizes);
    for (i = 0; i < maxLen; i++) blocks.forEach(function (bl) { if (i < bl.length) out.push(bl[i]); });
    for (i = 0; i < b.ecc; i++) eccs.forEach(function (e) { out.push(e[i]); });
    return { version: v, codewords: out };
  }

  function build(text) {
    var enc = encode(text), v = enc.version, n = 17 + 4 * v;
    var m = [], fn = [];
    for (var r = 0; r < n; r++) { m.push(new Array(n).fill(false)); fn.push(new Array(n).fill(false)); }
    function set(r, c, val) { m[r][c] = val; fn[r][c] = true; }
    function finder(r0, c0) {
      for (var dr = -1; dr <= 7; dr++) for (var dc = -1; dc <= 7; dc++) {
        var r = r0 + dr, c = c0 + dc; if (r < 0 || c < 0 || r >= n || c >= n) continue;
        var on = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        set(r, c, on);
      }
    }
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
    for (var i = 8; i < n - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    var al = ALIGN[v];
    al.forEach(function (ar) { al.forEach(function (ac) {
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === n - 7) || (ar === n - 7 && ac === 6)) return;
      for (var dr = -2; dr <= 2; dr++) for (var dc = -2; dc <= 2; dc++) set(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }); });
    set(n - 8, 8, true); // módulo oscuro
    // Reserva de áreas de formato
    for (i = 0; i < 9; i++) { if (!fn[8][i]) set(8, i, false); if (!fn[i][8]) set(i, 8, false); }
    for (i = 0; i < 8; i++) { set(8, n - 1 - i, false); set(n - 1 - i, 8, false); }
    // Información de versión (v >= 7)
    if (v >= 7) {
      var rem = v; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var vb = (v << 12) | rem;
      for (i = 0; i < 18; i++) { var bit = ((vb >>> i) & 1) === 1, a = n - 11 + (i % 3), bb = Math.floor(i / 3); set(a, bb, bit); set(bb, a, bit); }
    }
    // Datos en zigzag
    var bitsArr = []; enc.codewords.forEach(function (cw) { for (var k = 7; k >= 0; k--) bitsArr.push((cw >>> k) & 1); });
    var idx = 0;
    for (var right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < n; vert++) for (var j = 0; j < 2; j++) {
        var c = right - j, upward = ((right + 1) & 2) === 0, rr = upward ? n - 1 - vert : vert;
        if (!fn[rr][c]) { m[rr][c] = idx < bitsArr.length ? bitsArr[idx] === 1 : false; idx++; }
      }
    }
    // Máscara con menor penalización
    var best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var mm = m.map(function (row) { return row.slice(); });
      applyMask(mm, fn, mask, n); drawFormat(mm, mask, n);
      var sc = penalty(mm, n); if (sc < bestScore) { bestScore = sc; best = mm; }
    }
    return best;
  }

  function applyMask(m, fn, mask, n) {
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      if (fn[r][c]) continue; var inv;
      switch (mask) {
        case 0: inv = (r + c) % 2 === 0; break; case 1: inv = r % 2 === 0; break; case 2: inv = c % 3 === 0; break;
        case 3: inv = (r + c) % 3 === 0; break; case 4: inv = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
        case 5: inv = (r * c) % 2 + (r * c) % 3 === 0; break; case 6: inv = ((r * c) % 2 + (r * c) % 3) % 2 === 0; break;
        default: inv = ((r + c) % 2 + (r * c) % 3) % 2 === 0;
      }
      if (inv) m[r][c] = !m[r][c];
    }
  }
  function drawFormat(m, mask, n) {
    var data = (0 << 3) | mask; // nivel M = 00
    var rem = data; for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var bits = ((data << 10) | rem) ^ 0x5412;
    function b(i) { return ((bits >>> i) & 1) === 1; }
    // m[fila][columna]
    for (i = 0; i <= 5; i++) m[i][8] = b(i);
    m[7][8] = b(6); m[8][8] = b(7); m[8][7] = b(8);
    for (i = 9; i < 15; i++) m[8][14 - i] = b(i);
    for (i = 0; i < 8; i++) m[8][n - 1 - i] = b(i);
    for (i = 8; i < 15; i++) m[n - 15 + i][8] = b(i);
    m[n - 8][8] = true;
  }
  function penalty(m, n) {
    var s = 0, r, c, run, dark = 0;
    for (r = 0; r < n; r++) { run = 1; for (c = 1; c < n; c++) { if (m[r][c] === m[r][c - 1]) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } }
    for (c = 0; c < n; c++) { run = 1; for (r = 1; r < n; r++) { if (m[r][c] === m[r - 1][c]) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } }
    for (r = 0; r < n - 1; r++) for (c = 0; c < n - 1; c++) { var v = m[r][c]; if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) s += 3; }
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (m[r][c]) dark++;
    s += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    return s;
  }

  global.QR = {
    matrix: build,
    svg: function (text, size, color) {
      var m = build(text), n = m.length, q = 2, d = "";
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) d += "M" + (c + q) + "," + (r + q) + "h1v1h-1z";
      var dim = n + 2 * q;
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + " " + dim + '" width="' + (size || 120) + '" height="' + (size || 120) +
        '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="' + (color || "#0E2A47") + '" d="' + d + '"/></svg>';
    },
    draw: function (ctx, text, x, y, size, color) {
      var m = build(text), n = m.length, q = 2, cell = size / (n + 2 * q);
      ctx.fillStyle = "#fff"; ctx.fillRect(x, y, size, size); ctx.fillStyle = color || "#0E2A47";
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) ctx.fillRect(x + (c + q) * cell, y + (r + q) * cell, cell * 1.04, cell * 1.04);
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
