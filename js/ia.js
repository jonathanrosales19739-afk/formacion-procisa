/* Plataforma de Formación PROCISA · asistente de IA para redactar cursos
   La IA prepara borradores (datos del curso, etapas, evaluación y material de apoyo).
   Nada se guarda sin revisión: el administrador edita el borrador y decide qué aplicar. */
(function () {
  "use strict";
  var L = window.LMS, api = L.api, esc = L.esc, go = L.go, render = L.render;
  var CFG = window.LMS_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var shell = function (h) { return L.shell(h, { admin: true }); };
  var TIPOS_ETAPA = { introduccion: "Introducción", desarrollo: "Desarrollo del contenido", refuerzo: "Refuerzo del aprendizaje", otro: "Otra" };
  var TIPOS_REC = { libro: "Libro", documento: "Documento", norma: "Norma", publicacion: "Publicación", video: "Video", sitio: "Sitio web" };
  L.iconIA = '<svg class="ia-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z" fill="currentColor"/><path d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor"/></svg>';

  // ---------------- Conexión con la función en la nube ----------------
  L.ia = async function (tarea, datos) {
    var body = Object.assign({}, datos || {}, { tarea: tarea, t: L.S.token }), res, d = null;
    var h = { "Content-Type": "application/json", apikey: CFG.key };
    if (CFG.key && CFG.key.indexOf("sb_") !== 0) h.Authorization = "Bearer " + CFG.key;
    try { res = await fetch(CFG.url + "/functions/v1/ia-formacion", { method: "POST", headers: h, body: JSON.stringify(body) }); }
    catch (e) { throw new Error("No hay conexión con el asistente de IA. Revise su internet e intente de nuevo."); }
    try { d = await res.json(); } catch (e) {}
    if (res.status === 404) throw new Error("El asistente de IA aún no está instalado en la nube (función «ia-formacion»).");
    if (!res.ok || !d || d.error) {
      if (d && d.sesion) { L.saveSession(null, null); L.flash("Su sesión expiró. Ingrese nuevamente.", "info"); go("/ingresar"); throw new Error("SESSION"); }
      throw new Error((d && d.error) || "El asistente de IA no respondió (" + res.status + ").");
    }
    return d.resultado;
  };
  var estado = null;
  L.iaEstado = async function () {
    if (estado) return estado;
    try { var r = await fetch(CFG.url + "/functions/v1/ia-formacion", { method: "POST", headers: { "Content-Type": "application/json", apikey: CFG.key }, body: '{"tarea":"estado"}' });
      estado = r.ok ? await r.json() : { configurado: false, instalado: false }; if (r.ok) estado.instalado = true; }
    catch (e) { estado = { configurado: false, instalado: false }; }
    return estado;
  };
  function marcar(el) { if (!el) return; el.classList.remove("ia-filled"); void el.offsetWidth; el.classList.add("ia-filled"); }

  // ---------------- Formulario del curso: descripción, objetivo y temario ----------------
  L.actions["ia-datos"] = async function (el) {
    var f = el.closest("form"), v = function (n) { var x = f.querySelector("[name=" + n + "]"); return x ? x.value.trim() : ""; };
    if (!v("titulo")) { f.querySelector("[name=titulo]").focus(); throw new Error("Escriba primero el nombre del curso."); }
    var sel = f.querySelector("[name=category_id]"), old = el.innerHTML; el.innerHTML = L.iconIA + " Redactando…";
    try {
      var r = await L.ia("datos", { titulo: v("titulo"), carpeta: sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : "", area: v("area_responsable"),
        horas: v("horas"), indicaciones: v("ia_indicaciones"), curso: v("id") ? +v("id") : null });
      [["descripcion", r.descripcion], ["objetivo", r.objetivo], ["temario", r.temario]].forEach(function (x) { var t = f.querySelector("[name=" + x[0] + "]"); t.value = x[1] || ""; marcar(t); });
      L.toast("Texto listo. Revíselo y corríjalo antes de guardar.");
    } finally { el.innerHTML = old; }
  };

  // ---------------- Editor de una etapa ----------------
  L.actions["ia-etapa"] = async function (el) {
    var f = el.closest("form"), c = L._curso, titulo = f.querySelector("[name=titulo]").value.trim(), tipo = f.querySelector("[name=tipo]").value;
    if (!titulo) { f.querySelector("[name=titulo]").focus(); throw new Error("Escriba primero el título de la etapa."); }
    var ta = f.querySelector("[name=contenido]");
    if (ta.value.trim() && !/^\s*##[^\n]*\n\s*\(/.test(ta.value) && !window.confirm("La IA reemplazará el texto actual de esta etapa en el formulario. Podrá revisarlo antes de guardar. ¿Continuar?")) return;
    var old = el.innerHTML; el.innerHTML = L.iconIA + " Redactando…";
    try {
      var r = await L.ia("etapa", { curso: c.id, etapa: { titulo: titulo, tipo: tipo }, otras: c.modulos.map(function (m) { return m.titulo; }).filter(function (t) { return t !== titulo; }) });
      ta.value = r.contenido; marcar(ta);
      var pr = f.querySelector("[name=preguntas_reflexion]"); if (pr && r.preguntas_reflexion) { pr.value = r.preguntas_reflexion; marcar(pr); }
      L.toast("Contenido listo. Revíselo y pulse «Guardar etapa».");
    } finally { el.innerHTML = old; }
  };

  // =====================================================================
  //  ASISTENTE COMPLETO: /admin/curso/:id/ia
  // =====================================================================
  var B = null; // borrador en curso
  var PASOS = { datos: "Descripción, objetivo y temario", etapas: "Contenido de las etapas", evaluacion: "Evaluación final", recursos: "Material de apoyo" };

  L.route("/admin/curso/:id/ia", async function (id, q) {
    var c = await api("api_admin_curso", { id: +id }); L._curso = c;
    var st = await L.iaEstado(), solo = q.get("solo") || "";
    var etapas = c.modulos.length ? c.modulos.map(function (m) { return { id: m.id, titulo: m.titulo, tipo: m.tipo, actual: m.contenido || "" }; })
      : [["Introducción", "introduccion"], ["Desarrollo del contenido", "desarrollo"], ["Refuerzo del aprendizaje", "refuerzo"]].map(function (x) { return { id: null, titulo: x[0], tipo: x[1], actual: "" }; });
    var nq = c.eval_aleatoria ? Math.min(30, Math.max(c.eval_num_preguntas, Math.round(c.eval_num_preguntas * 1.5))) : c.eval_num_preguntas;
    var on = function (k) { return !solo || solo === k; };
    var aviso = !st.instalado ? '<p class="notice">' + L.icon("alerta") + " El asistente de IA aún no está instalado en la nube. Pida al administrador de la plataforma que publique la función «ia-formacion».</p>"
      : !st.configurado ? '<p class="notice">' + L.icon("alerta") + " Falta activar la IA: guarde la clave <b>GEMINI_API_KEY</b> en Supabase → Edge Functions → Secrets.</p>" : "";
    B = { c: c, etapas: etapas, corriendo: false };
    render(shell('<div class="crumbs"><a href="#/admin/cursos">Cursos</a> / <a href="#/admin/curso/' + c.id + '">' + esc(c.titulo) + "</a> / Asistente de IA</div>" +
      '<div class="page-head"><div><h1>Asistente de IA</h1><p>Prepara un borrador del curso. Usted lo revisa, lo corrige y elige qué guardar.</p></div></div>' + aviso +
      '<form data-form="ia-generar" class="card ia-setup"><div class="ia-setup-grid"><fieldset class="ia-what"><legend>Qué redactar</legend>' +
      chk("g_datos", on("datos") && !(c.descripcion && !solo), PASOS.datos, c.descripcion ? "El curso ya tiene descripción; márquelo para proponer otra" : "") +
      chk("g_etapas", on("etapas"), PASOS.etapas, etapas.map(function (e) { return e.titulo; }).join(", ")) +
      '<label class="check"><input type="checkbox" name="g_evaluacion"' + (on("evaluacion") ? " checked" : "") + '> <span><b>' + PASOS.evaluacion + '</b><span class="hint">Preguntas nuevas: <input class="ia-n" type="number" name="n" min="1" max="30" value="' + nq + '" aria-label="Número de preguntas"> · se suman al banco actual (' + c.preguntas.length + ")</span></span></label>" +
      chk("g_recursos", on("recursos"), PASOS.recursos, "Libros, documentos, normas, publicaciones y videos con enlaces comprobados") +
      '</fieldset><div class="field"><label for="ia_ind">Indicaciones para la IA <span class="hint">· opcional</span></label><textarea id="ia_ind" name="indicaciones" placeholder="Ej.: dirigido a personal operativo de obra; enfatizar el uso de arnés y línea de vida; incluir el procedimiento interno de permisos de trabajo."></textarea>' +
      '<p class="small muted">La IA puede equivocarse. Revise datos técnicos y normativa. Las marcas <b>[Verificar: …]</b> señalan puntos que debe confirmar antes de publicar.</p></div></div>' +
      '<div class="row"><button class="btn gold" type="submit" data-busy="Generando…"' + (st.configurado ? "" : " disabled") + ">" + L.iconIA + ' Generar borrador</button><span class="small muted">Tarda entre 1 y 3 minutos. No cierre esta página.</span></div></form>' +
      '<ol class="ia-steps" id="ia-steps" hidden></ol><div id="ia-out"></div>'));
    if (q.get("auto") === "1" && st.configurado) $("form[data-form=ia-generar] button[type=submit]").click();
  }, { staff: true });
  function chk(n, on, label, hint) { return '<label class="check"><input type="checkbox" name="' + n + '"' + (on ? " checked" : "") + "> <span><b>" + label + "</b>" + (hint ? '<span class="hint">' + esc(hint) + "</span>" : "") + "</span></label>"; }

  function paso(k, cls, txt, retry) {
    var ol = $("#ia-steps"); ol.hidden = false;
    var li = $("#paso-" + k) || ol.appendChild(Object.assign(document.createElement("li"), { id: "paso-" + k }));
    li.className = cls; li.innerHTML = "<b>" + esc(PASOS[k.split("-")[0]] + (k.indexOf("-") > 0 ? " · " + B.etapas[+k.split("-")[1]].titulo : "")) + "</b> <span>" + esc(txt) + "</span>" +
      (retry ? ' <button type="button" class="btn sm ghost" data-act="ia-reintentar" data-k="' + k + '">Reintentar</button>' : "");
  }
  function out() { var o = $("#ia-out"); if (!o.querySelector("form")) { o.innerHTML = '<form data-form="ia-aplicar" class="ia-review"><div id="r-datos"></div><div id="r-etapas"></div><div id="r-evaluacion"></div><div id="r-recursos"></div>' +
      '<div class="ia-savebar"><span class="small" id="ia-resumen"></span><button class="btn gold lg" type="submit" data-busy="Guardando…">Guardar lo seleccionado en el curso</button></div></form>'; L.bind(o); } return o; }

  L.forms["ia-generar"] = async function (f, d) {
    if (B.corriendo) return; B.corriendo = true; B.ind = d.indicaciones || ""; B.n = Math.max(1, Math.min(30, +d.n || 10));
    $("#ia-steps").innerHTML = ""; $("#ia-out").innerHTML = "";
    var plan = [];
    if (d.g_datos) plan.push("datos");
    if (d.g_etapas) B.etapas.forEach(function (e, i) { plan.push("etapas-" + i); });
    if (d.g_evaluacion) plan.push("evaluacion");
    if (d.g_recursos) plan.push("recursos");
    if (!plan.length) { B.corriendo = false; throw new Error("Marque al menos una sección para redactar."); }
    plan.forEach(function (k) { paso(k, "wait", "En espera"); });
    try { for (var i = 0; i < plan.length; i++) await ejecutar(plan[i]); }
    finally { B.corriendo = false; resumen(); }
    var err = $$("#ia-steps li.err").length;
    L.toast(err ? "Borrador listo con " + err + " sección(es) por reintentar." : "Borrador listo. Revíselo y guarde lo que desee.", err ? "info" : "ok");
    var r = $("#ia-out"); if (r) r.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  L.actions["ia-reintentar"] = async function (el) { await ejecutar(el.dataset.k); resumen(); };
  L.actions["ia-regenerar"] = async function (el) { await ejecutar(el.dataset.k); resumen(); };

  // Ficha del curso con lo ya redactado en el borrador (para que todo sea coherente)
  function fichaActual() {
    var c = B.c, g = function (n) { var x = $("#r-datos [name=" + n + "]"); return x && $("#r-datos [name=usar_datos]").checked ? x.value : null; };
    return { titulo: c.titulo, carpeta: c.categoria, area: c.area_responsable, horas: c.horas,
      descripcion: g("descripcion") || c.descripcion, objetivo: g("objetivo") || c.objetivo, temario: g("temario") || c.temario };
  }
  async function ejecutar(k) {
    paso(k, "run", "Redactando…"); out();
    try {
      if (k === "datos") {
        var r = await L.ia("datos", { curso: B.c.id, titulo: B.c.titulo, carpeta: B.c.categoria, area: B.c.area_responsable, horas: B.c.horas, indicaciones: B.ind });
        $("#r-datos").innerHTML = cardDatos(r);
      } else if (k.indexOf("etapas-") === 0) {
        var i = +k.split("-")[1], e = B.etapas[i];
        var r2 = await L.ia("etapa", { curso: B.c.id, datos_curso: fichaActual(), etapa: { titulo: e.titulo, tipo: e.tipo }, indicaciones: B.ind,
          otras: B.etapas.filter(function (x, j) { return j !== i; }).map(function (x) { return x.titulo; }) });
        var box = $("#r-etapas"); if (!box.querySelector("h2")) box.innerHTML = '<h2>Etapas del curso</h2><p class="small muted">Puede editar el texto. «## » crea subtítulos, «- » viñetas y **texto** negrita. Al guardar, el texto reemplaza el contenido actual de la etapa.</p>';
        var old = $("#etapa-ia-" + i), html = cardEtapa(i, e, r2);
        if (old) old.outerHTML = html; else { var tmp = document.createElement("div"); tmp.innerHTML = html; var after = $$("#r-etapas .ia-card").filter(function (x) { return +x.dataset.i > i; })[0]; box.insertBefore(tmp.firstChild, after || null); }
      } else if (k === "evaluacion") {
        var cont = $$("#r-etapas .ia-card").map(function (x) { return x.querySelector("[name=contenido]").value; }).join("\n\n") ||
          B.c.modulos.map(function (m) { return "## " + m.titulo + "\n" + (m.contenido || ""); }).join("\n\n");
        var r3 = await L.ia("evaluacion", { curso: B.c.id, datos_curso: fichaActual(), contenido: cont, n: B.n, indicaciones: B.ind,
          existentes: B.c.preguntas.map(function (p) { return p.texto; }) });
        $("#r-evaluacion").innerHTML = '<h2>Evaluación final</h2><p class="small muted">Corrija enunciados y opciones, marque la respuesta correcta y desmarque las preguntas que no quiera agregar. ' +
          '<button type="button" class="btn sm ghost" data-act="ia-regenerar" data-k="evaluacion">' + L.iconIA + " Volver a generar</button></p>" + r3.preguntas.map(cardPregunta).join("");
      } else if (k === "recursos") {
        var r4 = await L.ia("recursos", { curso: B.c.id, datos_curso: fichaActual(), indicaciones: B.ind });
        $("#r-recursos").innerHTML = '<h2>Material de apoyo</h2><p class="small muted">Se agregan como enlaces en la etapa que elija. Abra cada enlace antes de guardarlo. ' +
          '<button type="button" class="btn sm ghost" data-act="ia-regenerar" data-k="recursos">' + L.iconIA + " Volver a buscar</button></p>" +
          '<div class="table-wrap"><table class="ia-rec"><thead><tr><th>Incluir</th><th>Recurso</th><th>Enlace</th><th>Agregar en</th></tr></thead><tbody>' + r4.recursos.map(filaRecurso).join("") + "</tbody></table></div>";
      }
      paso(k, "ok", "Listo");
    } catch (e) { if (e.message === "SESSION") throw e; paso(k, "err", e.message, true); }
  }

  function cardDatos(r) {
    var c = B.c, ta = function (n, label, v, h) { return '<div class="field"><label>' + label + '</label><textarea name="' + n + '" style="min-height:' + h + 'px">' + esc(v) + "</textarea>" +
      (c[n] ? '<details class="ia-prev"><summary>Ver texto actual</summary><div>' + esc(c[n]).replace(/\n/g, "<br>") + "</div></details>" : "") + "</div>"; };
    return '<section class="ia-card"><header><label class="check"><input type="checkbox" name="usar_datos" checked> <b>Descripción, objetivo y temario</b></label>' +
      '<button type="button" class="btn sm ghost" data-act="ia-regenerar" data-k="datos">' + L.iconIA + " Volver a generar</button></header>" +
      ta("descripcion", "Descripción", r.descripcion, 90) + ta("objetivo", "Objetivo de aprendizaje", r.objetivo, 60) + ta("temario", "Temario · un tema por línea; se imprime en el certificado", r.temario, 130) + "</section>";
  }
  function cardEtapa(i, e, r) {
    return '<section class="ia-card" id="etapa-ia-' + i + '" data-i="' + i + '"><header><label class="check"><input type="checkbox" name="usar_etapa" checked> <b>' + (i + 1) + ". " + esc(e.titulo) + "</b>" +
      ' <span class="small muted">· ' + TIPOS_ETAPA[e.tipo] + (e.id ? "" : " · etapa nueva") + "</span></label>" +
      '<button type="button" class="btn sm ghost" data-act="ia-regenerar" data-k="etapas-' + i + '">' + L.iconIA + " Volver a generar</button></header>" +
      '<div class="ia-two"><div class="field"><label>Contenido</label><textarea name="contenido" class="ia-contenido" data-preview="prev-' + i + '">' + esc(r.contenido) + "</textarea></div>" +
      '<div class="field"><label>Vista previa</label><div class="ia-preview content" id="prev-' + i + '">' + L.formato(r.contenido) + "</div></div></div>" +
      '<div class="field"><label>Preguntas de reflexión <span class="hint">· una por línea</span></label><textarea name="preguntas_reflexion" style="min-height:64px">' + esc(r.preguntas_reflexion) + "</textarea></div>" +
      (e.actual && !/^\s*##[^\n]*\n\s*\(/.test(e.actual) ? '<p class="small" style="color:var(--bad)">Esta etapa ya tiene texto; si la marca, será reemplazado.</p>' : "") + "</section>";
  }
  var nq = 0;
  function cardPregunta(p) {
    var k = "q" + (nq++), vf = p.tipo === "vf";
    var ops = vf ? '<label class="check"><input type="radio" name="' + k + '_vf" value="v"' + (p.vf === "v" ? " checked" : "") + '> Verdadero</label><label class="check"><input type="radio" name="' + k + '_vf" value="f"' + (p.vf === "f" ? " checked" : "") + "> Falso</label>"
      : p.opciones.map(function (o, j) { return '<div class="opt-edit"><input class="ok" type="' + (p.tipo === "multiple" ? "checkbox" : "radio") + '" name="' + k + '_ok" value="' + j + '"' + (o.correcta ? " checked" : "") + ' aria-label="Opción ' + "ABCDEF"[j] + ' correcta"><input type="text" name="' + k + '_op" value="' + esc(o.texto) + '"></div>'; }).join("");
    return '<div class="qitem ia-q" data-k="' + k + '" data-tipo="' + p.tipo + '"><label class="check"><input type="checkbox" name="usar_q" checked> <span class="small muted">' + (vf ? "Verdadero/Falso" : p.tipo === "multiple" ? "Varias respuestas" : "Una respuesta") + "</span></label>" +
      '<div class="field"><textarea name="texto" style="min-height:54px" aria-label="Enunciado">' + esc(p.texto) + "</textarea></div>" + '<div class="ia-opts">' + ops + "</div>" +
      '<div class="field" style="margin-top:.5rem"><input name="retro" value="' + esc(p.retroalimentacion || "") + '" placeholder="Retroalimentación" aria-label="Retroalimentación"></div></div>';
  }
  function filaRecurso(r) {
    var est = r.verificado === true ? '<span class="tag aprobado">' + esc(r.estado) + "</span>" : r.verificado === false ? '<span class="tag reprobado">' + esc(r.estado) + "</span>" : '<span class="tag pendiente">' + esc(r.estado) + "</span>";
    var dest = B.etapas.map(function (e, i) { return '<option value="' + i + '"' + (e.tipo === "refuerzo" ? " selected" : "") + ">" + esc(e.titulo) + "</option>"; }).join("");
    return '<tr class="ia-r"><td><input type="checkbox" name="usar_r" aria-label="Incluir"' + (r.verificado === false ? "" : " checked") + "></td>" +
      '<td><input name="titulo" value="' + esc(r.titulo) + '" aria-label="Título"><div class="small muted">' + esc((TIPOS_REC[r.tipo] || "Recurso") + (r.fuente ? " · " + r.fuente : "")) + "</div>" + (r.descripcion ? '<div class="small">' + esc(r.descripcion) + "</div>" : "") + "</td>" +
      '<td><input name="url" type="url" value="' + esc(r.url) + '" aria-label="Enlace"><div class="row" style="gap:.4rem;margin-top:.3rem">' + est + ' <a class="small" href="' + esc(L.safeUrl(r.url)) + '" target="_blank" rel="noopener">Abrir</a></div></td>' +
      '<td><select name="etapa" aria-label="Etapa">' + dest + "</select></td></tr>";
  }
  document.addEventListener("input", function (e) {
    if (e.target.matches(".ia-contenido")) { var p = document.getElementById(e.target.dataset.preview); if (p) p.innerHTML = L.formato(e.target.value); }
    if (e.target.closest(".ia-review")) resumen();
  });
  document.addEventListener("change", function (e) { if (e.target.closest(".ia-review")) resumen(); });

  function recoger() {
    var res = { curso: B.c.id }, dd = $("#r-datos .ia-card");
    if (dd && dd.querySelector("[name=usar_datos]").checked) res.datos = { descripcion: dd.querySelector("[name=descripcion]").value, objetivo: dd.querySelector("[name=objetivo]").value, temario: dd.querySelector("[name=temario]").value };
    var map = {}; res.etapas = [];
    $$("#r-etapas .ia-card").forEach(function (x) {
      if (!x.querySelector("[name=usar_etapa]").checked) return; var e = B.etapas[+x.dataset.i];
      map[x.dataset.i] = res.etapas.length;
      res.etapas.push({ id: e.id, titulo: e.titulo, tipo: e.tipo, contenido: x.querySelector("[name=contenido]").value, preguntas_reflexion: x.querySelector("[name=preguntas_reflexion]").value });
    });
    res.preguntas = $$("#r-evaluacion .ia-q").filter(function (x) { return x.querySelector("[name=usar_q]").checked; }).map(function (x, n) {
      var k = x.dataset.k, t = x.dataset.tipo, q = { texto: x.querySelector("[name=texto]").value.trim(), tipo: t, retroalimentacion: x.querySelector("[name=retro]").value.trim() };
      if (t === "vf") { var s = x.querySelector("[name=" + k + "_vf]:checked"); q.vf = s ? s.value : ""; }
      else q.opciones = $$("[name=" + k + "_op]", x).map(function (o, j) { return { texto: o.value.trim(), correcta: x.querySelector("[name=" + k + "_ok][value='" + j + "']").checked }; });
      return q;
    });
    res.recursos = [];
    $$("#r-recursos tr.ia-r").forEach(function (x) {
      if (!x.querySelector("[name=usar_r]").checked) return;
      var i = +x.querySelector("[name=etapa]").value, e = B.etapas[i], r = { titulo: x.querySelector("[name=titulo]").value.trim(), url: x.querySelector("[name=url]").value.trim() };
      if (e.id) r.modulo = e.id;
      else if (map[i] !== undefined) r.etapa_idx = map[i];
      else throw new Error("El recurso «" + r.titulo + "» va a la etapa «" + e.titulo + "», que no se guardará. Marque esa etapa o elija otra.");
      res.recursos.push(r);
    });
    return res;
  }
  function resumen() {
    var el = $("#ia-resumen"); if (!el) return;
    try { var r = recoger(), t = [r.datos ? "datos generales" : "", r.etapas.length ? r.etapas.length + " etapa(s)" : "", r.preguntas.length ? r.preguntas.length + " pregunta(s)" : "", r.recursos.length ? r.recursos.length + " recurso(s)" : ""].filter(Boolean);
      var marcas = ($$(".ia-review textarea").map(function (x) { return x.value; }).join(" ").match(/\[Verificar/gi) || []).length;
      el.innerHTML = (t.length ? "Se guardará: " + esc(t.join(", ")) + "." : "No hay nada seleccionado.") + (marcas ? ' <span class="ia-warn">' + marcas + " punto(s) marcados [Verificar] por revisar.</span>" : "");
    } catch (e) { el.textContent = e.message; }
  }
  L.forms["ia-aplicar"] = async function () {
    if (B.corriendo) throw new Error("Espere a que termine la redacción.");
    var r = recoger();
    if (!r.datos && !r.etapas.length && !r.preguntas.length && !r.recursos.length) throw new Error("No hay nada seleccionado para guardar.");
    var bad = r.preguntas.findIndex(function (q) { return !q.texto || (q.tipo === "vf" ? !q.vf : q.opciones.filter(function (o) { return o.texto && o.correcta; }).length < 1 || q.opciones.filter(function (o) { return o.texto; }).length < 2); });
    if (bad >= 0) throw new Error("Revise la pregunta " + (bad + 1) + " de la evaluación: necesita enunciado, al menos dos opciones y la respuesta correcta.");
    var s = await api("api_ia_aplicar", r);
    L.flash("Guardado en el curso: " + [r.datos ? "datos generales" : "", s.etapas ? s.etapas + " etapa(s)" : "", s.preguntas ? s.preguntas + " pregunta(s)" : "", s.recursos ? s.recursos + " material(es) de apoyo" : ""].filter(Boolean).join(", ") + ". El curso sigue en su estado actual; publíquelo cuando lo haya revisado.");
    go("/admin/curso/" + B.c.id + (r.preguntas.length && !r.etapas.length ? "/evaluacion" : "/contenido"));
  };
})();
