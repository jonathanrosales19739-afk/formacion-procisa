/* Plataforma de Formación PROCISA · descarga masiva de certificados (un ZIP con un PDF por certificado).
   Usa los mismos datos y el mismo diseño que la descarga individual; no modifica ningún registro. */
(function () {
  "use strict";
  var L = window.LMS, esc = L.esc, CFG = window.LMS_CONFIG || {};
  var corriendo = null;

  function limpio(s, n) { return String(s || "").normalize("NFC").replace(/[\\/:*?"<>|#%&{}$!'@`=+]/g, "").replace(/\s+/g, " ").trim().slice(0, n || 80).trim(); }
  function datos(r, opacidad) {
    return { base: "", nombres: r.snap_nombres, apellidos: r.snap_apellidos, cedula: r.snap_cedula, curso: r.snap_curso, temario: r.snap_temario, horas: r.snap_horas,
      emitido_at: r.emitido_at, numero: r.numero, codigo: r.codigo, ciudad: r.snap_ciudad, firmantes: r.snap_firmantes || [], estado: r.estado, opacidad: opacidad,
      url_verificacion: (CFG.publicUrl || (location.origin + location.pathname)).replace(/#.*$/, "").replace(/\/?$/, "/") + "#/verificar/" + r.codigo };
  }
  // Certificados que entran en la descarga: los que muestra el filtro; si no se filtró por estado, solo los vigentes
  L.certsParaZip = function () {
    var q = new URLSearchParams((location.hash.split("?")[1]) || "");
    var filas = (L._certs && L._certs.filas) || [];
    return q.get("estado") ? filas : filas.filter(function (r) { return r.estado === "vigente"; });
  };
  L.botonZip = function () {
    var n = L.certsParaZip().length;
    return '<button class="btn" data-act="certs-zip"' + (n ? "" : " disabled") + ' title="Un archivo ZIP con un PDF por certificado, ordenado en carpetas por curso. Respeta los filtros aplicados.">' +
      L.icon("descargar") + " Descargar " + (n === 1 ? "1 certificado" : n + " certificados") + "</button>";
  };

  function panel(html) {
    var p = document.getElementById("zip-prog");
    if (!p) { p = document.createElement("div"); p.id = "zip-prog"; p.className = "zip-prog"; var h = document.querySelector(".page-head"); h.parentNode.insertBefore(p, h.nextSibling); }
    p.innerHTML = html; return p;
  }
  function avisoSalir(e) { e.preventDefault(); e.returnValue = ""; }

  L.actions["certs-zip"] = async function (el) {
    if (corriendo) return;
    var filas = L.certsParaZip().slice();
    if (!filas.length) throw new Error("No hay certificados para descargar con estos filtros.");
    corriendo = { cancelado: false };
    var job = corriendo, total = filas.length, archivos = [], fallidos = [], t0 = Date.now(), usados = {};
    el.disabled = true; window.addEventListener("beforeunload", avisoSalir);
    var pintar = function (i) {
      var pct = Math.round(100 * i / total), seg = i ? Math.round((Date.now() - t0) / i * (total - i) / 1000) : null;
      panel('<div class="row between"><div><b>Preparando certificados: ' + i + " de " + total + "</b>" +
        '<div class="small muted">' + (seg == null ? "Calculando tiempo…" : seg > 60 ? "Faltan unos " + Math.ceil(seg / 60) + " min" : "Faltan unos " + seg + " s") + " · no cierre ni cambie de página</div></div>" +
        '<button type="button" class="btn sm ghost" data-act="certs-zip-cancelar">Cancelar</button></div>' +
        '<div class="zip-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>');
    };
    try {
      pintar(0);
      var op = (await L.api("api_certificado", { id: filas[0].id })).opacidad;
      for (var i = 0; i < total; i++) {
        if (job.cancelado) break;
        var r = filas[i];
        try {
          var blob = await CERT.pdf(datos(r, op));
          var carpeta = limpio(r.snap_curso, 70) || "Curso";
          var nombre = carpeta + "/" + limpio(r.numero, 40) + " - " + limpio((r.snap_apellidos || "") + " " + (r.snap_nombres || ""), 70) + ".pdf";
          if (usados[nombre]) nombre = nombre.replace(/\.pdf$/, " (" + r.id + ").pdf"); usados[nombre] = 1;
          archivos.push({ name: nombre, data: new Uint8Array(await blob.arrayBuffer()) });
        } catch (e) { fallidos.push(r.numero); }
        pintar(i + 1);
        await new Promise(function (res) { setTimeout(res, 0); });
      }
      if (job.cancelado) { panel(""); document.getElementById("zip-prog").remove(); L.toast("Descarga cancelada.", "info"); return; }
      // Índice en Excel dentro del ZIP
      var indice = XLSX.write([{ name: "Certificados", title: "Certificados incluidos en la descarga", rows: [["Número", "Código verificación", "Cédula", "Apellidos", "Nombres", "Curso", "Carpeta", "Horas", "Nota", "Emisión", "Estado", "Archivo"]].concat(
        filas.filter(function (r) { return fallidos.indexOf(r.numero) < 0; }).map(function (r, k) { return [r.numero, r.codigo, r.snap_cedula, r.snap_apellidos, r.snap_nombres, r.snap_curso, r.snap_categoria, +r.snap_horas, r.nota, r.emitido_at, r.estado, archivos[k] ? archivos[k].name : ""]; })) }]);
      archivos.push({ name: "Indice de certificados.xlsx", data: new Uint8Array(await indice.arrayBuffer()) });
      var zip = new Blob([XLSX.zip(archivos)], { type: "application/zip" });
      var hoy = new Date(), f = hoy.getFullYear() + "-" + ("0" + (hoy.getMonth() + 1)).slice(-2) + "-" + ("0" + hoy.getDate()).slice(-2);
      XLSX.download(zip, "Certificados PROCISA " + f + ".zip");
      panel('<div class="row between"><div><b>Descarga lista: ' + (archivos.length - 1) + " certificado(s)</b>" +
        '<div class="small muted">Archivo ZIP de ' + (zip.size / 1048576).toFixed(1).replace(".", ",") + " MB, con una carpeta por curso y un índice en Excel." +
        (fallidos.length ? ' <span style="color:var(--bad)">No se pudieron generar: ' + esc(fallidos.join(", ")) + ". Descárguelos uno por uno con el botón PDF.</span>" : "") + "</div></div>" +
        '<button type="button" class="btn sm ghost" data-act="certs-zip-cerrar">Cerrar</button></div>');
      L.toast("Certificados descargados.");
    } finally {
      window.removeEventListener("beforeunload", avisoSalir);
      corriendo = null; if (el.isConnected) el.disabled = false;
    }
  };
  L.actions["certs-zip-cancelar"] = function () { if (corriendo) corriendo.cancelado = true; };
  L.actions["certs-zip-cerrar"] = function () { var p = document.getElementById("zip-prog"); if (p) p.remove(); };
})();
