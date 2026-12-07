/* Certificado oficial PROCISA Ecuador: dibujo en lienzo (A4 horizontal) y PDF con pdf-lib. */
(function (global) {
  "use strict";
  var W = 297, H = 210, S = 12;              // milímetros y píxeles por milímetro (~300 ppp)
  var NAVY = "#0E2A47", GOLD = "#B8913A", GOLD2 = "#8A6D2B", SLATE = "#4A5868", INK = "#14202E";
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var PT = 0.3528; // mm por punto tipográfico

  var fontsReady = null;
  function loadFonts() {
    if (fontsReady) return fontsReady;
    var defs = [["Cardo", "fonts/Cardo-Regular.ttf", { weight: "400" }], ["Cardo", "fonts/Cardo-Bold.ttf", { weight: "700" }],
                ["Cardo", "fonts/Cardo-Italic.ttf", { style: "italic", weight: "400" }], ["Montserrat", "fonts/Montserrat.ttf", { weight: "100 900" }]];
    fontsReady = Promise.all(defs.map(function (d) {
      var f = new FontFace(d[0], "url(" + d[1] + ")", d[2]);
      return f.load().then(function (ff) { document.fonts.add(ff); }).catch(function () {});
    }));
    return fontsReady;
  }
  function loadImg(src) {
    return new Promise(function (res) {
      if (!src) return res(null);
      var im = new Image(); if (/^https?:/.test(src) && src.indexOf(location.origin) !== 0) im.crossOrigin = "anonymous";
      im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src;
    });
  }
  function fecha(iso) { var d = new Date(String(iso).replace(" ", "T")); return d.getDate() + " de " + MESES[d.getMonth()] + " de " + d.getFullYear(); }
  function fechaCorta(iso) { var d = new Date(String(iso).replace(" ", "T")); return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + d.getFullYear(); }
  function horasTxt(h) { h = +h; var t = String(Math.round(h * 100) / 100).replace(".", ","); return t + (h === 1 ? " hora" : " horas"); }

  function font(ctx, family, sizePt, weight, style) {
    ctx.font = (style || "normal") + " " + (weight || 400) + " " + (sizePt * PT).toFixed(3) + "px " + family + (family === "Cardo" ? ", Georgia, serif" : ", Arial, sans-serif");
  }
  function spaced(ctx, text, x, y, spacingEm, align) {
    var em = parseFloat(ctx.font.match(/([\d.]+)px/)[1]), sp = spacingEm * em, chars = Array.from(text);
    var widths = chars.map(function (c) { return ctx.measureText(c).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + sp * (chars.length - 1);
    var cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x, prev = ctx.textAlign; ctx.textAlign = "left";
    chars.forEach(function (c, i) { ctx.fillText(c, cx, y); cx += widths[i] + sp; }); ctx.textAlign = prev;
    return total;
  }
  function wrap(ctx, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  // Texto con tramos en negrita, centrado: runs = [[texto, peso], ...]
  function runs(ctx, parts, cx, y, sizePt, color, boldColor) {
    var widths = parts.map(function (p) { font(ctx, "Montserrat", sizePt, p[1]); return ctx.measureText(p[0]).width; });
    var x = cx - widths.reduce(function (a, b) { return a + b; }, 0) / 2; ctx.textAlign = "left";
    parts.forEach(function (p, i) { font(ctx, "Montserrat", sizePt, p[1]); ctx.fillStyle = p[1] >= 700 ? (boldColor || INK) : color; ctx.fillText(p[0], x, y); x += widths[i]; });
    ctx.textAlign = "center";
  }

  async function draw(d) {
    await loadFonts();
    var base = d.base || "";
    var imgs = await Promise.all([loadImg(base + "img/brand/logo_procisa.png"), loadImg(base + "img/brand/marca_agua_cicsa.png")]
      .concat((d.firmantes || []).map(function (f) { return loadImg(f.firma_url); })));
    var logo = imgs[0], wm = imgs[1], firmas = imgs.slice(2);
    var cv = document.createElement("canvas"); cv.width = W * S; cv.height = H * S;
    var ctx = cv.getContext("2d"); ctx.scale(S, S);
    var mm = function (v) { return v; };
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);

    // Marca de agua CICSA
    if (wm) { var ww = 190, wh = ww * wm.height / wm.width; ctx.save(); ctx.globalAlpha = +d.opacidad || 0.09;
      ctx.drawImage(wm, (W - ww) / 2, (H - wh) / 2 + 5, ww, wh); ctx.restore(); }

    // Marcos
    ctx.strokeStyle = NAVY; ctx.lineWidth = 3.2; ctx.strokeRect(7 + 1.6, 7 + 1.6, W - 14 - 3.2, H - 14 - 3.2);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 0.6; ctx.strokeRect(12 + 0.3, 12 + 0.3, W - 24 - 0.6, H - 24 - 0.6);
    ctx.strokeStyle = "#D9C08A"; ctx.lineWidth = 0.2; ctx.strokeRect(13.4, 13.4, W - 26.8, H - 26.8);
    // Esquinas
    ctx.fillStyle = GOLD;
    [[9.5, 9.5, 1, 1], [W - 9.5, 9.5, -1, 1], [9.5, H - 9.5, 1, -1], [W - 9.5, H - 9.5, -1, -1]].forEach(function (c) {
      var x = c[0], y = c[1], sx = c[2], sy = c[3];
      ctx.fillRect(sx > 0 ? x : x - 18, sy > 0 ? y : y - 1.4, 18, 1.4);
      ctx.fillRect(sx > 0 ? x : x - 1.4, sy > 0 ? y : y - 18, 1.4, 18);
      ctx.save(); ctx.translate(x + sx * 6.5, y + sy * 6.5); ctx.rotate(Math.PI / 4); ctx.fillRect(-1.45, -1.45, 2.9, 2.9); ctx.restore();
    });

    // Encabezado
    if (logo) { var lh = 15, lw = Math.min(92, lh * logo.width / logo.height); ctx.drawImage(logo, 24, 19, lw, lw * logo.height / logo.width); }
    ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
    font(ctx, "Cardo", 11, 700); ctx.fillStyle = NAVY; ctx.fillText("Plataforma de Formación", 273, 26);
    font(ctx, "Montserrat", 6.8, 600); ctx.fillStyle = GOLD2; spaced(ctx, "GRUPO CARSO – PROCISA ECUADOR", 273, 30.5, 0.26, "right");

    // Título
    ctx.textAlign = "center";
    font(ctx, "Cardo", 38, 700); ctx.fillStyle = NAVY; spaced(ctx, "CERTIFICADO", W / 2, 50, 0.18, "center");
    font(ctx, "Cardo", 15, 400, "italic"); ctx.fillStyle = GOLD2; ctx.fillText("de aprobación de capacitación", W / 2, 57.5);
    var g = ctx.createLinearGradient(W / 2 - 35, 0, W / 2 + 35, 0);
    g.addColorStop(0, "rgba(184,145,58,0)"); g.addColorStop(0.2, GOLD); g.addColorStop(0.8, GOLD); g.addColorStop(1, "rgba(184,145,58,0)");
    ctx.fillStyle = g; ctx.fillRect(W / 2 - 35, 61, 70, 0.5);

    // Cuerpo principal (columna izquierda, centro en x = 109)
    var cx = 109, maxW = 160;
    font(ctx, "Montserrat", 9.5, 400); ctx.fillStyle = SLATE; ctx.fillText("Se otorga el presente certificado a", cx, 72);
    var nombre = (d.nombres + " " + d.apellidos).trim(), size = 27;
    do { font(ctx, "Cardo", size, 700); size -= 1; } while (ctx.measureText(nombre).width > maxW && size > 14);
    ctx.fillStyle = NAVY; ctx.fillText(nombre, cx, 83);
    ctx.fillStyle = GOLD; ctx.fillRect(cx - 60, 85.5, 120, 0.35);
    runs(ctx, [["Cédula de identidad N.º ", 400], [d.cedula, 700]], cx, 91.5, 9.5, SLATE);
    font(ctx, "Montserrat", 9.5, 400); ctx.fillStyle = SLATE; ctx.fillText("por haber aprobado satisfactoriamente la capacitación", cx, 100);
    size = 17; var lines;
    do { font(ctx, "Cardo", size, 700); lines = wrap(ctx, d.curso, 156); size -= 1; } while (lines.length > 2 && size > 11);
    ctx.fillStyle = NAVY; var y = 107.5;
    lines.forEach(function (l) { ctx.fillText(l, cx, y); y += (size + 1) * PT * 1.2; });
    y += 1.5;
    runs(ctx, [["con una duración de ", 400], [horasTxt(d.horas), 700], [", desarrollada en la Plataforma de Formación", 400]], cx, y, 9, SLATE, NAVY);
    font(ctx, "Montserrat", 9, 400); ctx.fillStyle = SLATE;
    ctx.fillText("Grupo Carso – PROCISA Ecuador. " + (d.ciudad || "Quito") + ", " + fecha(d.emitido_at) + ".", cx, y + 4.8);

    // Temario
    var tx = 203, ty = 67;
    font(ctx, "Montserrat", 7.5, 700); ctx.textAlign = "left"; ctx.fillStyle = GOLD2; spaced(ctx, "TEMARIO", tx + 5, ty + 3, 0.18, "left");
    var ly = ty + 9, temas = String(d.temario || "").split(/\n+/).map(function (s) { return s.replace(/^[\s\-•]+/, "").trim(); }).filter(Boolean);
    temas.forEach(function (t, i) {
      if (ly > 150) return;
      font(ctx, "Montserrat", 8, 700); ctx.fillStyle = GOLD; ctx.fillText((i + 1) + ".", tx + 5, ly);
      font(ctx, "Montserrat", 8, 400); ctx.fillStyle = INK;
      wrap(ctx, t, 60).forEach(function (l, k) { if (ly <= 152) ctx.fillText(l, tx + 10, ly); ly += 3.8; });
      ly += 1.2;
    });
    ctx.fillStyle = GOLD; ctx.fillRect(tx, ty - 1, 0.5, Math.max(12, ly - ty - 2));

    // Firmas
    var fs = d.firmantes || [], sw = 62, gap = 12, area0 = 24, area1 = 273 - 72 - 8;
    var totalW = fs.length * sw + Math.max(0, fs.length - 1) * gap, sx = (area0 + area1) / 2 - totalW / 2;
    ctx.textAlign = "center";
    fs.forEach(function (f, i) {
      var x0 = sx + i * (sw + gap), mid = x0 + sw / 2, im = firmas[i];
      if (im) { var ih = 14, iw = Math.min(50, ih * im.width / im.height); ih = iw * im.height / im.width; ctx.drawImage(im, mid - iw / 2, 180 - ih, iw, ih); }
      ctx.fillStyle = NAVY; ctx.fillRect(x0 + 4, 181, sw - 8, 0.3);
      font(ctx, "Montserrat", 8.5, 700); ctx.fillText(f.nombre || "", mid, 185.5);
      font(ctx, "Montserrat", 7.5, 400); ctx.fillStyle = SLATE; ctx.fillText(f.cargo || "", mid, 189);
    });

    // Verificación
    QR.draw(ctx, d.url_verificacion, 201, 165, 25, NAVY);
    ctx.textAlign = "left"; var vx = 228.5;
    font(ctx, "Montserrat", 7.6, 700); ctx.fillStyle = NAVY; ctx.fillText(d.numero, vx, 171);
    font(ctx, "Montserrat", 6.8, 400); ctx.fillStyle = SLATE; ctx.fillText("Código de verificación", vx, 174.6);
    font(ctx, "Montserrat", 6.8, 700); ctx.fillStyle = INK; spaced(ctx, d.codigo, vx, 177.6, 0.06, "left");
    font(ctx, "Montserrat", 6.8, 400); ctx.fillStyle = SLATE;
    ctx.fillText("Emitido el " + fechaCorta(d.emitido_at) + ". Verifique su", vx, 180.8);
    ctx.fillText("autenticidad escaneando el código QR.", vx, 183.8);

    if (d.estado === "anulado") {
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-24 * Math.PI / 180);
      font(ctx, "Montserrat", 96, 800); ctx.textAlign = "center"; ctx.fillStyle = "rgba(179,65,47,0.22)"; ctx.fillText("ANULADO", 0, 12);
      ctx.strokeStyle = "rgba(179,65,47,0.22)"; ctx.lineWidth = 3; var tw = ctx.measureText("ANULADO").width; ctx.strokeRect(-tw / 2 - 10, -26, tw + 20, 46);
      ctx.restore();
    }
    return cv;
  }

  var pdfLibReady = null;
  function loadPdfLib(base) {
    if (global.PDFLib) return Promise.resolve();
    if (!pdfLibReady) pdfLibReady = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = (base || "") + "vendor/pdf-lib.min.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
    return pdfLibReady;
  }

  async function pdf(d) {
    var cv = await draw(d);
    await loadPdfLib(d.base);
    var jpg = await new Promise(function (r) { cv.toBlob(r, "image/jpeg", 0.92); });
    var doc = await PDFLib.PDFDocument.create();
    doc.setTitle("Certificado " + d.numero); doc.setAuthor("PROCISA Ecuador S.A."); doc.setSubject(d.curso);
    doc.setCreator("Plataforma de Formación Grupo Carso – PROCISA Ecuador"); doc.setKeywords([d.numero, d.codigo]);
    var page = doc.addPage([841.89, 595.28]);
    var img = await doc.embedJpg(await jpg.arrayBuffer());
    page.drawImage(img, { x: 0, y: 0, width: 841.89, height: 595.28 });
    // Capa de texto invisible: permite buscar y copiar los datos del certificado
    var f = await doc.embedFont(PDFLib.StandardFonts.Helvetica), inv = { font: f, size: 6, opacity: 0, color: PDFLib.rgb(1, 1, 1) };
    [(d.nombres + " " + d.apellidos), "Cédula " + d.cedula, d.curso, horasTxt(d.horas), d.numero, d.codigo, fecha(d.emitido_at)]
      .forEach(function (t, i) { try { page.drawText(t, Object.assign({ x: 40, y: 40 + i * 8 }, inv)); } catch (e) {} });
    return new Blob([await doc.save()], { type: "application/pdf" });
  }

  global.CERT = { draw: draw, pdf: pdf, fecha: fecha, fechaCorta: fechaCorta, horasTxt: horasTxt };
})(window);
