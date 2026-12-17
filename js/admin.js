/* Plataforma de Formación PROCISA · panel administrativo */
(function () {
  "use strict";
  var L = window.LMS, api = L.api, esc = L.esc, icon = L.icon, go = L.go, tag = L.tag, render = L.render;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var shell = function (h) { return L.shell(h, { admin: true }); };
  var hid = function (k, v) { return '<input type="hidden" name="' + k + '" value="' + esc(v) + '">'; };
  var opt = function (v, label, sel) { return '<option value="' + esc(v) + '"' + (String(sel) === String(v) ? " selected" : "") + ">" + esc(label) + "</option>"; };
  var today = function () { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };

  L.sideNav = function () {
    var p = location.hash.slice(1), a = function (href, ic, label, on) { return '<a href="#' + href + '" class="' + (on ? "on" : "") + '">' + icon(ic) + " " + label + "</a>"; };
    return '<nav class="side" aria-label="Administración"><h4>Gestión</h4>' +
      a("/admin/panel", "panel", "Panel gerencial", /^\/admin\/panel/.test(p)) +
      a("/admin/cursos", "cursos", "Cursos", /^\/admin\/(cursos|curso)/.test(p)) +
      a("/admin/colaboradores", "usuarios", "Colaboradores", /^\/admin\/(colaborador|importar)/.test(p)) +
      a("/admin/certificados", "sello", "Certificados", /^\/admin\/certificados/.test(p)) +
      (L.S.user.role === "admin" ? "<h4>Configuración</h4>" + a("/admin/ajustes", "config", "Firmas y ajustes", /^\/admin\/ajustes/.test(p)) +
        a("/admin/catalogos", "carpeta", "Áreas, líneas y ciudades", /^\/admin\/catalogos/.test(p)) + a("/admin/auditoria", "auditoria", "Auditoría", /^\/admin\/auditoria/.test(p)) +
        a("/admin/respaldo", "respaldo", "Copias de seguridad", /^\/admin\/respaldo/.test(p)) : "") + "</nav>";
  };
  var R = function (p, fn, adminOnly) { L.route(p, function () {
    if (adminOnly && L.S.user.role !== "admin") return render(shell(L.errorCard("Acceso restringido", "Solo el administrador general puede ver esta página.")));
    return fn.apply(null, arguments); }, { staff: true }); };

  // =====================================================================
  //  PANEL GERENCIAL
  // =====================================================================
  var EST = { aprobado: "Aprobado", en_desarrollo: "En desarrollo", pendiente: "Pendiente", reprobado: "Reprobado" };
  var COL = { aprobado: "#1E8A5A", en_desarrollo: "#2F6FD0", pendiente: "#C48A12", reprobado: "#C8442F" };
  var MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  R("/admin/panel", async function (q) {
    var f = { desde: q.get("desde") || "", hasta: q.get("hasta") || "", carpeta: q.get("carpeta") || "", curso: q.get("curso") || "", area: q.get("area") || "", estado: q.get("estado") || "" };
    var d = await api("api_panel", f), k = d.kpi, o = d.opciones;
    L._panel = { d: d, f: f };
    var cumpl = k.asignaciones ? Math.round(1000 * k.aprobados / k.asignaciones) / 10 : 0;
    var kp = [[cumpl + "%", "Cumplimiento (" + k.aprobados + " de " + k.asignaciones + " asignaciones aprobadas)", 1], [k.colaboradores, "Colaboradores registrados"], [k.asignados, "Colaboradores asignados"],
      [k.certificados, "Certificados emitidos"], [k.cursos, "Cursos creados"], [k.publicados, "Cursos publicados y abiertos"], [k.programados, "Cursos programados"],
      [String(Math.round(k.horas * 100) / 100).replace(".", ","), "Horas de capacitación certificadas"], [k.aprobados, "Completaron y aprobaron"],
      [k.asignaciones - k.aprobados, "Pendientes (" + k.en_desarrollo + " en desarrollo, " + k.sin_iniciar + " sin iniciar)"], [k.aprobados, "Total aprobados"], [k.reprobados, "Total reprobados"]];
    var legend = '<div class="legend">' + Object.keys(EST).map(function (e) { return '<span><i style="background:' + COL[e] + '"></i>' + EST[e] + "</span>"; }).join("") + "</div>";
    var ORDER = ["Carpeta", "Línea de negocio", "Área", "Ciudad", "Curso"];
    var charts = ORDER.filter(function (n) { return d.grupos[n]; }).map(function (name) {
      var rows = d.grupos[name].map(function (r) { r.pct = r.total ? Math.round(100 * r.aprobado / r.total) : 0; return r; }).sort(function (a, b) { return b.pct - a.pct || a.nombre.localeCompare(b.nombre); });
      return '<section class="card"><div class="row between"><h3 style="margin:0">Cumplimiento por ' + name.toLowerCase() + '</h3><span class="small muted">% aprobado</span></div>' + legend +
        '<div class="chart" role="table" aria-label="Cumplimiento por ' + esc(name.toLowerCase()) + '">' + (rows.slice(0, 12).map(function (r) {
          return '<div class="hbar" role="row"><span class="lbl" role="rowheader" title="' + esc(r.nombre) + '">' + esc(r.nombre) + '</span><span class="track" role="cell">' +
            Object.keys(EST).map(function (e) { return r[e] ? '<i style="width:' + (100 * r[e] / r.total) + "%;background:" + COL[e] + '" data-tip="' + esc(r.nombre) + " · " + EST[e] + ": " + r[e] + " de " + r.total + '"></i>' : ""; }).join("") +
            '</span><span class="v" role="cell">' + r.pct + "%</span></div>";
        }).join("") || '<p class="muted small">Sin asignaciones para mostrar.</p>') + (rows.length > 12 ? '<p class="small muted">Se muestran 12 de ' + rows.length + ". El detalle completo está en la exportación a Excel.</p>" : "") + "</div></section>";
    }).join("");
    var mx = Math.max.apply(null, d.periodo.map(function (p) { return p.n; }).concat([1]));
    var lbl = function (k2) { return MES[+k2.slice(5) - 1] + " " + k2.slice(2, 4); };
    var cols = '<section class="card"><h3>Certificados emitidos por mes</h3><div class="cols" aria-label="Certificados por mes">' + d.periodo.map(function (p) {
      return '<div class="c" data-tip="' + lbl(p.k) + ": " + p.n + ' certificados">' + (p.n ? "<b>" + p.n + "</b>" : "") + '<i style="height:' + (p.n ? 100 * p.n / mx : 0) + '%"></i></div>'; }).join("") +
      '</div><div class="cols-x">' + d.periodo.map(function (p) { return "<span>" + lbl(p.k) + "</span>"; }).join("") + "</div></section>";
    var tables = ORDER.filter(function (n) { return d.grupos[n]; }).map(function (name) { return "<h3 style=\"margin-top:1rem\">" + esc(name) + '</h3><div class="table-wrap"><table><thead><tr><th>' + esc(name) + '</th><th class="num">Asignados</th>' +
      Object.keys(EST).map(function (e) { return '<th class="num">' + EST[e] + "</th>"; }).join("") + '<th class="num">Cumplimiento</th></tr></thead><tbody>' +
      d.grupos[name].map(function (r) { return "<tr><td>" + esc(r.nombre) + '</td><td class="num">' + r.total + "</td>" + Object.keys(EST).map(function (e) { return '<td class="num">' + r[e] + "</td>"; }).join("") + '<td class="num">' + r.pct + "%</td></tr>"; }).join("") + "</tbody></table></div>"; }).join("");
    render(shell('<div class="page-head"><div><h1>Panel de control gerencial</h1><p>Indicadores de formación' + (L.S.user.role === "instructor" ? " de sus carpetas" : "") + " · actualizado " + L.fcorta(new Date().toISOString()) + '</p></div><div class="toolbar no-print"><button class="btn ghost" data-act="panel-xlsx">' + icon("descargar") + ' Excel</button><button class="btn ghost" data-act="imprimir">' + icon("descargar") + " PDF</button></div></div>" +
      '<form class="filters no-print" data-form="panel-filtros"><div class="field"><label for="desde">Desde</label><input id="desde" type="date" name="desde" value="' + esc(f.desde) + '"></div><div class="field"><label for="hasta">Hasta</label><input id="hasta" type="date" name="hasta" value="' + esc(f.hasta) + '"></div>' +
      '<div class="field"><label for="carpeta">Carpeta</label><select id="carpeta" name="carpeta"><option value="">Todas</option>' + o.carpetas.map(function (c) { return opt(c.id, c.nombre, f.carpeta); }).join("") + "</select></div>" +
      '<div class="field"><label for="curso">Curso</label><select id="curso" name="curso"><option value="">Todos</option>' + o.cursos.map(function (c) { return opt(c.id, c.titulo, f.curso); }).join("") + "</select></div>" +
      '<div class="field"><label for="area">Área</label><select id="area" name="area"><option value="">Todas</option>' + o.areas.map(function (c) { return opt(c.id, c.nombre, f.area); }).join("") + "</select></div>" +
      '<div class="field"><label for="estado">Estado</label><select id="estado" name="estado"><option value="">Todos</option>' + Object.keys(EST).map(function (e) { return opt(e, EST[e], f.estado); }).join("") + '</select></div><button class="btn" type="submit">Aplicar</button>' +
      (location.hash.indexOf("?") > 0 ? '<a class="btn ghost" href="#/admin/panel">Limpiar</a>' : "") + "</form>" +
      '<div class="kpis kpis-4">' + kp.map(function (x) { return '<div class="kpi ' + (x[2] ? "accent" : "") + '"><b>' + esc(x[0]) + "</b><span>" + esc(x[1]) + "</span></div>"; }).join("") + "</div>" +
      '<div class="grid g2" style="margin-top:1.5rem;align-items:start">' + charts + cols + '</div><details class="box" style="margin-top:1.5rem"><summary>Ver los datos en tabla</summary><div class="in">' + tables + "</div></details>"));
  });
  L.forms["panel-filtros"] = function (f, d) { var p = new URLSearchParams(); Object.keys(d).forEach(function (k) { if (d[k]) p.set(k, d[k]); }); go("/admin/panel" + (p.toString() ? "?" + p : "")); };
  L.actions.imprimir = function () { window.print(); };
  L.actions["panel-xlsx"] = function () {
    var d = L._panel.d, k = d.kpi, sheets = [{ name: "Indicadores", title: "Reporte de formación – PROCISA Ecuador – " + L.fcorta(new Date().toISOString()), rows: [["Indicador", "Valor"]].concat([
      ["Colaboradores registrados", k.colaboradores], ["Cursos creados", k.cursos], ["Cursos publicados (abiertos)", k.publicados], ["Cursos programados", k.programados],
      ["Colaboradores asignados", k.asignados], ["Asignaciones colaborador–curso", k.asignaciones], ["Completaron (aprobados)", k.aprobados], ["Pendientes", k.asignaciones - k.aprobados],
      ["Total aprobados", k.aprobados], ["Total reprobados", k.reprobados], ["Cumplimiento (%)", k.asignaciones ? Math.round(1000 * k.aprobados / k.asignaciones) / 10 : 0],
      ["Horas certificadas", +k.horas], ["Certificados emitidos", k.certificados]]) }];
    Object.keys(d.grupos).forEach(function (n) { sheets.push({ name: n, rows: [[n, "Asignados", "Aprobados", "En desarrollo", "Pendientes", "Reprobados", "Cumplimiento %"]].concat(
      d.grupos[n].map(function (r) { return [r.nombre, r.total, r.aprobado, r.en_desarrollo, r.pendiente, r.reprobado, r.total ? Math.round(100 * r.aprobado / r.total) : 0]; })) }); });
    sheets.push({ name: "Periodo", rows: [["Mes", "Certificados emitidos"]].concat(d.periodo.map(function (p) { return [p.k, p.n]; })) });
    sheets.push({ name: "Detalle", rows: [["Curso", "Carpeta", "Área", "Línea de negocio", "Ciudad", "Estado", "Mejor nota", "Inicio"]].concat(d.detalle.map(function (r) { return [r.curso, r.carpeta, r.area, r.linea, r.ciudad, EST[r.estado], r.nota, r.inicio]; })) });
    XLSX.download(XLSX.write(sheets), "reporte_formacion_procisa.xlsx");
  };

  // =====================================================================
  //  CURSOS
  // =====================================================================
  R("/admin/cursos", async function (q) {
    var d = await api("api_admin_cursos", {}), cat = q.get("carpeta") || "", est = q.get("estado") || "", s = (q.get("q") || "").toLowerCase();
    var rows = d.cursos.filter(function (c) { return (!cat || String(c.category_id) === cat) && (!est || c.estado === est) && (!s || (c.titulo + " " + (c.instructor || "") + " " + (c.area_responsable || "")).toLowerCase().indexOf(s) >= 0); });
    render(shell('<div class="page-head"><div><h1>Cursos</h1><p>Cree, programe y publique las capacitaciones de cada carpeta.</p></div><a class="btn gold" href="#/admin/curso/nuevo' + (cat ? "?carpeta=" + cat : "") + '">' + icon("mas") + " Nuevo curso</a></div>" +
      '<form class="filters" data-form="cursos-filtros"><div class="field"><label for="fc">Carpeta</label><select id="fc" name="carpeta"><option value="">Todas</option>' + d.categorias.map(function (c) { return opt(c.id, c.nombre, cat); }).join("") + "</select></div>" +
      '<div class="field"><label for="fe">Estado configurado</label><select id="fe" name="estado"><option value="">Todos</option>' + Object.keys(L.ESTADOS).map(function (k) { return opt(k, L.ESTADOS[k], est); }).join("") + "</select></div>" +
      '<div class="field grow"><label for="fq">Buscar</label><input id="fq" type="search" name="q" value="' + esc(q.get("q") || "") + '" placeholder="Nombre, instructor o área"></div><button class="btn ghost" type="submit">Filtrar</button></form>' +
      '<div class="table-wrap"><table><thead><tr><th>Curso</th><th>Carpeta</th><th>Estado efectivo</th><th>Apertura / cierre</th><th class="num">Etapas</th><th class="num">Preguntas</th><th class="num">Participantes</th><th class="num">Certificados</th></tr></thead><tbody>' +
      (rows.map(function (c) {
        return '<tr><td><a href="#/admin/curso/' + c.id + '"><b>' + esc(c.titulo) + "</b></a>" + (c.is_demo ? " " + tag("demo", "Demostración") : "") + '<div class="small muted">' + esc(c.area_responsable || "—") + " · " + L.horas(c.horas) + " · mínimo " + c.nota_minima + "/100</div></td><td>" + esc(c.categoria) + "</td><td>" + tag(c.st.code, c.st.label) + (c.oculto ? " " + tag("oculto", "Oculto") : "") +
          '<div class="small muted">Configurado: ' + L.ESTADOS[c.estado] + '</div></td><td class="small nowrap">' + (c.st.apertura ? L.fcorta(c.st.apertura) : "—") + "<br>" + (c.st.cierre ? L.fcorta(c.st.cierre) : "—") + '</td><td class="num">' + c.n_mod + '</td><td class="num">' +
          (c.n_q < c.eval_num_preguntas ? '<span style="color:var(--bad)" data-tip="Faltan preguntas para la evaluación">' + c.n_q + "/" + c.eval_num_preguntas + "</span>" : c.n_q) + '</td><td class="num">' + c.n_users + '</td><td class="num">' + c.n_cert + "</td></tr>";
      }).join("") || '<tr><td colspan="8" class="empty">No hay cursos con estos filtros. <a href="#/admin/curso/nuevo">Cree el primero</a>.</td></tr>') + "</tbody></table></div>" +
      '<p class="small muted" style="margin-top:.8rem">El estado efectivo se calcula con las fechas: un curso publicado se muestra como <b>Programado</b> antes de su apertura, <b>En curso</b> entre apertura y cierre, y <b>Finalizado</b> después del cierre.</p>'));
  });
  L.forms["cursos-filtros"] = function (f, d) { var p = new URLSearchParams(); Object.keys(d).forEach(function (k) { if (d[k]) p.set(k, d[k]); }); go("/admin/cursos" + (p.toString() ? "?" + p : "")); };

  function courseForm(c, cats) {
    var v = c || { nota_minima: 80, eval_num_preguntas: 10, eval_max_intentos: 3, eval_tiempo_min: 0, eval_aleatoria: true, exigir_modulos: true, horas: 1, estado: "borrador", eval_mostrar: "incorrectas", category_id: cats.sel };
    var dt = function (x) { return x ? String(x).replace(" ", "T").slice(0, 16) : ""; };
    var chk = function (n, on, label) { return '<label class="check"><input type="checkbox" name="' + n + '"' + (on ? " checked" : "") + "> " + label + "</label>"; };
    return '<form data-form="curso" class="card pad-lg" style="max-width:980px">' + hid("id", c ? c.id : "") +
      "<fieldset><legend>Datos generales</legend><div class=\"grid g2\">" +
      '<div class="field span2"><label for="titulo">Nombre del curso</label><input id="titulo" name="titulo" required maxlength="200" value="' + esc(v.titulo || "") + '"></div>' +
      '<div class="field"><label for="category_id">Carpeta</label><select id="category_id" name="category_id" required>' + cats.list.map(function (k) { return opt(k.id, k.nombre, v.category_id); }).join("") + "</select></div>" +
      '<div class="field"><label for="area_responsable">Área responsable</label><input id="area_responsable" name="area_responsable" value="' + esc(v.area_responsable || "") + '"></div>' +
      '<div class="field"><label for="instructor">Instructor o responsable</label><input id="instructor" name="instructor" value="' + esc(v.instructor || "") + '"></div>' +
      '<div class="field"><label for="horas">Número de horas de capacitación</label><input id="horas" name="horas" type="number" step="0.5" min="0.5" max="500" required value="' + esc(v.horas) + '"></div>' +
      '<div class="ia-box span2"><div class="ia-box-t">' + L.iconIA + '<div><b>Redactar con IA</b><p>Con el nombre del curso, la IA propone la descripción, el objetivo y el temario. Usted los revisa y corrige antes de guardar.</p></div></div>' +
        '<div class="ia-box-f"><input name="ia_indicaciones" maxlength="1500" placeholder="Indicaciones opcionales: público, enfoque, procedimientos internos…" aria-label="Indicaciones para la IA"><button type="button" class="btn ia" data-act="ia-datos">' + L.iconIA + ' Redactar con IA</button></div></div>' +
      '<div class="field span2"><label for="descripcion">Descripción</label><textarea id="descripcion" name="descripcion">' + esc(v.descripcion || "") + "</textarea></div>" +
      '<div class="field span2"><label for="objetivo">Objetivo de aprendizaje</label><textarea id="objetivo" name="objetivo" style="min-height:80px">' + esc(v.objetivo || "") + "</textarea></div>" +
      '<div class="field span2"><label for="temario">Temario <span class="hint">· un tema por línea; se imprime en el certificado</span></label><textarea id="temario" name="temario">' + esc(v.temario || "") + "</textarea></div>" +
      '<div class="field span2"><label for="portada">Imagen de portada <span class="hint">· JPG o PNG horizontal, máx. 5 MB</span></label><input id="portada" name="portada" type="file" accept="image/png,image/jpeg,image/webp">' +
      (v.portada_url ? '<label class="check" style="margin-top:.4rem"><input type="checkbox" name="quitar_portada"> Quitar la portada actual</label>' : "") + "</div></div></fieldset>" +
      '<fieldset><legend>Programación</legend><div class="grid g2">' +
      '<div class="field"><label for="fecha_inicio">Fecha de inicio</label><input id="fecha_inicio" name="fecha_inicio" type="date" value="' + esc((v.fecha_inicio || "").slice(0, 10)) + '"></div>' +
      '<div class="field"><label for="fecha_fin">Fecha de finalización</label><input id="fecha_fin" name="fecha_fin" type="date" value="' + esc((v.fecha_fin || "").slice(0, 10)) + '"></div>' +
      '<div class="field"><label for="apertura">Fecha y hora de apertura <span class="hint">· el curso se habilita solo</span></label><input id="apertura" name="apertura" type="datetime-local" value="' + esc(dt(v.apertura)) + '"></div>' +
      '<div class="field"><label for="cierre">Fecha y hora de cierre <span class="hint">· bloquea nuevas participaciones</span></label><input id="cierre" name="cierre" type="datetime-local" value="' + esc(dt(v.cierre)) + '"></div>' +
      '<div class="field"><label for="estado">Estado</label><select id="estado" name="estado">' + Object.keys(L.ESTADOS).map(function (k) { return opt(k, L.ESTADOS[k], v.estado); }).join("") +
      '</select><span class="hint">Borrador: invisible. Programado, Publicado y En curso: visible y controlado por las fechas. Finalizado: cerrado.</span></div>' +
      '<div class="field" style="align-self:end">' + chk("oculto", v.oculto, "Ocultar a los colaboradores") + "</div></div></fieldset>" +
      '<fieldset><legend>Evaluación y aprobación</legend><div class="grid g3">' +
      '<div class="field"><label for="nota_minima">Nota mínima de aprobación (sobre 100)</label><input id="nota_minima" name="nota_minima" type="number" min="1" max="100" required value="' + esc(v.nota_minima) + '"></div>' +
      '<div class="field"><label for="eval_num_preguntas">Preguntas por evaluación</label><input id="eval_num_preguntas" name="eval_num_preguntas" type="number" min="1" max="50" required value="' + esc(v.eval_num_preguntas) + '"><span class="hint">Estándar: 10 preguntas de 10 puntos</span></div>' +
      '<div class="field"><label for="eval_max_intentos">Intentos permitidos <span class="hint">· 0 = ilimitados</span></label><input id="eval_max_intentos" name="eval_max_intentos" type="number" min="0" max="99" value="' + esc(v.eval_max_intentos) + '"></div>' +
      '<div class="field"><label for="eval_tiempo_min">Tiempo de evaluación (minutos) <span class="hint">· 0 = sin límite</span></label><input id="eval_tiempo_min" name="eval_tiempo_min" type="number" min="0" max="600" value="' + esc(v.eval_tiempo_min) + '"></div>' +
      '<div class="field"><label for="eval_mostrar">Al terminar, mostrar</label><select id="eval_mostrar" name="eval_mostrar">' + opt("incorrectas", "Qué preguntas acertó y cuáles no", v.eval_mostrar) + opt("todas", "También las respuestas correctas", v.eval_mostrar) + opt("ninguna", "Solo la nota", v.eval_mostrar) + "</select></div>" +
      '<div class="field" style="align-self:end">' + chk("eval_aleatoria", v.eval_aleatoria, "Aleatorizar preguntas y opciones") + chk("exigir_modulos", v.exigir_modulos, "Exigir completar las etapas antes de evaluar") + "</div></div></fieldset>" +
      (c ? "" : '<label class="check" style="margin-bottom:1.2rem"><input type="checkbox" name="crear_etapas" checked> Crear la estructura sugerida (Introducción, Desarrollo del contenido, Refuerzo del aprendizaje). La evaluación y la certificación se agregan automáticamente.</label>' +
        '<label class="check" style="margin-bottom:1.2rem"><input type="checkbox" name="ia_auto" checked> Al crear, abrir el asistente de IA para redactar las etapas, la evaluación final y el material de apoyo (podrá revisarlo antes de guardar).</label>') +
      '<div class="row"><button class="btn gold" type="submit">' + (c ? "Guardar cambios" : "Crear curso") + '</button><a class="btn ghost" href="#' + (c ? "/admin/curso/" + c.id : "/admin/cursos") + '">Cancelar</a></div></form>';
  }
  R("/admin/curso/nuevo", async function (q) {
    var d = await api("api_admin_cursos", {});
    render(shell('<div class="crumbs"><a href="#/admin/cursos">Cursos</a> / Nuevo curso</div><div class="page-head"><h1>Nuevo curso</h1></div>' + courseForm(null, { list: d.categorias, sel: q.get("carpeta") })));
  });
  R("/admin/curso/:id/editar", async function (id) {
    var c = await api("api_admin_curso", { id: +id }), d = await api("api_admin_cursos", {});
    render(shell('<div class="crumbs"><a href="#/admin/cursos">Cursos</a> / <a href="#/admin/curso/' + c.id + '">' + esc(c.titulo) + '</a> / Editar</div><div class="page-head"><h1>Editar curso</h1></div>' + courseForm(c, { list: d.categorias })));
  });
  L.forms.curso = async function (f, d) {
    var curso = { category_id: +d.category_id, titulo: d.titulo, area_responsable: d.area_responsable, descripcion: d.descripcion, objetivo: d.objetivo, temario: d.temario,
      instructor: d.instructor, horas: +d.horas, fecha_inicio: d.fecha_inicio, fecha_fin: d.fecha_fin, apertura: d.apertura, cierre: d.cierre, nota_minima: +d.nota_minima,
      estado: d.estado, oculto: d.oculto, eval_num_preguntas: +d.eval_num_preguntas, eval_max_intentos: +d.eval_max_intentos, eval_tiempo_min: +d.eval_tiempo_min,
      eval_aleatoria: d.eval_aleatoria, eval_mostrar: d.eval_mostrar, exigir_modulos: d.exigir_modulos, quitar_portada: !!d.quitar_portada };
    if (d.portada && d.portada.length) {
      if (d.portada[0].size > 5 * 1024 * 1024) throw new Error("La portada supera 5 MB.");
      curso.portada_url = (await L.upload(d.portada[0], "portadas")).url;
    }
    var r = await api("api_guardar_curso", { id: d.id ? +d.id : null, curso: curso, crear_etapas: !!d.crear_etapas });
    if (!d.id && d.ia_auto) { L.flash("Curso creado. El asistente de IA está redactando el borrador."); return go("/admin/curso/" + r.id + "/ia?auto=1"); }
    L.flash(d.id ? "Curso actualizado." : "Curso creado. Ahora cargue los contenidos de cada etapa, la evaluación y asigne participantes.");
    go("/admin/curso/" + r.id);
  };

  // ---------- Detalle del curso ----------
  R("/admin/curso/:id", function (id) { go("/admin/curso/" + id + "/contenido"); });
  R("/admin/curso/:id/(contenido|evaluacion|participantes|ajustes)", async function (id, tab) {
    var c = await api("api_admin_curso", { id: +id }); L._curso = c;
    var post = function (act, accion, label, cls, confirm, extra) { return '<button class="btn sm ' + (cls || "ghost") + '" data-act="' + act + '" data-accion="' + accion + '"' + (confirm ? ' data-confirm="' + esc(confirm) + '"' : "") + (extra || "") + ">" + label + "</button>"; };
    var head = '<div class="crumbs"><a href="#/admin/cursos">Cursos</a> / ' + esc(c.categoria) + '</div><div class="page-head"><div><h1>' + esc(c.titulo) + "</h1><p>" + tag(c.st.code, c.st.label) + (c.oculto ? " " + tag("oculto", "Oculto") : "") + (c.is_demo ? " " + tag("demo", "Demostración") : "") +
      ' <span class="small">· ' + L.horas(c.horas) + " · mínimo " + c.nota_minima + "/100 · " + c.n_users + " participantes asignados" + (c.st.apertura ? " · abre " + L.fcorta(c.st.apertura) : "") + (c.st.cierre ? " · cierra " + L.fcorta(c.st.cierre) : "") + "</span></p></div>" +
      '<div class="toolbar"><a class="btn sm ghost" href="#/curso/' + c.id + '">' + icon("ojo") + ' Vista previa</a><a class="btn sm ghost" href="#/admin/curso/' + c.id + '/resultados">' + icon("panel") + ' Resultados</a><a class="btn sm ghost" href="#/admin/curso/' + c.id + '/editar">Editar datos</a>' +
      (c.estado === "borrador" ? post("estado-curso", "publicar", "Publicar", "gold") : post("estado-curso", "borrador", "Volver a borrador")) + (c.oculto ? post("estado-curso", "mostrar", "Mostrar") : post("estado-curso", "ocultar", "Ocultar")) + "</div></div>" +
      (c.validas < c.eval_num_preguntas ? '<p class="notice" style="margin-bottom:1rem">La evaluación tiene ' + c.validas + " de " + c.eval_num_preguntas + " preguntas válidas requeridas. El curso no podrá publicarse hasta completarlas.</p>" : "") +
      '<nav class="tabs">' + [["contenido", "Etapas y contenidos"], ["evaluacion", "Evaluación (" + c.preguntas.length + ")"], ["participantes", "Participantes y plazos"], ["ajustes", "Ajustes"]].map(function (t) {
        return '<a href="#/admin/curso/' + c.id + "/" + t[0] + '" class="' + (tab === t[0] ? "on" : "") + '">' + t[1] + "</a>"; }).join("") + "</nav>";
    var body = tab === "contenido" ? tabContenido(c, post) : tab === "evaluacion" ? tabEvaluacion(c, post) : tab === "participantes" ? tabParticipantes(c) : tabAjustes(c, post);
    render(shell(head + body));
  });
  L.actions["estado-curso"] = async function (el) {
    var c = L._curso, r = await api("api_estado_curso", { id: c.id, accion: el.dataset.accion, confirmar: el.dataset.confirmar || "" });
    var M = { publicar: r.estado === "programado" ? "Curso programado: se habilitará automáticamente en la fecha de apertura." : "Curso publicado.", ocultar: "Curso oculto para los colaboradores.",
      mostrar: "Curso visible nuevamente.", borrador: "El curso volvió a borrador.", finalizar: "Curso finalizado. No admite nuevas participaciones salvo ampliaciones autorizadas." };
    if (el.dataset.accion === "duplicar") { L.flash("Curso duplicado como borrador."); return go("/admin/curso/" + r.id); }
    L.toast(M[el.dataset.accion] || "Listo."); L.reload();
  };

  function moduleFields(m) {
    var tipos = [["introduccion", "Introducción"], ["desarrollo", "Desarrollo del contenido"], ["refuerzo", "Refuerzo del aprendizaje"], ["otro", "Otra"]];
    return '<div class="grid g2"><div class="field"><label>Título de la etapa</label><input name="titulo" required value="' + esc(m ? m.titulo : "") + '" placeholder="Ej. Desarrollo del contenido"></div>' +
      '<div class="field"><label>Tipo de etapa</label><select name="tipo">' + tipos.map(function (t) { return opt(t[0], t[1], m ? m.tipo : "desarrollo"); }).join("") + "</select></div>" +
      '<div class="field span2"><div class="row between"><label>Contenido <span class="hint">· «## » para subtítulos, «- » para listas, **texto** para negrita</span></label><button type="button" class="btn sm ia" data-act="ia-etapa">' + L.iconIA + ' Redactar con IA</button></div><textarea name="contenido" style="min-height:160px">' + esc(m ? m.contenido || "" : "") + "</textarea></div>" +
      '<div class="field span2"><label>Preguntas de reflexión <span class="hint">· una por línea (opcional)</span></label><textarea name="preguntas_reflexion" style="min-height:70px">' + esc(m ? m.preguntas_reflexion || "" : "") + "</textarea></div>" +
      '<label class="check span2" style="margin-bottom:1rem"><input type="checkbox" name="obligatorio"' + (!m || m.obligatorio ? " checked" : "") + "> Etapa obligatoria para habilitar la evaluación</label></div>";
  }
  function iaBanner(c) {
    return '<div class="ia-banner"><div class="ia-box-t">' + L.iconIA + '<div><b>Complete el curso con IA</b><p>Redacta la descripción, el contenido de cada etapa, la evaluación final y una lista de libros, documentos, normas, publicaciones y videos de apoyo con enlaces comprobados. Todo queda editable antes de guardar.</p></div></div>' +
      '<a class="btn ia" href="#/admin/curso/' + c.id + '/ia">' + L.iconIA + " Abrir asistente</a></div>";
  }
  function tabContenido(c, post) {
    return iaBanner(c) + '<p class="muted small">Las etapas se muestran al colaborador en este orden. Después de la última se habilitan automáticamente la <b>evaluación final</b> y la <b>certificación</b>.</p>' +
      c.modulos.map(function (m, i) {
        var mats = m.materiales.map(function (ma, k) {
          return '<li><span class="ic">' + icon(ma.tipo) + '</span><span class="grow"><b>' + esc(ma.titulo) + '</b> <span class="small muted">· ' + L.KIND[ma.tipo] + (ma.tamano ? " · " + L.tam(ma.tamano) : "") + "</span></span>" +
            '<a class="btn sm ghost" href="' + esc(L.assetUrl(L.safeUrl(ma.url))) + '" target="_blank" rel="noopener">Ver</a>' +
            (ma.tipo !== "enlace" ? '<button class="btn sm ghost" data-act="material" data-accion="descarga" data-id="' + ma.id + '">Descarga: ' + (ma.descargable ? "permitida" : "bloqueada") + "</button>" : "") +
            (k ? '<button class="btn sm ghost" data-act="material" data-accion="arriba" data-id="' + ma.id + '" aria-label="Subir">↑</button>' : "") +
            (k < m.materiales.length - 1 ? '<button class="btn sm ghost" data-act="material" data-accion="abajo" data-id="' + ma.id + '" aria-label="Bajar">↓</button>' : "") +
            '<button class="btn sm danger" data-act="material" data-accion="eliminar" data-id="' + ma.id + '" data-confirm="¿Quitar este material?">Quitar</button></li>';
        }).join("") || '<li class="muted">Sin materiales cargados.</li>';
        return '<section class="module-box" id="etapa-' + m.id + '"><header><span class="n">' + (i + 1) + "</span><h3>" + esc(m.titulo) + ' <span class="small muted">· ' + { introduccion: "Introducción", desarrollo: "Desarrollo", refuerzo: "Refuerzo", otro: "Otra" }[m.tipo] + (m.obligatorio ? "" : " · opcional") + "</span></h3>" +
          (i ? '<button class="btn sm ghost" data-act="etapa" data-accion="arriba" data-id="' + m.id + '" aria-label="Subir">↑</button>' : "") +
          (i < c.modulos.length - 1 ? '<button class="btn sm ghost" data-act="etapa" data-accion="abajo" data-id="' + m.id + '" aria-label="Bajar">↓</button>' : "") +
          '<button class="btn sm danger" data-act="etapa" data-accion="eliminar" data-id="' + m.id + '" data-confirm="¿Eliminar la etapa «' + esc(m.titulo) + '» y sus materiales?">Eliminar</button></header><div class="in"><ul class="mat-list">' + mats + "</ul>" +
          '<details class="box"><summary>Cargar material o enlace</summary><div class="in"><form data-form="material" class="grid g2">' + hid("modulo", m.id) +
          '<div class="field"><label>Título del material</label><input name="titulo" placeholder="Ej. Video explicativo"></div>' +
          '<div class="field"><label>Tipo</label><select name="tipo"><option value="">Detectar automáticamente</option>' + ["video", "pdf", "word", "ppt", "imagen", "otro"].map(function (k) { return opt(k, L.KIND[k], ""); }).join("") + "</select></div>" +
          '<div class="field"><label>Archivo desde el computador <span class="hint">· máx. 50 MB: video MP4, PDF, Word, PowerPoint, imagen</span></label><input type="file" name="archivo"></div>' +
          '<div class="field"><label>…o enlace externo <span class="hint">· YouTube, Vimeo, OneDrive, SharePoint</span></label><input type="url" name="url" placeholder="https://"></div>' +
          '<label class="check"><input type="checkbox" name="descargable"> Permitir descarga al colaborador</label><div class="right"><span class="small muted upl-progress"></span> <button class="btn" type="submit" data-busy="Subiendo…">' + icon("subir") + " Cargar</button></div></form></div></details>" +
          '<details class="box"><summary>Editar texto de la etapa</summary><div class="in"><form data-form="etapa">' + hid("id", m.id) + moduleFields(m) + '<button class="btn" type="submit">Guardar etapa</button></form></div></details></div></section>';
      }).join("") +
      '<details class="box"' + (c.modulos.length ? "" : " open") + '><summary>Agregar etapa</summary><div class="in"><form data-form="etapa">' + hid("id", "") + moduleFields(null) + '<button class="btn gold" type="submit">' + icon("mas") + " Agregar etapa</button></form></div></details>";
  }
  L.forms.etapa = async function (f, d) {
    var r = await api("api_guardar_etapa", { curso: L._curso.id, id: d.id ? +d.id : null, etapa: { titulo: d.titulo, tipo: d.tipo, contenido: d.contenido, preguntas_reflexion: d.preguntas_reflexion, obligatorio: d.obligatorio } });
    L.toast(d.id ? "Etapa actualizada." : "Etapa agregada."); await L.reload(); var el = document.getElementById("etapa-" + r.id); if (el) el.scrollIntoView();
  };
  L.actions.etapa = async function (el) { await api("api_accion_etapa", { curso: L._curso.id, id: +el.dataset.id, accion: el.dataset.accion }); await L.reload(); };
  L.actions.material = async function (el) { await api("api_accion_material", { curso: L._curso.id, id: +el.dataset.id, accion: el.dataset.accion }); var y = scrollY; await L.reload(); scrollTo(0, y); };
  var KIND_EXT = { video: /\.(mp4|webm|m4v|mov|ogg|ogv)$/i, pdf: /\.pdf$/i, word: /\.(doc|docx|odt|rtf)$/i, ppt: /\.(ppt|pptx|pps|ppsx|odp)$/i, imagen: /\.(png|jpe?g|gif|webp)$/i };
  L.forms.material = async function (f, d) {
    var file = d.archivo && d.archivo[0], mat = { titulo: d.titulo, descargable: d.descargable };
    if (file) {
      var kind = d.tipo || Object.keys(KIND_EXT).find(function (k) { return KIND_EXT[k].test(file.name); }) || "otro", prog = f.querySelector(".upl-progress");
      var up = await L.upload(file, "materiales", function (p) { prog.textContent = p + " %"; });
      Object.assign(mat, { tipo: kind, url: up.url, storage_path: up.path, nombre_original: file.name, mime: file.type, tamano: file.size, titulo: d.titulo || file.name.replace(/\.[^.]+$/, "") });
    } else if (d.url) {
      if (!/^https?:\/\//i.test(d.url)) throw new Error("El enlace debe comenzar con https://");
      Object.assign(mat, { tipo: "enlace", url: d.url.trim(), titulo: d.titulo || d.url, descargable: false });
    } else throw new Error("Seleccione un archivo o escriba un enlace.");
    await api("api_guardar_material", { curso: L._curso.id, modulo: +d.modulo, material: mat });
    L.toast("Material cargado."); var y = scrollY; await L.reload(); scrollTo(0, y);
  };

  function questionFields(q) {
    var ops = q ? q.opciones : [], tipo = q ? q.tipo : "unica";
    var vfTrue = q && q.tipo === "vf" && ops[0] && ops[0].correcta;
    return '<div class="field"><label>Enunciado</label><textarea name="texto" required style="min-height:70px">' + esc(q ? q.texto : "") + "</textarea></div>" +
      '<div class="field" style="max-width:320px"><label>Tipo de pregunta</label><select name="tipo" data-qtype>' + opt("unica", "Selección múltiple, una respuesta", tipo) + opt("multiple", "Selección múltiple, varias respuestas", tipo) + opt("vf", "Verdadero / Falso", tipo) + "</select></div>" +
      '<div class="opts-std field"' + (tipo === "vf" ? " hidden" : "") + '><label>Opciones de respuesta <span class="hint">· marque la(s) correcta(s); al menos 2 (estándar: 4)</span></label>' +
      [0, 1, 2, 3, 4, 5].map(function (i) { var o = tipo !== "vf" ? ops[i] : null;
        return '<div class="opt-edit"><input class="ok" type="' + (tipo === "multiple" ? "checkbox" : "radio") + '" name="correcta" value="' + i + '"' + (tipo === "multiple" ? " data-multi" : "") + (o && o.correcta ? " checked" : "") + ' aria-label="Opción ' + "ABCDEF"[i] + ' correcta"><input type="text" name="opcion_' + i + '" value="' + esc(o ? o.texto : "") + '" placeholder="Opción ' + "ABCDEF"[i] + (i >= 4 ? " (opcional)" : "") + '"></div>'; }).join("") + "</div>" +
      '<div class="opts-vf field"' + (tipo === "vf" ? "" : " hidden") + '><label>Respuesta correcta</label><label class="check"><input type="radio" name="vf" value="v"' + (vfTrue ? " checked" : "") + '> Verdadero</label><label class="check"><input type="radio" name="vf" value="f"' + (q && q.tipo === "vf" && !vfTrue ? " checked" : "") + "> Falso</label></div>" +
      '<div class="field"><label>Retroalimentación <span class="hint">· se muestra al colaborador después de enviar</span></label><input name="retroalimentacion" value="' + esc(q && q.retroalimentacion || "") + '"></div>';
  }
  document.addEventListener("change", function (e) {
    if (!e.target.matches("[data-qtype]")) return;
    var f = e.target.closest("form"), t = e.target.value;
    f.querySelector(".opts-std").hidden = t === "vf"; f.querySelector(".opts-vf").hidden = t !== "vf";
    f.querySelectorAll(".opts-std input.ok").forEach(function (i) { i.type = t === "multiple" ? "checkbox" : "radio"; if (t === "multiple") i.setAttribute("data-multi", ""); else i.removeAttribute("data-multi"); });
  });
  function tabEvaluacion(c, post) {
    return '<div class="row between" style="margin-bottom:1rem"><p class="muted small" style="margin:0;max-width:60ch">Cada intento toma ' + c.eval_num_preguntas + " preguntas " + (c.eval_aleatoria ? "al azar del banco" : "en el orden del banco") + ". Cada pregunta vale " + String(Math.round(1000 / c.eval_num_preguntas) / 10).replace(".", ",") + ' puntos. Configure intentos, tiempo y retroalimentación en <a href="#/admin/curso/' + c.id + '/editar">Editar datos</a>.</p>' +
      '<div class="toolbar"><a class="btn sm ia" href="#/admin/curso/' + c.id + '/ia?solo=evaluacion">' + L.iconIA + ' Generar preguntas con IA</a><button class="btn sm ghost" data-act="plantilla-preguntas">' + icon("descargar") + ' Plantilla Excel</button><form data-form="importar-preguntas" class="row" style="gap:.4rem"><input type="file" name="archivo" accept=".xlsx" required style="max-width:210px" aria-label="Archivo Excel de preguntas"><button class="btn sm" type="submit">Importar preguntas</button></form></div></div>' +
      '<div class="qlist">' + (c.preguntas.map(function (q, i) {
        return '<div class="qitem ' + (q.activa ? "" : "off") + '" id="pregunta-' + q.id + '"><div class="row between"><b>' + (i + 1) + ". " + esc(q.texto) + '</b><span class="row" style="gap:.3rem">' + (q.valida ? "" : tag("reprobado", "Revisar opciones")) + (q.activa ? "" : tag("oculto", "Inactiva")) +
          tag("", { unica: "Una respuesta", multiple: "Varias respuestas", vf: "Verdadero/Falso" }[q.tipo]) + '</span></div><ol type="A">' + q.opciones.map(function (o) { return '<li class="' + (o.correcta ? "ok" : "") + '">' + esc(o.texto) + (o.correcta ? " ✓" : "") + "</li>"; }).join("") + "</ol>" +
          (q.retroalimentacion ? '<p class="small muted" style="margin:.4rem 0 0">Retroalimentación: ' + esc(q.retroalimentacion) + "</p>" : "") +
          '<div class="toolbar" style="margin-top:.6rem"><details class="box" style="flex:1;margin:0"><summary>Editar</summary><div class="in"><form data-form="pregunta">' + hid("id", q.id) + questionFields(q) + '<button class="btn" type="submit">Guardar pregunta</button></form></div></details>' +
          '<button class="btn sm ghost" data-act="pregunta" data-accion="alternar" data-id="' + q.id + '">' + (q.activa ? "Desactivar" : "Activar") + '</button><button class="btn sm danger" data-act="pregunta" data-accion="eliminar" data-id="' + q.id + '" data-confirm="¿Eliminar esta pregunta?">Eliminar</button></div></div>';
      }).join("") || '<div class="card empty">Aún no hay preguntas. Agregue al menos ' + c.eval_num_preguntas + ".</div>") + "</div>" +
      '<details class="box" open><summary>Agregar pregunta</summary><div class="in"><form data-form="pregunta">' + hid("id", "") + questionFields(null) + '<button class="btn gold" type="submit">' + icon("mas") + " Agregar pregunta</button></form></div></details>";
  }
  L.forms.pregunta = async function (f, d) {
    var ok = [].concat(d.correcta || []).map(String), ops = [0, 1, 2, 3, 4, 5].map(function (i) { return { texto: d["opcion_" + i] || "", correcta: ok.indexOf(String(i)) >= 0 }; }).filter(function (o) { return o.texto.trim(); });
    await api("api_guardar_pregunta", { curso: L._curso.id, id: d.id ? +d.id : null, pregunta: { texto: d.texto, tipo: d.tipo, vf: d.vf, opciones: ops, retroalimentacion: d.retroalimentacion } });
    L.toast("Pregunta guardada."); var y = scrollY; await L.reload(); scrollTo(0, y);
  };
  L.actions.pregunta = async function (el) { var r = await api("api_accion_pregunta", { curso: L._curso.id, id: +el.dataset.id, accion: el.dataset.accion }); if (r.mensaje) L.toast(r.mensaje, "info"); var y = scrollY; await L.reload(); scrollTo(0, y); };
  L.actions["plantilla-preguntas"] = function () {
    XLSX.download(XLSX.write([{ name: "Preguntas", rows: [["pregunta", "opcion_a", "opcion_b", "opcion_c", "opcion_d", "correcta", "retroalimentacion"],
      ["Escriba aquí el enunciado", "Opción A", "Opción B", "Opción C", "Opción D", "B", "Explicación que verá el colaborador"],
      ["Para varias respuestas correctas escriba las letras separadas por coma", "…", "…", "…", "…", "A,C", ""]] }]), "plantilla_preguntas.xlsx");
  };
  L.forms["importar-preguntas"] = async function (f, d) {
    var rows = await XLSX.read(await d.archivo[0].arrayBuffer()), list = [], errs = [];
    rows.slice(1).forEach(function (r, i) {
      if (!r[0] || /^(Escriba aquí|Para varias)/.test(r[0])) return;
      var opts = r.slice(1, 5).map(function (x) { return String(x || "").trim(); }).filter(Boolean);
      var letras = String(r[5] || "").toUpperCase().split(",").map(function (x) { return x.trim(); }).filter(Boolean), idx = letras.map(function (l) { return "ABCD".indexOf(l); });
      if (opts.length < 2 || !idx.length || idx.some(function (x) { return x < 0 || x >= opts.length; })) { errs.push("Fila " + (i + 2) + ": revise las opciones o la respuesta correcta."); return; }
      list.push({ texto: String(r[0]).trim(), tipo: idx.length > 1 ? "multiple" : "unica", retroalimentacion: r[6] || "", opciones: opts.map(function (t, k) { return { texto: t, correcta: idx.indexOf(k) >= 0 }; }) });
    });
    var res = await api("api_importar_preguntas", { curso: L._curso.id, preguntas: list });
    L.flash("Se importaron " + res.creadas + " preguntas."); errs.slice(0, 10).forEach(function (e) { L.flash(e, "error"); }); L.reload();
  };

  function tabParticipantes(c) {
    var cat = c.catalogos, T = { todos: "Todos los colaboradores", area: "Área", linea: "Línea de negocio", ciudad: "Ciudad", grupo: "Grupo", usuario: "Colaborador" };
    return '<div class="grid g2" style="align-items:start"><div class="card"><h3>Reglas de asignación</h3><p class="small muted">Un colaborador participa si cumple cualquiera de estas reglas. Los colaboradores nuevos que encajen se incorporan automáticamente.</p><ul class="mat-list">' +
      (c.asignaciones.map(function (a) { return '<li><span class="grow"><b>' + T[a.tipo] + "</b>" + (a.nombre ? ": " + esc(a.nombre) : "") + '</span><button class="btn sm danger" data-act="quitar-asignacion" data-id="' + a.id + '" data-confirm="¿Retirar esta asignación?">Retirar</button></li>'; }).join("") ||
        '<li class="muted">Sin asignaciones: nadie verá este curso.</li>') + "</ul><p><b>" + c.n_users + '</b> colaboradores asignados en total · <a href="#/admin/curso/' + c.id + '/resultados">ver lista y avance</a></p></div>' +
      '<div class="card"><h3>Asignar participantes</h3><form data-form="asignar"><div class="field"><label>Asignar a</label><select name="tipo" data-assign-type>' + Object.keys(T).map(function (k) { return opt(k, k === "usuario" ? "Colaboradores individuales" : k === "todos" ? T[k] : "Por " + T[k].toLowerCase(), "todos"); }).join("") + "</select></div>" +
      ["area", "linea", "ciudad", "grupo"].map(function (k) { return '<div class="field" data-for="' + k + '" hidden><label>' + T[k] + ' <span class="hint">· Ctrl/Cmd para elegir varios</span></label><select name="ids" multiple size="6" disabled>' + cat[k].map(function (o) { return opt(o.id, o.nombre, ""); }).join("") + "</select>" +
        (cat[k].length ? "" : '<span class="hint">No hay registros. Créelos en Áreas, líneas y ciudades o importe colaboradores.</span>') + "</div>"; }).join("") +
      '<div class="field" data-for="usuario" hidden><label>Cédulas <span class="hint">· una por línea o separadas por coma</span></label><textarea name="cedulas" style="min-height:90px" disabled></textarea></div><button class="btn" type="submit">Asignar</button></form></div></div>' +
      '<div class="card" style="margin-top:1rem"><h3>Ampliación de plazo</h3><p class="small muted">Después del cierre el curso bloquea nuevas participaciones. Autorice una ampliación para todos o para un colaborador puntual.</p>' +
      '<form data-form="ampliacion" class="filters"><div class="field"><label>Nueva fecha y hora límite</label><input type="datetime-local" name="hasta" required></div><div class="field"><label>Cédula <span class="hint">· vacío = todos</span></label><input name="cedula" inputmode="numeric"></div><div class="field grow"><label>Motivo</label><input name="motivo" placeholder="Ej. vacaciones, permiso médico"></div><button class="btn" type="submit">Autorizar ampliación</button></form>' +
      (c.ampliaciones.length ? '<div class="table-wrap"><table><thead><tr><th>Para</th><th>Hasta</th><th>Motivo</th><th>Registrada</th><th></th></tr></thead><tbody>' + c.ampliaciones.map(function (e) {
        return "<tr><td>" + esc(e.persona || "Todos los asignados") + "</td><td>" + L.fcorta(e.hasta) + "</td><td>" + esc(e.motivo || "—") + "</td><td>" + L.fcorta(e.created_at) + '</td><td class="right"><button class="btn sm danger" data-act="revocar-ampliacion" data-id="' + e.id + '">Revocar</button></td></tr>'; }).join("") + "</tbody></table></div>" : "") + "</div>";
  }
  document.addEventListener("change", function (e) { if (e.target.matches("[data-assign-type]")) applyAssign(e.target); });
  function applyAssign(sel) { sel.closest("form").querySelectorAll("[data-for]").forEach(function (el) { var on = el.dataset.for === sel.value; el.hidden = !on; el.querySelectorAll("select,textarea").forEach(function (i) { i.disabled = !on; }); }); }
  L.forms.asignar = async function (f, d) {
    var r = await api("api_asignar", { curso: L._curso.id, tipo: d.tipo, ids: (d.ids || []).map(Number), cedulas: d.cedulas || "" });
    if (r.no_encontradas.length) L.flash("No existen colaboradores con las cédulas: " + r.no_encontradas.join(", "), "error");
    L.flash("Asignación registrada. Participantes asignados: " + r.total + "."); L.reload();
  };
  L.actions["quitar-asignacion"] = async function (el) { await api("api_quitar_asignacion", { curso: L._curso.id, id: +el.dataset.id }); L.flash("Asignación retirada. Los avances y certificados ya registrados se conservan."); L.reload(); };
  L.forms.ampliacion = async function (f, d) { await api("api_ampliacion", { curso: L._curso.id, hasta: d.hasta, cedula: d.cedula, motivo: d.motivo }); L.flash("Ampliación de plazo autorizada."); L.reload(); };
  L.actions["revocar-ampliacion"] = async function (el) { await api("api_ampliacion", { curso: L._curso.id, accion: "revocar", id: +el.dataset.id }); L.flash("Ampliación revocada."); L.reload(); };

  function tabAjustes(c, post) {
    return '<div class="card stack"><div class="row between"><div><h3>Duplicar curso</h3><p class="small muted" style="margin:0">Crea una copia en borrador con sus etapas, materiales y preguntas.</p></div>' + post("estado-curso", "duplicar", "Duplicar") + "</div>" +
      '<div class="row between"><div><h3>Finalizar curso</h3><p class="small muted" style="margin:0">Cierra el curso de inmediato. Solo podrán continuar quienes tengan una ampliación vigente.</p></div>' + post("estado-curso", "finalizar", "Finalizar ahora", "ghost", "¿Finalizar el curso ahora?") + "</div>" +
      '<div class="danger-zone"><h3 style="color:var(--bad)">Eliminar curso</h3><p class="small">El curso desaparece de la plataforma. Los resultados y certificados emitidos se conservan para la trazabilidad y la verificación pública.</p>' +
      '<form data-form="eliminar-curso" class="filters"><div class="field grow"><label>Escriba el nombre exacto del curso para confirmar</label><input name="confirmar" autocomplete="off"></div><button class="btn danger" type="submit">Eliminar curso</button></form></div></div>';
  }
  L.forms["eliminar-curso"] = async function (f, d) { await api("api_estado_curso", { id: L._curso.id, accion: "eliminar", confirmar: d.confirmar }); L.flash("Curso eliminado. Los resultados y certificados emitidos se conservan."); go("/admin/cursos"); };

  // ---------- Resultados ----------
  R("/admin/curso/:id/resultados", async function (id) {
    var d = await api("api_resultados", { curso: +id }), c = d.curso, rows = d.filas; L._res = d;
    var n = rows.length || 1, cnt = function (g) { return rows.filter(function (r) { return g.indexOf(r.ls.grupo) >= 0; }).length; };
    render(shell('<div class="crumbs"><a href="#/admin/cursos">Cursos</a> / <a href="#/admin/curso/' + c.id + '">' + esc(c.titulo) + '</a> / Resultados</div><div class="page-head"><div><h1>Resultados del curso</h1><p>' + esc(c.titulo) + " · " + rows.length + ' participantes asignados</p></div><button class="btn ghost" data-act="resultados-xlsx">' + icon("descargar") + " Exportar a Excel</button></div>" +
      '<div class="kpis" style="margin-bottom:1.2rem"><div class="kpi accent"><b>' + Math.round(100 * cnt(["aprobado"]) / n) + '%</b><span>Cumplimiento</span></div><div class="kpi"><b>' + cnt(["aprobado"]) + '</b><span>Aprobados</span></div><div class="kpi"><b>' + cnt(["reprobado"]) + '</b><span>Reprobados</span></div><div class="kpi"><b>' + cnt(["pendiente", "en_desarrollo", "programado", "vencido"]) + "</b><span>Pendientes</span></div></div>" +
      '<div class="table-wrap"><table><thead><tr><th>Colaborador</th><th>Área / ciudad</th><th>Estado</th><th>Avance</th><th class="num">Intentos</th><th class="num">Mejor nota</th><th>Tiempo</th><th>Certificado</th></tr></thead><tbody>' +
      (rows.map(function (r) { var e = r.pr.enrollment;
        return '<tr><td><a href="#/admin/curso/' + c.id + "/persona/" + r.id + '"><b>' + esc(r.apellidos + " " + r.nombres) + '</b></a><div class="small muted">' + esc(r.cedula) + " · " + esc(r.cargo || "") + '</div></td><td class="small">' + esc(r.area || "—") + "<br>" + esc(r.ciudad || "") + "</td><td>" + tag(r.ls.grupo, r.ls.label) +
          '</td><td style="min-width:110px"><div class="bar ' + (r.ls.grupo === "aprobado" ? "ok" : "") + '"><i style="width:' + r.pr.pct + '%"></i></div><span class="small muted">' + r.pr.pct + ' %</span></td><td class="num">' + r.intentos + '</td><td class="num">' + (e && e.mejor_nota != null ? e.mejor_nota : "—") +
          '</td><td class="small">' + (e ? L.duracion(e.segundos_total) : "—") + '</td><td class="small">' + (r.cert ? esc(r.cert.numero) : "—") + "</td></tr>"; }).join("") || '<tr><td colspan="8" class="empty">Este curso aún no tiene participantes asignados.</td></tr>') + "</tbody></table></div>"));
  });
  L.actions["resultados-xlsx"] = function () {
    var d = L._res;
    XLSX.download(XLSX.write([{ name: "Resultados", title: d.curso.titulo, rows: [["Cédula", "Apellidos", "Nombres", "Cargo", "Área", "Línea de negocio", "Ciudad", "Estado", "Avance %", "Inicio", "Finalización", "Intentos", "Mejor nota", "Tiempo (min)", "Certificado", "Emisión"]].concat(
      d.filas.map(function (r) { var e = r.pr.enrollment || {}; return [r.cedula, r.apellidos, r.nombres, r.cargo, r.area, r.linea, r.ciudad, r.ls.label, r.pr.pct, e.iniciado_at || "", e.finalizado_at || "", r.intentos, e.mejor_nota == null ? "" : e.mejor_nota, Math.round((e.segundos_total || 0) / 60), r.cert ? r.cert.numero : "", r.cert ? r.cert.emitido_at : ""]; })) }]),
      "resultados_curso_" + d.curso.id + ".xlsx");
  };
  R("/admin/curso/:id/persona/:uid", async function (id, uid) {
    var d = await api("api_trazabilidad", { curso: +id, usuario: +uid }), c = d.curso, u = d.persona, e = d.pr.enrollment;
    render(shell('<div class="crumbs"><a href="#/admin/cursos">Cursos</a> / <a href="#/admin/curso/' + c.id + '">' + esc(c.titulo) + '</a> / <a href="#/admin/curso/' + c.id + '/resultados">Resultados</a> / ' + esc(u.apellidos + " " + u.nombres) + "</div>" +
      '<div class="page-head"><div><h1>' + esc(u.nombres + " " + u.apellidos) + "</h1><p>Cédula " + esc(u.cedula) + " · trazabilidad en «" + esc(c.titulo) + '»</p></div><a class="btn ghost" href="#/admin/colaborador/' + u.id + '">Ficha del colaborador</a></div>' +
      '<div class="kpis" style="margin-bottom:1.2rem"><div class="kpi accent"><b>' + d.pr.pct + '%</b><span>Avance</span></div><div class="kpi"><b>' + (e ? L.fcorta(e.iniciado_at) : "—") + '</b><span>Inicio de la capacitación</span></div><div class="kpi"><b>' + (e ? L.duracion(e.segundos_total) : "—") + '</b><span>Tiempo de permanencia</span></div><div class="kpi"><b>' + (e && e.finalizado_at ? L.fcorta(e.finalizado_at) : "—") + "</b><span>Finalización</span></div></div>" +
      '<div class="grid g2" style="align-items:start"><div class="card"><h3>Avance por etapa</h3><table><thead><tr><th>Etapa</th><th>Inicio</th><th>Completada</th><th>Tiempo</th></tr></thead><tbody>' +
      d.etapas.map(function (m) { return "<tr><td>" + esc(m.titulo) + '</td><td class="small">' + (m.iniciado_at ? L.fcorta(m.iniciado_at) : "—") + '</td><td class="small">' + (m.completado_at ? L.fcorta(m.completado_at) : "—") + '</td><td class="small">' + (m.iniciado_at ? L.duracion(m.segundos) : "—") + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      '<div class="card"><h3>Intentos de evaluación</h3><table><thead><tr><th>N.º</th><th>Inicio</th><th>Envío</th><th class="num">Nota</th><th>Resultado</th></tr></thead><tbody>' +
      (d.intentos.map(function (a) { return "<tr><td>" + a.numero + '</td><td class="small">' + L.fcorta(a.iniciado_at) + '</td><td class="small">' + (a.enviado_at ? L.fcorta(a.enviado_at) : "en curso") + '</td><td class="num">' + (a.nota == null ? "—" : a.nota) + "</td><td>" + (a.estado !== "en_curso" ? tag(a.aprobado ? "aprobado" : "reprobado", a.aprobado ? "Aprobado" : a.estado === "expirado" ? "Expirado" : "Reprobado") : "") + "</td></tr>"; }).join("") || '<tr><td colspan="5" class="muted">Sin intentos.</td></tr>') + "</tbody></table>" +
      d.certificados.map(function (x) { return '<p class="small" style="margin:.8rem 0 0">Certificado <b>' + esc(x.numero) + "</b> · emitido " + L.fcorta(x.emitido_at) + " · " + tag(x.estado, x.estado === "vigente" ? "Vigente" : "Anulado") + "</p>"; }).join("") + "</div></div>" +
      '<div class="card" style="margin-top:1rem"><h3>Consultas de materiales</h3><table><thead><tr><th>Fecha</th><th>Material</th><th>Acción</th></tr></thead><tbody>' +
      (d.vistas.map(function (v) { return '<tr><td class="small">' + L.fcorta(v.at) + "</td><td>" + esc(v.titulo) + "</td><td>" + (v.accion === "ver" ? "Visualización" : "Descarga") + "</td></tr>"; }).join("") || '<tr><td colspan="3" class="muted">Sin registros.</td></tr>') + "</tbody></table></div>"));
  });

  // =====================================================================
  //  COLABORADORES
  // =====================================================================
  R("/admin/colaboradores", async function (q) {
    var f = { q: q.get("q") || "", area: q.get("area") || "", rol: q.get("rol") || "", estado: q.get("estado") || "activos" };
    var d = await api("api_usuarios", f), rows = d.filas, page = Math.max(1, +(q.get("p") || 1)), per = 50; L._users = d;
    var vis = rows.slice((page - 1) * per, page * per), pages = Math.max(1, Math.ceil(rows.length / per));
    var link = function (p) { var s = new URLSearchParams(f); s.set("p", p); return "#/admin/colaboradores?" + s; };
    render(shell('<div class="page-head"><div><h1>Colaboradores</h1><p>' + rows.length + ' registros con los filtros actuales.</p></div><div class="toolbar"><button class="btn ghost" data-act="usuarios-xlsx">' + icon("descargar") + ' Exportar</button><a class="btn ghost" href="#/admin/importar">' + icon("subir") + ' Importar desde Excel</a><a class="btn gold" href="#/admin/colaborador/nuevo">' + icon("mas") + " Nuevo colaborador</a></div></div>" +
      '<form class="filters" data-form="usuarios-filtros"><div class="field grow"><label for="q">Buscar</label><input id="q" type="search" name="q" value="' + esc(f.q) + '" placeholder="Cédula, nombre, correo o cargo"></div>' +
      '<div class="field"><label for="area">Área</label><select id="area" name="area"><option value="">Todas</option>' + d.catalogos.area.map(function (a) { return opt(a.id, a.nombre, f.area); }).join("") + "</select></div>" +
      '<div class="field"><label for="rol">Rol</label><select id="rol" name="rol"><option value="">Todos</option>' + Object.keys(L.ROLES).map(function (k) { return opt(k, L.ROLES[k], f.rol); }).join("") + "</select></div>" +
      '<div class="field"><label for="estado">Estado</label><select id="estado" name="estado">' + opt("activos", "Activos", f.estado) + opt("inactivos", "Inactivos", f.estado) + opt("todos", "Todos", f.estado) + '</select></div><button class="btn ghost" type="submit">Filtrar</button></form>' +
      '<div class="table-wrap"><table><thead><tr><th>Colaborador</th><th>Cédula</th><th>Cargo</th><th>Área</th><th>Línea / ciudad</th><th>Rol</th><th>Último ingreso</th></tr></thead><tbody>' +
      (vis.map(function (u) { return '<tr><td><a href="#/admin/colaborador/' + u.id + '"><b>' + esc(u.apellidos + " " + u.nombres) + "</b></a>" + (u.active ? "" : " " + tag("oculto", "Inactivo")) + (u.is_demo ? " " + tag("demo", "Demo") : "") +
        '</td><td class="nowrap">' + esc(u.cedula) + '</td><td class="small">' + esc(u.cargo || "—") + '</td><td class="small">' + esc(u.area || "—") + '</td><td class="small">' + esc(u.linea || "—") + "<br>" + esc(u.ciudad || "") + '</td><td class="small">' + L.ROLES[u.role] + '</td><td class="small">' + (u.last_login ? L.fcorta(u.last_login) : "Nunca") + "</td></tr>"; }).join("") ||
        '<tr><td colspan="7" class="empty">No hay colaboradores con estos filtros.</td></tr>') + "</tbody></table></div>" +
      (pages > 1 ? '<div class="pager">' + (page > 1 ? '<a class="btn sm ghost" href="' + link(page - 1) + '">Anterior</a>' : "") + '<span class="small muted" style="align-self:center">Página ' + page + " de " + pages + "</span>" + (page < pages ? '<a class="btn sm ghost" href="' + link(page + 1) + '">Siguiente</a>' : "") + "</div>" : "")));
  });
  L.forms["usuarios-filtros"] = function (f, d) { var p = new URLSearchParams(); Object.keys(d).forEach(function (k) { if (d[k]) p.set(k, d[k]); }); go("/admin/colaboradores?" + p); };
  L.actions["usuarios-xlsx"] = function () {
    XLSX.download(XLSX.write([{ name: "Colaboradores", title: "Colaboradores registrados", rows: [["Cédula", "Apellidos", "Nombres", "Correo", "Cargo", "Área", "Línea de negocio", "Ciudad", "Rol", "Activo", "Último ingreso"]].concat(
      L._users.filas.map(function (u) { return [u.cedula, u.apellidos, u.nombres, u.email, u.cargo, u.area, u.linea, u.ciudad, L.ROLES[u.role], u.active ? "Sí" : "No", u.last_login || ""]; })) }]), "colaboradores.xlsx");
  };
  R("/admin/colaborador/:id", async function (id) {
    var all = await api("api_usuarios", { estado: "todos" }), u = id === "nuevo" ? null : all.filas.find(function (x) { return x.id === +id; }), cat = all.catalogos, isAdmin = L.S.user.role === "admin";
    if (id !== "nuevo" && !u) throw new Error("El colaborador no existe.");
    var ficha = u ? await api("api_ficha_usuario", { id: u.id }) : null; L._u = u;
    var v = u || { role: "colaborador", grupos: [], carpetas: [] };
    var act = function (a, label, cls, confirm) { return '<button class="btn sm ' + (cls || "ghost") + '" data-act="usuario" data-accion="' + a + '"' + (confirm ? ' data-confirm="' + esc(confirm) + '"' : "") + ">" + label + "</button>"; };
    render(shell('<div class="crumbs"><a href="#/admin/colaboradores">Colaboradores</a> / ' + (u ? esc(u.apellidos + " " + u.nombres) : "Nuevo") + '</div><div class="page-head"><div><h1>' + (u ? esc(u.nombres + " " + u.apellidos) : "Nuevo colaborador") + "</h1>" +
      (u ? "<p>" + L.ROLES[u.role] + " · " + (u.active ? "Activo" : "Inactivo") + (u.locked_until ? " · bloqueado hasta " + L.fcorta(u.locked_until) : "") + "</p>" : "") + "</div>" +
      (u ? '<div class="toolbar">' + act("restablecer", "Generar contraseña temporal", "ghost", "¿Generar una nueva contraseña temporal? La actual dejará de funcionar.") + (u.locked_until ? act("desbloquear", "Desbloquear") : "") +
        (u.active ? act("desactivar", "Desactivar", "danger", "¿Desactivar la cuenta? No podrá ingresar.") : act("activar", "Activar")) + "</div>" : "") + "</div>" +
      '<div id="cred"></div><div class="grid" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:start"><form data-form="usuario" class="card pad-lg">' + hid("id", u ? u.id : "") + '<div class="grid g2">' +
      '<div class="field"><label for="cedula">Cédula <span class="hint">· usuario de ingreso</span></label><input id="cedula" name="cedula" required inputmode="numeric" maxlength="10" value="' + esc(v.cedula || "") + '"></div>' +
      '<div class="field"><label for="email">Correo</label><input id="email" name="email" type="email" value="' + esc(v.email || "") + '"></div>' +
      '<div class="field"><label for="nombres">Nombres</label><input id="nombres" name="nombres" required value="' + esc(v.nombres || "") + '"></div><div class="field"><label for="apellidos">Apellidos</label><input id="apellidos" name="apellidos" required value="' + esc(v.apellidos || "") + '"></div>' +
      '<div class="field span2"><label for="cargo">Cargo</label><input id="cargo" name="cargo" value="' + esc(v.cargo || "") + '"></div>' +
      [["area_id", "area", "Área"], ["linea_id", "linea", "Línea de negocio"], ["ciudad_id", "ciudad", "Ciudad"]].map(function (x) { return '<div class="field"><label for="' + x[0] + '">' + x[2] + '</label><select id="' + x[0] + '" name="' + x[0] + '"><option value="">—</option>' + cat[x[1]].map(function (o) { return opt(o.id, o.nombre, v[x[0]]); }).join("") + "</select></div>"; }).join("") +
      '<div class="field"><label for="grupos">Grupos <span class="hint">· Ctrl/Cmd para varios</span></label><select id="grupos" name="grupos" multiple size="4">' + cat.grupo.map(function (o) { return '<option value="' + o.id + '"' + (v.grupos.indexOf(o.id) >= 0 ? " selected" : "") + ">" + esc(o.nombre) + "</option>"; }).join("") + "</select></div>" +
      (isAdmin ? '<div class="field"><label for="role">Rol</label><select id="role" name="role">' + Object.keys(L.ROLES).map(function (k) { return opt(k, L.ROLES[k], v.role); }).join("") + "</select></div>" +
        '<div class="field"><label>Carpetas que administra <span class="hint">· solo para instructores</span></label>' + all.categorias.map(function (k) { return '<label class="check"><input type="checkbox" name="carpetas" value="' + k.id + '" data-multi' + (v.carpetas.indexOf(k.id) >= 0 ? " checked" : "") + "> " + esc(k.nombre) + "</label>"; }).join("") + "</div>" : "") +
      "</div>" + (u ? "" : '<p class="small muted">Se generará una contraseña temporal que el colaborador deberá cambiar en su primer ingreso.</p>') + '<button class="btn gold" type="submit">' + (u ? "Guardar cambios" : "Crear colaborador") + "</button></form>" +
      (ficha ? '<div class="stack"><div class="card"><h3>Capacitaciones</h3>' + (ficha.cursos.map(function (e) { return '<p class="small" style="margin:.3rem 0">' + esc(e.titulo) + " · " + (e.resultado ? tag(e.resultado, e.resultado === "aprobado" ? "Aprobado" : "Reprobado") : tag("en_desarrollo", "En desarrollo")) + (e.mejor_nota != null ? " · " + e.mejor_nota + "/100" : "") + "</p>"; }).join("") || '<p class="muted small">Sin actividad registrada.</p>') + "</div>" +
        '<div class="card"><h3>Certificados</h3>' + (ficha.certificados.map(function (x) { return '<p class="small" style="margin:.3rem 0"><b>' + esc(x.numero) + "</b> · " + esc(x.curso) + " " + tag(x.estado, x.estado === "vigente" ? "Vigente" : "Anulado") + "</p>"; }).join("") || '<p class="muted small">Sin certificados.</p>') + "</div>" +
        '<div class="card"><h3>Últimos ingresos</h3>' + (ficha.accesos.map(function (a) { return '<p class="small" style="margin:.2rem 0">' + L.fcorta(a.at) + " · " + esc(a.evento.replace(/_/g, " ")) + "</p>"; }).join("") || '<p class="muted small">Sin registros.</p>') + "</div></div>" : "") + "</div>"));
    if (L._pendingCred) { showCred(L._pendingCred[0], L._pendingCred[1]); L._pendingCred = null; }
  });
  function showCred(u, pw) {
    $("#cred").innerHTML = '<div class="card pad-lg cred-card"><h2>Contraseña temporal</h2><p>Entregue estos datos a <b>' + esc(u.nombres + " " + u.apellidos) + "</b> por un canal seguro. Se muestran una sola vez.</p>" +
      '<dl class="dl" style="font-size:1rem;margin:1rem 0"><dt>Usuario (cédula)</dt><dd><span class="code">' + esc(u.cedula) + '</span></dd><dt>Contraseña temporal</dt><dd><span class="code" style="font-size:1.05rem">' + esc(pw) + "</span></dd></dl>" +
      '<p class="small muted" style="margin:0">En su primer ingreso el sistema le pedirá crear una contraseña personal.</p></div>';
    $("#cred").scrollIntoView();
  }
  L.forms.usuario = async function (f, d) {
    var r = await api("api_guardar_usuario", { id: d.id ? +d.id : null, usuario: { cedula: d.cedula.trim(), nombres: d.nombres, apellidos: d.apellidos, email: d.email, cargo: d.cargo,
      area_id: d.area_id, linea_id: d.linea_id, ciudad_id: d.ciudad_id, grupos: (d.grupos || []).map(Number), role: d.role || "colaborador", carpetas: (d.carpetas || []).map(Number) } });
    if (!d.id) { L._pendingCred = [{ nombres: d.nombres, apellidos: d.apellidos, cedula: d.cedula.trim() }, r.clave_temporal]; go("/admin/colaborador/" + r.id); }
    else L.toast("Datos del colaborador actualizados.");
  };
  L.actions.usuario = async function (el) {
    var r = await api("api_accion_usuario", { id: L._u.id, accion: el.dataset.accion });
    if (el.dataset.accion === "restablecer") return showCred(L._u, r.clave_temporal);
    L.toast({ activar: "Cuenta activada.", desactivar: "Cuenta desactivada. Su historial y certificados se conservan.", desbloquear: "Cuenta desbloqueada." }[el.dataset.accion]); L.reload();
  };
  R("/admin/importar", function () {
    render(shell('<div class="crumbs"><a href="#/admin/colaboradores">Colaboradores</a> / Importar</div><div class="page-head"><div><h1>Importar colaboradores desde Excel</h1><p>Crea cuentas nuevas y actualiza los datos de las existentes (por cédula).</p></div></div><div id="imp-res"></div>' +
      '<div class="grid g2" style="align-items:start"><form data-form="importar" class="card pad-lg"><div class="field"><label for="archivo">Archivo Excel (.xlsx)</label><input id="archivo" type="file" name="archivo" accept=".xlsx" required></div>' +
      '<div class="field"><label>Contraseña inicial de las cuentas nuevas</label><label class="check"><input type="radio" name="modo" value="aleatoria" checked> Aleatoria (se descarga un archivo con las credenciales)</label><label class="check"><input type="radio" name="modo" value="cedula"> El número de cédula (menos seguro)</label><span class="hint">En ambos casos el sistema obliga a cambiarla en el primer ingreso.</span></div>' +
      '<button class="btn gold" type="submit" data-busy="Importando…">' + icon("subir") + ' Importar</button></form><div class="card"><h3>Formato</h3><p class="small">Columnas: <span class="code">cedula, nombres, apellidos, email, cargo, area, linea_negocio, ciudad, grupos, rol</span>. Solo las tres primeras son obligatorias. Áreas, líneas, ciudades y grupos nuevos se crean automáticamente.</p>' +
      '<button class="btn ghost" data-act="plantilla-usuarios">' + icon("descargar") + " Descargar plantilla</button></div></div>"));
  });
  L.actions["plantilla-usuarios"] = function () {
    XLSX.download(XLSX.write([{ name: "Colaboradores", rows: [["cedula", "nombres", "apellidos", "email", "cargo", "area", "linea_negocio", "ciudad", "grupos", "rol"],
      ["1710034065", "María Fernanda", "Andrade Castillo", "mandrade@procisa.com.ec", "Analista de Talento Humano", "Talento Humano", "Servicios Industriales", "Quito", "Brigada de emergencia", "colaborador"]] },
      { name: "Instrucciones", rows: [["Una fila por colaborador. La primera fila contiene los encabezados; no la modifique."], ["cedula, nombres y apellidos son obligatorios. La cédula se valida (10 dígitos con dígito verificador)."],
        ["area, linea_negocio, ciudad y grupos se crean automáticamente si no existen. Varios grupos: separados por coma."], ["rol: colaborador (por defecto), instructor o admin (solo lo aplica un administrador general)."],
        ["Si la cédula ya existe, se actualizan sus datos; la contraseña no cambia."], ["Elimine la fila de ejemplo antes de importar."]] }]), "plantilla_colaboradores.xlsx");
  };
  L.forms.importar = async function (f, d) {
    var rows = await XLSX.read(await d.archivo[0].arrayBuffer()), hdr = (rows[0] || []).map(function (h) { return String(h).trim().toLowerCase(); });
    ["cedula", "nombres", "apellidos"].forEach(function (k) { if (hdr.indexOf(k) < 0) throw new Error("Falta la columna obligatoria «" + k + "». Use la plantilla."); });
    var filas = rows.slice(1).map(function (r) { var o = {}; hdr.forEach(function (h, i) { o[h] = String(r[i] == null ? "" : r[i]).trim(); }); return o; });
    var res = await api("api_importar_usuarios", { filas: filas, modo: d.modo });
    if (res.credenciales.length) XLSX.download(XLSX.write([{ name: "Credenciales", rows: [["Cédula", "Apellidos", "Nombres", "Contraseña temporal"]].concat(res.credenciales) }]), "credenciales_temporales.xlsx");
    $("#imp-res").innerHTML = '<div class="card pad-lg" style="margin-bottom:1.2rem"><h2>Resultado de la importación</h2><p><b>' + res.creados + "</b> colaboradores creados · <b>" + res.actualizados + "</b> actualizados · <b>" + res.errores.length + "</b> filas con errores</p>" +
      (res.credenciales.length ? '<p class="notice">Se descargó <b>credenciales_temporales.xlsx</b> con las contraseñas de los colaboradores nuevos. Guárdelo en un lugar seguro: no se puede volver a generar.</p>' : "") +
      (d.modo === "cedula" && res.creados ? '<p class="notice">La contraseña inicial de los colaboradores nuevos es su número de cédula. Deberán cambiarla en el primer ingreso.</p>' : "") +
      (res.errores.length ? '<h3 style="margin-top:1.2rem">Filas no importadas</h3><ul class="small">' + res.errores.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    f.reset();
  };
  R("/admin/catalogos", async function () {
    var c = await api("api_catalogos_min", {}), T = [["areas", "area", "Áreas"], ["lineas", "linea", "Líneas de negocio"], ["ciudades", "ciudad", "Ciudades"], ["grupos", "grupo", "Grupos"]];
    render(shell('<div class="page-head"><div><h1>Áreas, líneas de negocio, ciudades y grupos</h1><p>Catálogos usados para clasificar a los colaboradores y asignar cursos.</p></div></div><div class="grid g2" style="align-items:start">' +
      T.map(function (t) { return '<section class="card" id="' + t[0] + '"><h3>' + t[2] + '</h3><ul class="mat-list">' + (c[t[1]].map(function (o) {
        return '<li><form data-form="catalogo" class="row grow" style="gap:.4rem">' + hid("tabla", t[0]) + hid("accion", "renombrar") + hid("id", o.id) + '<input name="nombre" value="' + esc(o.nombre) + '" style="flex:1;min-width:120px" aria-label="Nombre"><button class="btn sm ghost" type="submit">Guardar</button></form>' +
          '<button class="btn sm danger" data-act="catalogo-borrar" data-tabla="' + t[0] + '" data-id="' + o.id + '" data-confirm="¿Eliminar «' + esc(o.nombre) + '»? Las asignaciones de cursos por este criterio también se retiran.">Eliminar</button></li>'; }).join("") || '<li class="muted">Sin registros.</li>') +
        '</ul><form data-form="catalogo" class="row">' + hid("tabla", t[0]) + hid("accion", "crear") + '<input name="nombre" required placeholder="Nuevo registro" style="flex:1" aria-label="Nuevo registro"><button class="btn sm" type="submit">Agregar</button></form></section>'; }).join("") + "</div>"));
  }, true);
  L.forms.catalogo = async function (f, d) { await api("api_catalogo", d); L.toast("Guardado."); L.reload(); };
  L.actions["catalogo-borrar"] = async function (el) { await api("api_catalogo", { tabla: el.dataset.tabla, accion: "eliminar", id: +el.dataset.id }); L.toast("Registro eliminado."); L.reload(); };

  // =====================================================================
  //  CERTIFICADOS
  // =====================================================================
  R("/admin/certificados", async function (q) {
    var f = { q: q.get("q") || "", estado: q.get("estado") || "", curso: q.get("curso") || "", desde: q.get("desde") || "", hasta: q.get("hasta") || "" };
    var d = await api("api_certificados", f); L._certs = d;
    render(shell('<div class="page-head"><div><h1>Certificados emitidos</h1><p>Consulte, verifique, descargue y, cuando corresponda, anule certificados.</p></div><div class="toolbar">' + L.botonZip() + '<button class="btn ghost" data-act="certs-xlsx">' + icon("descargar") + " Exportar a Excel</button></div></div>" +
      '<form class="filters" data-form="certs-filtros"><div class="field grow"><label for="q">Buscar</label><input id="q" type="search" name="q" value="' + esc(f.q) + '" placeholder="Número, código, cédula, nombre o curso"></div>' +
      '<div class="field"><label for="curso">Curso</label><select id="curso" name="curso"><option value="">Todos</option>' + d.cursos.map(function (c) { return opt(c.id, c.titulo, f.curso); }).join("") + "</select></div>" +
      '<div class="field"><label for="estado">Estado</label><select id="estado" name="estado"><option value="">Todos</option>' + opt("vigente", "Vigentes", f.estado) + opt("anulado", "Anulados", f.estado) + "</select></div>" +
      '<div class="field"><label for="desde">Desde</label><input id="desde" type="date" name="desde" value="' + esc(f.desde) + '"></div><div class="field"><label for="hasta">Hasta</label><input id="hasta" type="date" name="hasta" value="' + esc(f.hasta) + '"></div><button class="btn ghost" type="submit">Filtrar</button></form>' +
      '<div class="table-wrap"><table><thead><tr><th>Número</th><th>Participante</th><th>Curso</th><th class="num">Horas</th><th class="num">Nota</th><th>Emisión</th><th>Estado</th><th></th></tr></thead><tbody>' +
      (d.filas.map(function (r) { return '<tr><td class="nowrap"><b>' + esc(r.numero) + '</b><div class="small muted">' + esc(r.codigo) + "</div></td><td>" + esc(r.snap_apellidos + " " + r.snap_nombres) + '<div class="small muted">' + esc(r.snap_cedula) + "</div></td><td>" + esc(r.snap_curso) + '<div class="small muted">' + esc(r.snap_categoria || "") + '</div></td><td class="num">' + L.horas(r.snap_horas).split(" ")[0] + '</td><td class="num">' + r.nota + '</td><td class="small nowrap">' + L.fcorta(r.emitido_at) + "</td><td>" + tag(r.estado, r.estado === "vigente" ? "Vigente" : "Anulado") +
        (r.motivo_anulacion ? '<div class="small muted">' + esc(r.motivo_anulacion) + "</div>" : "") + '</td><td class="right nowrap"><button class="btn sm ghost" data-act="cert-pdf" data-id="' + r.id + '">PDF</button> <a class="btn sm ghost" href="#/verificar/' + esc(r.codigo) + '" target="_blank">Verificar</a>' +
        (r.estado === "vigente" && L.S.user.role === "admin" ? ' <button class="btn sm danger" data-act="anular" data-id="' + r.id + '" data-numero="' + esc(r.numero) + '">Anular</button>' : "") + "</td></tr>"; }).join("") ||
        '<tr><td colspan="8" class="empty">No hay certificados con estos filtros.</td></tr>') + "</tbody></table></div>"));
  });
  L.forms["certs-filtros"] = function (f, d) { var p = new URLSearchParams(); Object.keys(d).forEach(function (k) { if (d[k]) p.set(k, d[k]); }); go("/admin/certificados" + (p.toString() ? "?" + p : "")); };
  L.actions.anular = async function (el) {
    var motivo = window.prompt("Anular el certificado " + el.dataset.numero + ".\nLa anulación es definitiva y se mostrará en la verificación pública.\n\nEscriba el motivo (mínimo 10 caracteres):");
    if (motivo === null) return;
    await api("api_anular_certificado", { id: +el.dataset.id, motivo: motivo }); L.toast("Certificado anulado."); L.reload();
  };
  L.actions["certs-xlsx"] = function () {
    XLSX.download(XLSX.write([{ name: "Certificados", title: "Certificados emitidos", rows: [["Número", "Código verificación", "Cédula", "Apellidos", "Nombres", "Curso", "Carpeta", "Horas", "Nota", "Emisión", "Estado", "Motivo anulación"]].concat(
      L._certs.filas.map(function (r) { return [r.numero, r.codigo, r.snap_cedula, r.snap_apellidos, r.snap_nombres, r.snap_curso, r.snap_categoria, +r.snap_horas, r.nota, r.emitido_at, r.estado, r.motivo_anulacion || ""]; })) }]), "certificados_emitidos.xlsx");
  };

  // =====================================================================
  //  AJUSTES, AUDITORÍA Y RESPALDO
  // =====================================================================
  R("/admin/ajustes", async function () {
    var d = await api("api_configuracion", {}), s = d.ajustes;
    var firm = function (f) {
      return '<form data-form="firmante" class="grid g2">' + hid("id", f ? f.id : "") + '<div class="field"><label>Nombre</label><input name="nombre" required value="' + esc(f ? f.nombre : "") + '"></div><div class="field"><label>Cargo</label><input name="cargo" required value="' + esc(f ? f.cargo : "") + '"></div>' +
        '<div class="field"><label>Orden</label><input type="number" name="orden" value="' + esc(f ? f.orden : d.firmantes.length + 1) + '"></div><div class="field"><label>Imagen de firma <span class="hint">· PNG con fondo transparente</span></label><input type="file" name="firma" accept="image/png,image/jpeg">' +
        (f && f.firma_url ? '<img src="' + esc(L.safeUrl(f.firma_url)) + '" alt="Firma" style="max-height:48px;margin-top:.4rem;display:block"><label class="check"><input type="checkbox" name="quitar_firma"> Quitar imagen</label>' : "") + "</div>" +
        (f ? '<label class="check span2"><input type="checkbox" name="activo"' + (f.activo ? " checked" : "") + "> Activo</label>" : "") + '<div class="row span2"><button class="btn sm ' + (f ? "" : "gold") + '" type="submit">' + (f ? "Guardar" : "Agregar") + "</button>" +
        (f ? '<button class="btn sm danger" type="button" data-act="borrar-firmante" data-id="' + f.id + '" data-confirm="¿Eliminar este firmante?">Eliminar firmante</button>' : "") + "</div></form>";
    };
    render(shell('<div class="page-head"><div><h1>Firmas y ajustes</h1><p>Responsables de firma, numeración, certificado y datos de demostración.</p></div></div><div class="grid g2" style="align-items:start"><div class="stack">' +
      '<section class="card"><h3>Responsables de firma</h3><p class="small muted">Se imprimen en el certificado en este orden. Los cambios aplican a los certificados que se emitan desde ahora; los ya emitidos conservan sus firmantes.</p>' +
      d.firmantes.map(function (f) { return '<details class="box"><summary>' + esc(f.nombre + " · " + f.cargo) + (f.activo ? "" : " (inactivo)") + '</summary><div class="in">' + firm(f) + "</div></details>"; }).join("") +
      '<details class="box"' + (d.firmantes.length ? "" : " open") + '><summary>Agregar firmante</summary><div class="in">' + firm(null) + "</div></details></section>" +
      '<section class="card" id="demostracion"><h3>Datos de demostración</h3><p class="small muted">Tres cursos de prueba (uno por carpeta), cinco colaboradores y un instructor, todos marcados como demostración. Su contenido no es material oficial. Contraseña de las cuentas de prueba: <span class="code">Procisa2026</span>.</p>' +
      "<p class=\"small\">Cargados ahora: <b>" + d.demo.cursos + "</b> cursos y <b>" + d.demo.usuarios + '</b> usuarios de demostración.</p><button class="btn ghost" data-act="demo-cargar">Cargar demostración</button>' +
      '<form data-form="demo-eliminar" class="filters danger-zone" style="margin-top:1rem"><div class="field grow"><label>Eliminar todo lo marcado como demostración <span class="hint">· escriba ELIMINAR</span></label><input name="confirmar" autocomplete="off"></div><button class="btn danger" type="submit">Eliminar demostración</button></form></section></div>' +
      '<form data-form="ajustes" class="card"><h3>Numeración y certificado</h3><div class="field"><label for="cert_prefijo">Prefijo del número</label><input id="cert_prefijo" name="cert_prefijo" value="' + esc(s.cert_prefijo) + '" required>' +
      '<span class="hint">Formato resultante: ' + esc(s.cert_prefijo) + "-" + new Date().getFullYear() + "-000001. La secuencia es consecutiva por año y se controla en el servidor.</span></div>" +
      (d.secuencias.length ? '<p class="small">Último número emitido: ' + d.secuencias.map(function (q) { return q.anio + " → " + ("00000" + q.ultimo).slice(-6); }).join(", ") + "</p>" : "") +
      '<div class="field"><label for="ciudad_emision">Ciudad de emisión</label><input id="ciudad_emision" name="ciudad_emision" value="' + esc(s.ciudad_emision) + '"></div>' +
      '<div class="field"><label for="op">Intensidad de la marca de agua CICSA <span class="hint">· 0 a 30 %; recomendado 8–10 %</span></label><input id="op" name="opacidad" type="number" min="0" max="30" step="1" value="' + Math.round(+s.marca_agua_opacidad * 100) + '"></div>' +
      '<div class="field"><label>Logotipos del certificado</label><div class="logos-box"><img src="img/brand/logo_procisa.png" alt="Logotipo PROCISA"><img src="img/brand/marca_agua_cicsa.png" alt="Marca de agua CICSA"></div><span class="hint">Logotipo PROCISA en el encabezado y logotipo CICSA como marca de agua.</span></div>' +
      '<button class="btn gold" type="submit">Guardar ajustes</button> <button class="btn ghost" type="button" data-act="cert-muestra">' + icon("ojo") + " Ver certificado de muestra</button></form></div>"));
  }, true);
  L.forms.ajustes = async function (f, d) {
    await api("api_configuracion", { accion: "general", cert_prefijo: d.cert_prefijo.trim().toUpperCase(), ciudad_emision: d.ciudad_emision.trim(), marca_agua_opacidad: String(Math.min(30, Math.max(0, +d.opacidad || 0)) / 100) });
    L.toast("Configuración guardada."); L.reload();
  };
  L.forms.firmante = async function (f, d) {
    var firma = null; if (d.firma && d.firma.length) firma = (await L.upload(d.firma[0], "firmas")).url;
    await api("api_configuracion", { accion: "firmante", firmante: { id: d.id, nombre: d.nombre, cargo: d.cargo, orden: +d.orden || 0, activo: d.id ? !!d.activo : true, firma_url: firma, quitar_firma: !!d.quitar_firma } });
    L.toast("Firmante guardado. Aplica a los certificados que se emitan desde ahora."); L.reload();
  };
  L.actions["borrar-firmante"] = async function (el) { await api("api_configuracion", { accion: "eliminar_firmante", id: +el.dataset.id }); L.reload(); };
  L.actions["demo-cargar"] = async function () { await api("api_demo", { accion: "cargar" }); L.flash("Datos de demostración cargados. Contraseña de las cuentas de prueba: Procisa2026."); L.reload(); };
  L.forms["demo-eliminar"] = async function (f, d) { var r = await api("api_demo", { accion: "eliminar", confirmar: d.confirmar }); L.flash("Se eliminaron " + r.cursos + " cursos y " + r.usuarios + " usuarios de demostración con todos sus registros."); L.reload(); };
  L.actions["cert-muestra"] = async function () {
    var d = await api("api_configuracion", {});
    var blob = await CERT.pdf({ base: "", nombres: "María Fernanda", apellidos: "Andrade Castillo", cedula: "1710034065", curso: "Curso de ejemplo para vista previa",
      temario: "Introducción y objetivos\nConceptos fundamentales\nCasos prácticos\nEvaluación final", horas: 2, emitido_at: new Date().toISOString(), numero: d.ajustes.cert_prefijo + "-" + new Date().getFullYear() + "-000000",
      codigo: "MUES-TRAV-ISTA", ciudad: d.ajustes.ciudad_emision, firmantes: d.firmantes.filter(function (f) { return f.activo; }), opacidad: d.ajustes.marca_agua_opacidad,
      url_verificacion: location.origin + location.pathname + "#/verificar/MUES-TRAV-ISTA" });
    window.open(URL.createObjectURL(blob), "_blank") || XLSX.download(blob, "certificado_muestra.pdf");
  };

  R("/admin/auditoria", async function (q) {
    var tipo = q.get("tipo") || "cambios", f = { tipo: tipo, q: q.get("q") || "", desde: q.get("desde") || "", hasta: q.get("hasta") || "" };
    var d = await api("api_auditoria", f); L._aud = d; L._audTipo = tipo;
    render(shell('<div class="page-head"><div><h1>Historial de auditoría</h1><p>Toda modificación administrativa queda registrada con usuario, fecha, acción y registro afectado. Este historial no se puede editar.</p></div><button class="btn ghost" data-act="aud-xlsx">' + icon("descargar") + " Exportar</button></div>" +
      '<nav class="tabs"><a href="#/admin/auditoria" class="' + (tipo !== "accesos" ? "on" : "") + '">Cambios administrativos</a><a href="#/admin/auditoria?tipo=accesos" class="' + (tipo === "accesos" ? "on" : "") + '">Ingresos a la plataforma</a></nav>' +
      '<form class="filters" data-form="aud-filtros">' + hid("tipo", tipo) + '<div class="field grow"><label for="q">Buscar</label><input id="q" type="search" name="q" value="' + esc(f.q) + '" placeholder="Usuario, cédula, acción, registro"></div>' +
      (tipo !== "accesos" ? '<div class="field"><label for="desde">Desde</label><input id="desde" type="date" name="desde" value="' + esc(f.desde) + '"></div><div class="field"><label for="hasta">Hasta</label><input id="hasta" type="date" name="hasta" value="' + esc(f.hasta) + '"></div>' : "") + '<button class="btn ghost" type="submit">Filtrar</button></form>' +
      '<div class="table-wrap"><table>' + (tipo === "accesos" ? "<thead><tr><th>Fecha</th><th>Cédula</th><th>Evento</th><th>Navegador</th></tr></thead><tbody>" +
        (d.filas.map(function (r) { return '<tr><td class="nowrap small">' + L.fcorta(r.at) + "</td><td>" + esc(r.cedula || "—") + "</td><td>" + tag(/fallido|bloqueado/.test(r.evento) ? "reprobado" : "", r.evento.replace(/_/g, " ")) + '</td><td class="small muted">' + esc((r.agente || "").slice(0, 90)) + "</td></tr>"; }).join("") || '<tr><td colspan="4" class="empty">Sin registros.</td></tr>')
        : "<thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Registro afectado</th><th>Detalle</th></tr></thead><tbody>" +
        (d.filas.map(function (r) { return '<tr><td class="nowrap small">' + L.fcorta(r.at) + '</td><td class="small">' + esc(r.usuario) + "</td><td><b>" + esc(r.accion.replace(/_/g, " ")) + '</b></td><td class="small">' + esc(r.entidad) + (r.entidad_id ? " #" + esc(r.entidad_id) : "") + '</td><td class="small muted" style="max-width:420px;word-break:break-word">' + esc(r.detalle ? JSON.stringify(r.detalle).slice(0, 300) : "") + "</td></tr>"; }).join("") || '<tr><td colspan="5" class="empty">Sin registros.</td></tr>')) +
      '</tbody></table></div><p class="small muted">Se muestran los 1.000 registros más recientes con los filtros aplicados.</p>'));
  }, true);
  L.forms["aud-filtros"] = function (f, d) { var p = new URLSearchParams(); Object.keys(d).forEach(function (k) { if (d[k]) p.set(k, d[k]); }); go("/admin/auditoria?" + p); };
  L.actions["aud-xlsx"] = function () {
    var rows = L._audTipo === "accesos" ? [["Fecha", "Cédula", "Evento", "Navegador"]].concat(L._aud.filas.map(function (r) { return [r.at, r.cedula, r.evento, r.agente]; }))
      : [["Fecha", "Usuario", "Acción", "Entidad", "Registro", "Detalle"]].concat(L._aud.filas.map(function (r) { return [r.at, r.usuario, r.accion, r.entidad, r.entidad_id, r.detalle ? JSON.stringify(r.detalle) : ""]; }));
    XLSX.download(XLSX.write([{ name: "Auditoría", rows: rows }]), "auditoria_" + L._audTipo + ".xlsx");
  };
  R("/admin/respaldo", function () {
    render(shell('<div class="page-head"><div><h1>Copias de seguridad</h1><p>Descargue una copia completa de la información de la plataforma.</p></div></div>' +
      '<div class="card stack" style="max-width:760px"><p>La base de datos en la nube guarda la información de forma permanente. Además, descargue periódicamente una copia propia (se recomienda una vez por semana y siempre antes de cambios importantes) y guárdela en una carpeta segura de la empresa.</p>' +
      '<ul class="small"><li><b>Copia de datos (JSON):</b> colaboradores (sin contraseñas), cursos, etapas, preguntas, intentos, calificaciones, certificados, firmantes, configuración y auditoría.</li><li><b>Libro Excel:</b> las mismas tablas en hojas separadas, para consulta.</li><li>Los videos y documentos cargados se conservan en el almacenamiento de archivos y sus enlaces quedan dentro de la copia.</li></ul>' +
      '<div class="row"><button class="btn gold" data-act="respaldo-json">' + icon("respaldo") + ' Descargar copia de datos (JSON)</button><button class="btn ghost" data-act="respaldo-xlsx">' + icon("descargar") + " Descargar en Excel</button></div></div>"));
  }, true);
  async function backup() { return api("api_respaldo", {}); }
  var stamp = function () { return new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "").replace(/(\d{8})(\d{4})/, "$1_$2"); };
  L.actions["respaldo-json"] = async function () { var b = await backup(); XLSX.download(new Blob([JSON.stringify({ plataforma: "PROCISA Formación", generado: new Date().toISOString(), datos: b }, null, 1)], { type: "application/json" }), "respaldo_formacion_" + stamp() + ".json"); };
  L.actions["respaldo-xlsx"] = async function () {
    var b = await backup();
    XLSX.download(XLSX.write(Object.keys(b).filter(function (k) { return b[k].length; }).map(function (k) {
      var cols = Object.keys(b[k][0]);
      return { name: k, rows: [cols].concat(b[k].map(function (r) { return cols.map(function (c) { var v = r[c]; return v !== null && typeof v === "object" ? JSON.stringify(v) : v; }); })) };
    })), "respaldo_formacion_" + stamp() + ".xlsx");
  };
})();
