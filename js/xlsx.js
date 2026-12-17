/* Lectura y escritura de archivos Excel (.xlsx) sin dependencias externas. */
(function (global) {
  "use strict";
  var enc = new TextEncoder();
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n;
    for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xffffffff; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; })
                    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ""); }
  function colName(i) { var s = ""; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

  // ---------- ZIP (sin compresión) ----------
  function zip(files) {
    var parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var csize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, csize, true); e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }

  /* sheets: [{name, rows: [[...]], title?}] -> Blob .xlsx (encabezado en azul, columnas ajustadas, filtro) */
  function write(sheets) {
    var files = [], wbSheets = "", rels = "", ct = "";
    sheets.forEach(function (sh, si) {
      var rows = sh.title ? [[sh.title], []].concat(sh.rows) : sh.rows, hdr = sh.title ? 2 : 0, widths = [];
      var xml = rows.map(function (row, ri) {
        return '<row r="' + (ri + 1) + '">' + row.map(function (v, ci) {
          var ref = colName(ci) + (ri + 1), st = ri === hdr ? ' s="1"' : (sh.title && ri === 0 ? ' s="2"' : "");
          var len = String(v == null ? "" : v).length; widths[ci] = Math.min(60, Math.max(widths[ci] || 8, len + 2));
          if (v === null || v === undefined || v === "") return '<c r="' + ref + '"' + st + "/>";
          if (typeof v === "number" && isFinite(v)) return '<c r="' + ref + '"' + st + "><v>" + v + "</v></c>";
          return '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + "</t></is></c>";
        }).join("") + "</row>";
      }).join("");
      var ncols = Math.max.apply(null, rows.map(function (r) { return r.length; }).concat([1]));
      var cols = "<cols>" + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("") + "</cols>";
      var filter = rows.length > hdr + 1 ? '<autoFilter ref="A' + (hdr + 1) + ":" + colName(ncols - 1) + rows.length + '"/>' : "";
      files.push({ name: "xl/worksheets/sheet" + (si + 1) + ".xml", data:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + (hdr + 1) + '" topLeftCell="A' + (hdr + 2) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
        (widths.length ? cols : "") + "<sheetData>" + xml + "</sheetData>" + filter + "</worksheet>" });
      wbSheets += '<sheet name="' + esc(String(sh.name || "Hoja" + (si + 1)).replace(/[\\\/\?\*\[\]:]/g, " ").slice(0, 31)) + '" sheetId="' + (si + 1) + '" r:id="rId' + (si + 1) + '"/>';
      rels += '<Relationship Id="rId' + (si + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (si + 1) + '.xml"/>';
      ct += '<Override PartName="/xl/worksheets/sheet' + (si + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    });
    rels += '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    files.unshift(
      { name: "[Content_Types].xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ct + "</Types>" },
      { name: "_rels/.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: "xl/workbook.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + wbSheets + "</sheets></workbook>" },
      { name: "xl/_rels/workbook.xml.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels + "</Relationships>" },
      { name: "xl/styles.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="13"/><color rgb="FF0E2A47"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0E2A47"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="2" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
    );
    return zip(files);
  }

  // ---------- Lectura ----------
  async function inflate(data) {
    var ds = new DecompressionStream("deflate-raw");
    var out = await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();
    return new Uint8Array(out);
  }
  async function unzip(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), files = {}, eocd = -1;
    for (var i = u8.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error("El archivo no es un Excel (.xlsx) válido.");
    var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true),
          xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), loff = dv.getUint32(p + 42, true);
      var name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      var lstart = loff + 30 + dv.getUint16(loff + 26, true) + dv.getUint16(loff + 28, true);
      files[name] = { method: method, data: u8.subarray(lstart, lstart + csize) };
      p += 46 + nlen + xlen + clen;
    }
    return { get: async function (name) { var f = files[name]; if (!f) return null;
      var d = f.method === 8 ? await inflate(f.data) : f.data; return dec.decode(d); }, names: Object.keys(files) };
  }
  function unesc(s) { return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(+d); }).replace(/&amp;/g, "&"); }
  function texts(xml) { var out = "", re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, m; while ((m = re.exec(xml))) out += m[1]; return unesc(out); }
  function colIndex(ref) { var letters = ref.replace(/\d+/g, ""), n = 0; for (var i = 0; i < letters.length; i++) n = n * 26 + letters.charCodeAt(i) - 64; return n - 1; }

  /* Devuelve las filas de la primera hoja como arreglos de texto */
  async function read(buf) {
    var z = await unzip(buf), shared = [];
    var ss = await z.get("xl/sharedStrings.xml");
    if (ss) { var re = /<si>([\s\S]*?)<\/si>/g, m; while ((m = re.exec(ss))) shared.push(texts(m[1])); }
    var wb = await z.get("xl/workbook.xml"), wbrels = await z.get("xl/_rels/workbook.xml.rels"), path = "xl/worksheets/sheet1.xml";
    if (wb && wbrels) {
      var rid = (/<sheet\b[^>]*r:id="([^"]+)"/.exec(wb) || [])[1];
      var rel = rid && new RegExp('<Relationship[^>]*Id="' + rid + '"[^>]*Target="([^"]+)"').exec(wbrels);
      if (!rel && rid) rel = new RegExp('<Relationship[^>]*Target="([^"]+)"[^>]*Id="' + rid + '"').exec(wbrels);
      if (rel) path = rel[1].replace(/^\//, "").replace(/^(?!xl\/)/, "xl/");
    }
    var sheet = await z.get(path); if (!sheet) throw new Error("No se encontró la hoja de cálculo.");
    var rows = [], rre = /<row\b[^>]*>([\s\S]*?)<\/row>/g, rm;
    while ((rm = rre.exec(sheet))) {
      var row = [], cre = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, cm;
      while ((cm = cre.exec(rm[1]))) {
        var attrs = cm[1], body = cm[2] || "", ref = (/\br="([A-Z]+\d+)"/.exec(attrs) || [])[1], t = (/\bt="(\w+)"/.exec(attrs) || [])[1];
        var v = (/<v>([\s\S]*?)<\/v>/.exec(body) || [])[1], val = "";
        if (t === "s") val = shared[+v] || ""; else if (t === "inlineStr") val = texts(body); else if (v != null) val = unesc(v);
        if (ref) row[colIndex(ref)] = val; else row.push(val);
      }
      for (var i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = "";
      rows.push(row);
    }
    return rows;
  }

  function download(blob, name) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  global.XLSX = { write: write, read: read, download: download, zip: zip };
})(typeof window !== "undefined" ? window : globalThis);
