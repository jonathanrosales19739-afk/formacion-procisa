/* Plataforma de Formación Grupo Carso – PROCISA Ecuador · núcleo y pantallas del colaborador */
(function () {
  "use strict";
  var CFG = window.LMS_CONFIG || {};
  var LMS = window.LMS = { views: {}, forms: {}, actions: {} };

  // ---------------- Utilidades ----------------
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var esc = LMS.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function toDate(v) { if (!v) return null; var d = new Date(String(v).replace(" ", "T").slice(0, 19)); return isNaN(d) ? null : d; }
  var fecha = LMS.fecha = function (v, hora) { var d = toDate(v); if (!d) return "—"; var t = d.getDate() + " de " + MESES[d.getMonth()] + " de " + d.getFullYear();
    return hora ? t + ", " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) : t; };
  var fcorta = LMS.fcorta = function (v, hora) { var d = toDate(v); if (!d) return "—"; var p = function (n) { return ("0" + n).slice(-2); };
    return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear() + (hora === false ? "" : " " + p(d.getHours()) + ":" + p(d.getMinutes())); };
  var horas = LMS.horas = function (h) { h = +h; var t = String(Math.round(h * 100) / 100).replace(".", ","); return t + (h === 1 ? " hora" : " horas"); };
  var num = function (h) { return String(Math.round(+h * 100) / 100).replace(".", ","); };
  var duracion = LMS.duracion = function (s) { s = +s || 0; var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? h + " h " + ("0" + m).slice(-2) + " min" : m + " min"; };
  var tam = LMS.tam = function (n) { if (!n) return ""; var u = ["B", "KB", "MB", "GB"], i = 0; while (n >= 1024 && i < 3) { n /= 1024; i++; } return (i ? n.toFixed(1) : n) + " " + u[i]; };
  var lineas = LMS.lineas = function (t) { return String(t || "").split(/\n+/).map(function (l) { return l.replace(/^[\s\-•]+/, "").trim(); }).filter(Boolean); };
  var formato = LMS.formato = function (t) {
    if (!t) return ""; var out = [], list = false;
    String(t).split("\n").forEach(function (raw) {
      var l = raw.replace(/\s+$/, ""), inl = function (x) { return esc(x).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); };
      if (/^\s*[-•]\s+/.test(l)) { if (!list) { out.push("<ul>"); list = true; } out.push("<li>" + inl(l.replace(/^\s*[-•]\s+/, "")) + "</li>"); return; }
      if (list) { out.push("</ul>"); list = false; }
      if (!l.trim()) return;
      out.push(l.indexOf("## ") === 0 ? "<h3>" + inl(l.slice(3)) + "</h3>" : "<p>" + inl(l) + "</p>");
    });
    if (list) out.push("</ul>"); return out.join("");
  };
  var safeUrl = LMS.safeUrl = function (u) { u = String(u || ""); return /^(https?:\/\/|\/)/i.test(u) ? u : "#"; };
  var absUrl = LMS.absUrl = function (u) { return u && u[0] === "/" ? location.origin + location.pathname.replace(/[^/]*$/, "") + u.slice(1) : u; };
  var assetUrl = LMS.assetUrl = function (u) { return u && u[0] === "/" ? u.slice(1) : u; };

  var ICONS = {
    personas: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2"/><circle cx="17" cy="9" r="2.4"/><path d="M15.8 14.4c2.4.1 4.4 1.7 5 4.6"/>',
    casco: '<path d="M3 16h18v2.2H3z"/><path d="M5 16a7 7 0 0 1 14 0"/><path d="M12 9V5.5M9.5 9.6 9 6.6M14.5 9.6 15 6.6"/>',
    calidad: '<circle cx="12" cy="9.5" r="5.5"/><path d="m9.6 9.6 1.7 1.7 3.2-3.4"/><path d="m8.5 14.2-1.8 6.3 5.3-2.3 5.3 2.3-1.8-6.3"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 16.5h7M8.5 13h7"/>',
    imagen: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m21 16-5-5-9 9"/>',
    enlace: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    sello: '<circle cx="12" cy="9" r="5.5"/><path d="M12 6.5v5M9.5 9h5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>',
    panel: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    cursos: '<path d="M3 7.5 12 3l9 4.5-9 4.5z"/><path d="M7 10v5c1.2 1.4 3 2.2 5 2.2s3.8-.8 5-2.2v-5"/><path d="M21 7.5V13"/>',
    usuarios: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.7-3.7 3.5-6 7-6s6.3 2.3 7 6"/>',
    auditoria: '<path d="M9 4h6M9 4a2 2 0 0 0-2 2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-1a2 2 0 0 0-2-2"/><path d="M8 12h8M8 16h5"/>',
    respaldo: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6"/><path d="M5 12v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-6"/>',
    config: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    descargar: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', subir: '<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>',
    ojo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    mas: '<path d="M12 5v14M5 12h14"/>', izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    escudo: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12 2.2 2.2 4.3-4.4"/>',
    alerta: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.3"/>',
    carpeta: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    legal: '<path d="M12 3.5v16.5M7.5 20.5h9M5 6.5h14M8.5 5.2 12 3.5l3.5 1.7"/><path d="M5 6.5 2.5 12.5a2.6 2.6 0 0 0 5 0z"/><path d="M19 6.5l-2.5 6a2.6 2.6 0 0 0 5 0z"/>',
    calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'
  };
  ICONS.pdf = ICONS.word = ICONS.ppt = ICONS.otro = ICONS.doc;
  var icon = LMS.icon = function (n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || ICONS.doc) + "</svg>"; };
  LMS.KIND = { video: "Video", pdf: "Documento PDF", word: "Documento Word", ppt: "Presentación", imagen: "Imagen / infografía", otro: "Material complementario", enlace: "Enlace externo" };
  LMS.ESTADOS = { borrador: "Borrador", programado: "Programado", publicado: "Publicado", en_curso: "En curso", finalizado: "Finalizado" };
  LMS.ROLES = { admin: "Administrador general", instructor: "Administrador de área / Instructor", colaborador: "Colaborador" };

  // ---------------- Sesión ----------------
  var store = (function () { try { localStorage.setItem("_t", "1"); localStorage.removeItem("_t"); return localStorage; } catch (e) { var m = {}; return { getItem: function (k) { return m[k] || null; }, setItem: function (k, v) { m[k] = v; }, removeItem: function (k) { delete m[k]; } }; } })();
  var S = LMS.S = { token: store.getItem("lms_t"), user: JSON.parse(store.getItem("lms_u") || "null"), flash: [] };
  function saveSession(tok, user) { S.token = tok; S.user = user; if (tok) { store.setItem("lms_t", tok); store.setItem("lms_u", JSON.stringify(user)); } else { store.removeItem("lms_t"); store.removeItem("lms_u"); } }
  LMS.saveSession = saveSession;
  LMS.isStaff = function () { return S.user && (S.user.role === "admin" || S.user.role === "instructor"); };

  // ---------------- API ----------------
  function headers(extra) {
    var h = Object.assign({ apikey: CFG.key }, extra || {});
    if (CFG.key && CFG.key.indexOf("sb_") !== 0) h.Authorization = "Bearer " + CFG.key;
    return h;
  }
  var api = LMS.api = async function (fn, p) {
    var body = Object.assign({}, p || {}); if (S.token) body.t = S.token;
    var res;
    try { res = await fetch(CFG.url + "/rest/v1/rpc/" + fn, { method: "POST", headers: headers({ "Content-Type": "application/json" }), body: JSON.stringify({ p: body }) }); }
    catch (e) { throw new Error("No hay conexión con la plataforma. Revise su internet e intente de nuevo."); }
    var data = null; try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      var msg = (data && (data.message || data.msg)) || "Ocurrió un error inesperado (" + res.status + ").";
      if (msg === "SESSION") { saveSession(null, null); flash("Su sesión expiró. Ingrese nuevamente.", "info"); go("/ingresar"); throw new Error("SESSION"); }
      throw new Error(msg);
    }
    return data;
  };
  LMS.publicFileUrl = function (path) { return CFG.url + "/storage/v1/object/public/formacion/" + path; };
  LMS.upload = function (file, carpeta, onProgress) {
    return new Promise(async function (resolve, reject) {
      if (file.size > 50 * 1024 * 1024) return reject(new Error("El archivo supera 50 MB. Para videos grandes, súbalos a YouTube (como «No listado») u OneDrive y agregue el enlace."));
      var t; try { t = await api("api_permiso_carga", { nombre: file.name, carpeta: carpeta || "materiales" }); } catch (e) { return reject(e); }
      var x = new XMLHttpRequest(); x.open("POST", CFG.url + "/storage/v1/object/formacion/" + t.path);
      var h = headers({ "Content-Type": file.type || "application/octet-stream", "x-upsert": "false", "cache-control": "3600" });
      Object.keys(h).forEach(function (k) { x.setRequestHeader(k, h[k]); });
      x.upload.onprogress = function (e) { if (onProgress && e.lengthComputable) onProgress(Math.round(100 * e.loaded / e.total)); };
      x.onload = function () { if (x.status >= 200 && x.status < 300) resolve({ path: t.path, url: LMS.publicFileUrl(t.path), size: file.size, name: file.name, type: file.type });
        else { var m = "No se pudo subir el archivo (" + x.status + ")."; try { m = JSON.parse(x.responseText).message || m; } catch (e) {} reject(new Error(m)); } };
      x.onerror = function () { reject(new Error("Se interrumpió la carga del archivo. Revise su conexión.")); };
      x.send(file);
    });
  };

  // ---------------- Navegación ----------------
  var go = LMS.go = function (path) { if (location.hash === "#" + path) route(); else location.hash = path; };
  var flash = LMS.flash = function (msg, kind) { S.flash.push([kind || "ok", msg]); };
  function flashes() { var h = S.flash.map(function (f) { return '<li class="flash ' + f[0] + '">' + esc(f[1]) + "</li>"; }).join(""); S.flash = []; return h ? '<ul class="flashes" role="status">' + h + "</ul>" : ""; }
  LMS.toast = function (msg, kind) {
    var t = document.createElement("div"); t.className = "toast " + (kind || "ok"); t.textContent = msg; t.setAttribute("role", "status");
    document.body.appendChild(t); setTimeout(function () { t.classList.add("out"); }, 3800); setTimeout(function () { t.remove(); }, 4300);
  };

  var ROUTES = [];
  LMS.route = function (pattern, fn, opts) { ROUTES.push({ re: new RegExp("^" + pattern.replace(/:(\w+)/g, "([^/]+)") + "$"), fn: fn, opts: opts || {} }); };
  var current = { path: null };
  async function route() {
    var full = location.hash.slice(1) || "/", qpos = full.indexOf("?"), path = qpos >= 0 ? full.slice(0, qpos) : full;
    var query = new URLSearchParams(qpos >= 0 ? full.slice(qpos + 1) : "");
    LMS.stopTimers();
    if (!CFG.url || !CFG.key) { render(shell('<div class="card pad-lg narrow" style="margin:2rem auto"><h1>Configuración pendiente</h1><p>Falta definir la conexión con la base de datos en <span class="code">config.js</span>.</p></div>', { bare: true })); return; }
    for (var i = 0; i < ROUTES.length; i++) {
      var r = ROUTES[i], m = path.match(r.re); if (!m) continue;
      if (!r.opts.public && !S.token) { go("/ingresar"); return; }
      if (r.opts.staff && !LMS.isStaff()) { render(shell(errorCard("Acceso restringido", "Su perfil no tiene permiso para ver esta página."))); return; }
      if (!r.opts.public && S.user && S.user.must_change && path !== "/cambiar-clave") { flash("Por seguridad, establezca una contraseña personal antes de continuar.", "info"); go("/cambiar-clave"); return; }
      current.path = path;
      try { await r.fn.apply(null, m.slice(1).map(decodeURIComponent).concat([query])); }
      catch (e) { if (e.message !== "SESSION") render(shell(errorCard("No se pudo cargar la página", e.message), { admin: path.indexOf("/admin") === 0 })); }
      window.scrollTo(0, 0); return;
    }
    render(shell(errorCard("Página no encontrada", "El recurso solicitado no existe o fue retirado.")));
  }
  LMS.reload = route;
  window.addEventListener("hashchange", route);
  function errorCard(t, m) { return '<div class="card pad-lg narrow" style="margin:2rem auto"><h1>' + esc(t) + "</h1><p>" + esc(m) + '</p><a class="btn" href="#/">Volver al inicio</a></div>'; }
  LMS.errorCard = errorCard;

  // ---------------- Estructura ----------------
  var render = LMS.render = function (html) { $("#app").innerHTML = html; bind($("#app")); $("#app").focus({ preventScroll: true }); };
  var shell = LMS.shell = function (content, o) {
    o = o || {}; var u = S.user, p = current.path || "";
    var nav = u ? '<nav class="nav" aria-label="Principal">' +
      '<a href="#/" class="' + (p === "/" || /^\/(carpeta|curso)/.test(p) ? "on" : "") + '">Inicio</a>' +
      '<a href="#/perfil" class="' + (p === "/perfil" && !/certificados/.test(location.hash) ? "on" : "") + '">Mis capacitaciones</a>' +
      '<a href="#/perfil?tab=certificados" class="' + (/tab=certificados/.test(location.hash) ? "on" : "") + '">Mis certificados</a>' +
      (LMS.isStaff() ? '<a href="#/admin/panel" class="' + (p.indexOf("/admin") === 0 ? "on" : "") + '">Administración</a>' : "") + "</nav>" +
      '<div class="who"><span class="avatar" aria-hidden="true">' + esc((u.nombres || "")[0] || "") + esc((u.apellidos || "")[0] || "") + "</span><span>" +
      esc(String(u.nombres).split(" ")[0] + " " + String(u.apellidos).split(" ")[0]) + '</span><button class="linkbtn" data-act="salir">Salir</button></div>' : "";
    var top = o.bare ? "" : '<header class="topbar" id="topbar"><div class="in"><a class="brand" href="#/"><small>PLATAFORMA DE FORMACIÓN</small><b>Grupo Carso – PROCISA Ecuador</b></a>' +
      (u ? '<button class="menu-toggle" type="button" aria-label="Abrir menú" data-act="menu">' + icon("menu") + "</button>" : "") + nav + "</div></header>";
    if (o.admin) return top + '<div class="admin">' + LMS.sideNav() + '<main class="admin-main">' + flashes() + content + "</main></div>";
    if (o.full) return top + flashes() + content;
    return top + '<main class="wrap ' + (o.narrow ? "narrow" : "") + '">' + flashes() + content + "</main>";
  };
  LMS.flashes = flashes;
  LMS.tag = function (code, label) { return '<span class="tag ' + esc(code) + '">' + esc(label) + "</span>"; };

  // ---------------- Formularios y acciones (delegación) ----------------
  function bind(root) {
    $$("form[data-form]", root).forEach(function (f) {
      f.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (f.dataset.confirm && !window.confirm(f.dataset.confirm)) return;
        var btn = f.querySelector("button[type=submit]:not([data-keep])"), old = btn && btn.innerHTML;
        if (btn) { btn.disabled = true; btn.innerHTML = btn.dataset.busy || "Procesando…"; }
        try { await LMS.forms[f.dataset.form](f, formData(f), e); }
        catch (err) { if (err.message !== "SESSION") LMS.toast(err.message, "error"); }
        finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } }
      });
    });
  }
  LMS.bind = bind;
  document.addEventListener("click", async function (e) {
    var el = e.target.closest("[data-act]"); if (!el) return;
    var fn = LMS.actions[el.dataset.act]; if (!fn) return;
    e.preventDefault();
    if (el.dataset.confirm && !window.confirm(el.dataset.confirm)) return;
    if (el.disabled) return; el.disabled = true;
    try { await fn(el, e); } catch (err) { if (err.message !== "SESSION") LMS.toast(err.message, "error"); } finally { el.disabled = false; }
  });
  function formData(f) {
    var o = {};
    $$("input,select,textarea", f).forEach(function (el) {
      if (!el.name || el.disabled) return;
      if (el.type === "checkbox") { if (el.dataset.multi !== undefined) { (o[el.name] = o[el.name] || []); if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; }
      else if (el.type === "radio") { if (el.checked) o[el.name] = el.value; }
      else if (el.type === "file") o[el.name] = el.files;
      else if (el.multiple) o[el.name] = Array.from(el.selectedOptions).map(function (x) { return x.value; });
      else o[el.name] = el.value;
    });
    return o;
  }
  LMS.actions.salir = async function () { try { await api("api_salir", {}); } catch (e) {} saveSession(null, null); flash("Sesión cerrada correctamente."); go("/ingresar"); };
  LMS.actions.menu = function () { $("#topbar").classList.toggle("open"); };

  // ---------------- Temporizadores ----------------
  var timers = [];
  LMS.every = function (ms, fn) { timers.push(setInterval(fn, ms)); };
  LMS.stopTimers = function () { timers.forEach(clearInterval); timers = []; window.onbeforeunload = null; };

  // =====================================================================
  //  ACCESO
  // =====================================================================
  function authLayout(form) {
    return '<div class="auth"><section class="art"><div style="position:relative;z-index:1"><div class="k">PLATAFORMA DE FORMACIÓN</div><h1>Grupo Carso –<br>PROCISA Ecuador</h1>' +
      "<p>Aprende, desarrolla tus competencias y fortalece nuestra cultura organizacional.</p></div>" +
      '<div class="three"><div>' + icon("personas") + " Recursos Humanos</div><div>" + icon("casco") + " Seguridad Industrial y Medio Ambiente</div><div>" + icon("calidad") + " Calidad</div><div>" + icon("legal") + " Legal</div></div></section>" +
      '<section class="panel"><div style="width:100%;max-width:380px"><img class="auth-logo" src="img/brand/logo_procisa.png" alt="Carso · PROCISA Ecuador S.A.">' + flashes() + form + "</div></section></div>";
  }
  LMS.route("/ingresar", async function () {
    var st = await api("api_estado", {});
    if (!st.instalado) return go("/instalacion");
    if (S.token) return go("/");
    render(authLayout('<form data-form="ingresar" autocomplete="on"><h2>Ingresar</h2><p class="muted">Use su número de cédula y su contraseña personal.</p>' +
      '<div class="field"><label for="cedula">Número de cédula</label><input id="cedula" name="cedula" type="text" inputmode="numeric" autocomplete="username" required maxlength="20" autofocus></div>' +
      '<div class="field"><label for="password">Contraseña</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>' +
      '<button class="btn lg" type="submit" style="width:100%;justify-content:center" data-busy="Ingresando…">Ingresar</button>' +
      '<p class="small" style="margin-top:1.1rem"><a href="#/recuperar">¿Olvidó su contraseña?</a></p>' +
      '<p class="small muted" style="margin-top:2rem">¿Recibió un certificado? <a href="#/verificar">Verifique su autenticidad</a>.</p></form>'));
  }, { public: true });
  LMS.forms.ingresar = async function (f, d) {
    var r = await api("api_ingresar", { cedula: d.cedula.trim(), password: d.password, agente: navigator.userAgent });
    if (r.error) { LMS.toast(r.error, "error"); f.password.value = ""; f.password.focus(); return; }
    saveSession(r.token, r.user); go(r.user.must_change ? "/cambiar-clave" : "/");
  };
  LMS.route("/recuperar", function () {
    render(authLayout('<h2>Recuperar contraseña</h2><p>Por seguridad, las contraseñas se restablecen a través de <b>Talento Humano</b> o del <b>administrador de la plataforma</b>.</p>' +
      '<p class="muted">Comuníquese con ellos e indique su número de cédula. Le entregarán una contraseña temporal que deberá cambiar en su primer ingreso.</p>' +
      '<a class="btn" href="#/ingresar">Volver a ingresar</a>'));
  }, { public: true });
  LMS.route("/instalacion", async function () {
    var st = await api("api_estado", {}); if (st.instalado) return go("/ingresar");
    render(authLayout('<form data-form="instalar"><h2>Instalación inicial</h2><p class="muted">Cree la cuenta del administrador general. Esta pantalla solo está disponible mientras no exista ninguno.</p>' +
      '<div class="field"><label for="i-ced">Cédula</label><input id="i-ced" name="cedula" required inputmode="numeric" maxlength="10"></div>' +
      '<div class="grid g2"><div class="field"><label for="i-nom">Nombres</label><input id="i-nom" name="nombres" required></div><div class="field"><label for="i-ape">Apellidos</label><input id="i-ape" name="apellidos" required></div></div>' +
      '<div class="field"><label for="i-mail">Correo institucional</label><input id="i-mail" name="email" type="email"></div>' +
      '<div class="field"><label for="i-car">Cargo</label><input id="i-car" name="cargo"></div>' +
      '<div class="field"><label for="i-pw">Contraseña <span class="hint">· mínimo 8 caracteres, con letras y números</span></label><input id="i-pw" name="password" type="password" required minlength="8" autocomplete="new-password"></div>' +
      '<div class="field"><label for="i-pw2">Confirmar contraseña</label><input id="i-pw2" name="confirmacion" type="password" required minlength="8" autocomplete="new-password"></div>' +
      '<button class="btn lg" type="submit" style="width:100%;justify-content:center">Crear administrador</button></form>'));
  }, { public: true });
  LMS.forms.instalar = async function (f, d) {
    if (d.password !== d.confirmacion) throw new Error("Las contraseñas no coinciden.");
    var r = await api("api_instalar", d); saveSession(r.token, r.user); flash("Administrador general creado. Bienvenido a la plataforma."); go("/admin/cursos");
  };
  LMS.route("/cambiar-clave", function () {
    render(shell('<div class="card pad-lg" style="max-width:480px;margin:1rem auto"><h1>Cambiar contraseña</h1>' +
      (S.user.must_change ? '<p class="notice">Está usando una contraseña temporal. Cree una contraseña personal para continuar.</p>' : "") +
      '<form data-form="clave"><div class="field"><label for="c-a">Contraseña actual</label><input id="c-a" name="actual" type="password" autocomplete="current-password" required></div>' +
      '<div class="field"><label for="c-n">Nueva contraseña <span class="hint">· mínimo 8 caracteres, con letras y números</span></label><input id="c-n" name="nueva" type="password" autocomplete="new-password" required minlength="8"></div>' +
      '<div class="field"><label for="c-c">Confirmar nueva contraseña</label><input id="c-c" name="confirmacion" type="password" autocomplete="new-password" required minlength="8"></div>' +
      '<button class="btn" type="submit">Guardar contraseña</button></form></div>'));
  });
  LMS.forms.clave = async function (f, d) {
    if (d.nueva !== d.confirmacion) throw new Error("La nueva contraseña y su confirmación no coinciden.");
    var r = await api("api_cambiar_clave", { actual: d.actual, nueva: d.nueva }); saveSession(S.token, r.user); flash("Contraseña actualizada."); go("/");
  };

  // =====================================================================
  //  COLABORADOR
  // =====================================================================
  function courseCard(c) {
    var ls = c.ls, st = ls.st, pr = c.pr, when;
    if (st.code === "programado") when = "Se habilita el " + (st.apertura ? fecha(st.apertura, true) : "fecha por definir");
    else if (st.code === "cerrado") when = "Cerró el " + fecha(st.ampliado_hasta || st.cierre, true);
    else if (st.cierre) when = "Disponible hasta el " + fecha(st.ampliado_hasta && st.ampliado_hasta > st.cierre ? st.ampliado_hasta : st.cierre, true);
    else when = "Disponible";
    var cover = c.portada_url ? ' style="background-image:url(\'' + esc(safeUrl(c.portada_url)) + '\')"' : "";
    return '<a class="course-card" href="#/curso/' + c.id + '"><div class="cover ' + (c.portada_url ? "" : "ph") + '"' + cover + ">" + LMS.tag(ls.grupo, ls.label) +
      (c.portada_url ? "" : '<span class="cat">' + icon(c.categoria_icono) + "</span>") + '</div><div class="b"><h3>' + esc(c.titulo) + "</h3>" +
      '<div class="facts"><span>' + horas(c.horas) + "</span><span>Nota mínima " + c.nota_minima + "/100</span></div>" +
      (["en_desarrollo", "pendiente", "aprobado", "reprobado"].indexOf(ls.grupo) >= 0 ? '<div class="bar ' + (ls.grupo === "aprobado" ? "ok" : "") + '" role="progressbar" aria-valuenow="' + pr.pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Avance"><i style="width:' + pr.pct + '%"></i></div><div class="small muted">Avance ' + pr.pct + " %</div>" : "") +
      '<div class="when">' + esc(when) + "</div></div></a>";
  }
  LMS.courseCard = courseCard;

  LMS.route("/", async function () {
    var d = await api("api_inicio", {}); saveSession(S.token, d.user);
    var cs = d.cursos, ap = cs.filter(function (c) { return c.ls.grupo === "aprobado"; });
    var pend = cs.filter(function (c) { return c.ls.grupo === "pendiente" || c.ls.grupo === "en_desarrollo"; });
    var hrs = ap.reduce(function (a, c) { return a + (+c.horas); }, 0);
    var folders = d.categorias.map(function (cat, i) {
      var lst = cs.filter(function (c) { return c.category_id === cat.id; }), ab = lst.filter(function (c) { return c.ls.st.code === "abierto"; }).length;
      return '<a class="folder" href="#/carpeta/' + cat.slug + '"><span class="tab">CARPETA ' + (i + 1) + '</span><div class="body"><div class="ic">' + icon(cat.icono) + "</div><h2>" + esc(cat.nombre) + "</h2><p>" + esc(cat.descripcion) + '</p><div class="meta"><span>' +
        (lst.length ? "<b>" + ab + "</b> " + (ab === 1 ? "curso abierto" : "cursos abiertos") + " de " + lst.length : "Sin cursos asignados") + '</span><span class="go">Entrar</span></div></div></a>';
    }).join("");
    render(shell('<section class="hero"><div class="in"><div class="kicker">PLATAFORMA DE FORMACIÓN</div><h1>Grupo Carso – PROCISA Ecuador</h1><p>Aprende, desarrolla tus competencias y fortalece nuestra cultura organizacional.</p>' +
      '<div class="stats" aria-label="Mi resumen"><div><b>' + cs.length + "</b><span>Cursos asignados</span></div><div><b>" + pend.length + "</b><span>Por completar</span></div><div><b>" + ap.length + "</b><span>Aprobados</span></div><div><b>" + num(hrs) + "</b><span>Horas certificadas</span></div></div></div></section>" +
      '<main class="wrap">' + flashes() + '<div class="folders">' + folders + "</div>" +
      (pend.length ? '<div class="section-title"><h2>Continúe donde se quedó</h2><a href="#/perfil">Ver todas mis capacitaciones</a></div><div class="courses">' + pend.slice(0, 4).map(courseCard).join("") + "</div>"
        : (!cs.length ? '<div class="card" style="margin-top:2rem"><h3>Todavía no tiene cursos asignados</h3><p class="muted" style="margin:0">Cuando Talento Humano, Seguridad Industrial, Calidad o Legal le asignen una capacitación, aparecerá en la carpeta correspondiente.</p></div>' : "")) +
      '</main><footer class="foot"><img src="img/brand/logo_procisa.png" alt="Carso · PROCISA Ecuador S.A." style="height:34px;width:auto;display:block;margin:0 auto .6rem">Plataforma de Formación Grupo Carso</footer>', { full: true }));
  });

  LMS.route("/carpeta/:slug", async function (slug) {
    var d = await api("api_inicio", {}), cat = d.categorias.find(function (c) { return c.slug === slug; });
    if (!cat) throw new Error("La carpeta no existe.");
    var lst = d.cursos.filter(function (c) { return c.category_id === cat.id; });
    var grp = function (code, title, note) { var l = lst.filter(function (c) { return c.ls.st.code === code; });
      return l.length ? '<div class="section-title"><h2>' + title + "</h2>" + (note ? '<span class="muted small">' + note + "</span>" : "") + '</div><div class="courses">' + l.map(courseCard).join("") + "</div>" : ""; };
    render(shell('<div class="crumbs"><a href="#/">Inicio</a> / ' + esc(cat.nombre) + '</div><div class="page-head"><div class="row" style="gap:1rem;align-items:center"><span class="cat-ic">' + icon(cat.icono) + "</span><div><h1>" + esc(cat.nombre) + "</h1><p>" + esc(cat.descripcion) + "</p></div></div>" +
      (LMS.isStaff() ? '<a class="btn ghost" href="#/admin/cursos?carpeta=' + cat.id + '">Administrar cursos de esta carpeta</a>' : "") + "</div>" +
      (lst.length ? "" : '<div class="card empty">No tiene cursos asignados en esta carpeta.</div>') +
      grp("abierto", "Disponibles ahora") + grp("programado", "Programados", "Se habilitan automáticamente en su fecha de apertura") + grp("cerrado", "Finalizados")));
  });

  // ---------- Aula ----------
  function steps(c, currentId, quizCurrent) {
    var pr = c.pr, done = pr.done_ids || [], open = c.st.accessible || c.preview, approved = !!c.cert || c.ls.grupo === "aprobado";
    var canQuiz = open && (pr.all_done || !c.exigir_modulos);
    var li = c.modulos.map(function (m, i) {
      var d = done.indexOf(m.id) >= 0, inner = '<span class="n">' + (d ? icon("check") : i + 1) + '</span><span><span class="t">' + esc(m.titulo) + '</span><br><span class="s">' + (d ? "Completada" : m.obligatorio ? "Pendiente" : "Opcional") + "</span></span>";
      return "<li>" + (open ? '<a class="step ' + (d ? "done " : "") + (currentId === m.id ? "on" : "") + '" href="#/curso/' + c.id + "/etapa/" + m.id + '">' + inner + "</a>" : '<div class="step lock">' + inner + "</div>") + "</li>";
    }).join("");
    var q = '<span class="n">' + (approved ? icon("check") : canQuiz ? c.modulos.length + 1 : icon("lock")) + '</span><span><span class="t">Evaluación final</span><br><span class="s">' + c.eval_num_preguntas + " preguntas · mínimo " + c.nota_minima + "/100</span></span>";
    li += "<li>" + (canQuiz ? '<a class="step ' + (approved ? "done " : "") + (quizCurrent ? "on" : "") + '" href="#/curso/' + c.id + '/evaluacion">' + q + "</a>" : '<div class="step lock">' + q + "</div>") + "</li>";
    li += '<li><div class="step ' + (approved ? "done" : "lock") + '"><span class="n">' + icon(approved ? "check" : "lock") + '</span><span><span class="t">Certificación</span><br><span class="s">' + (approved ? "Certificado emitido" : "Se emite al aprobar") + "</span></span></div></li>";
    return '<nav class="steps" aria-label="Etapas del curso"><h3>ETAPAS DEL CURSO</h3><ol>' + li + "</ol></nav>";
  }
  function crumbsCourse(c, extra) { return '<div class="crumbs"><a href="#/">Inicio</a> / <a href="#/carpeta/' + c.categoria_slug + '">' + esc(c.categoria) + '</a> / <a href="#/curso/' + c.id + '">' + esc(c.titulo) + "</a>" + (extra ? " / " + esc(extra) : "") + "</div>"; }
  var previewNote = '<p class="notice" style="margin-bottom:1rem">Vista previa del personal administrativo: puede revisar los contenidos aunque el curso no esté abierto. El avance no se registra.</p>';

  LMS.route("/curso/:id", async function (id) {
    var c = await api("api_curso", { id: +id }), st = c.st, pr = c.pr, ls = c.ls, cert = c.cert;
    var facts = "<span>Duración <b>" + horas(c.horas) + "</b></span><span>Nota mínima <b>" + c.nota_minima + "/100</b></span>" +
      (c.instructor ? "<span>Responsable <b>" + esc(c.instructor) + "</b></span>" : "") + (st.apertura ? "<span>Apertura <b>" + fecha(st.apertura, true) + "</b></span>" : "") + (st.cierre ? "<span>Cierre <b>" + fecha(st.cierre, true) + "</b></span>" : "");
    var info = "";
    if (st.code === "programado" && !c.preview) info += '<h2>Curso programado</h2><p>Este curso se habilitará automáticamente el <b>' + (st.apertura ? fecha(st.apertura, true) : "día que indique el administrador") + "</b>. Hasta entonces puede revisar su descripción, pero no acceder al contenido.</p>";
    else if (st.code === "cerrado" && !c.preview && !cert) info += "<h2>El plazo de este curso terminó</h2><p>El curso cerró el " + fecha(st.ampliado_hasta || st.cierre, true) + " y ya no admite nuevas participaciones. Si necesita completarlo, solicite una ampliación de plazo al área responsable.</p>";
    if (cert) info += '<div class="cert-row ok-row"><span class="seal">' + icon("sello") + '</span><div><h3>Aprobó este curso</h3><span class="small muted">Certificado ' + esc(cert.numero) + " · emitido el " + fecha(cert.emitido_at) + '</span></div><button class="btn gold" data-act="cert-pdf" data-id="' + cert.id + '">' + icon("descargar") + " Descargar certificado</button></div>";
    info += '<div class="content">' + (c.descripcion ? "<h3>Descripción</h3>" + formato(c.descripcion) : "") + (c.objetivo ? "<h3>Objetivo de aprendizaje</h3>" + formato(c.objetivo) : "") +
      (c.temario ? "<h3>Temario</h3><ol>" + lineas(c.temario).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>" : "") + "</div>";
    if ((st.accessible || c.preview) && c.modulos.length) {
      var next = c.modulos.find(function (m) { return (pr.done_ids || []).indexOf(m.id) < 0; });
      info += '<div class="lesson-nav"><span class="muted small">' + pr.required_done + " de " + pr.required + " etapas obligatorias completadas</span>" +
        (cert ? '<a class="btn ghost" href="#/curso/' + c.id + "/etapa/" + c.modulos[0].id + '">Repasar contenidos</a>' :
         next ? '<a class="btn lg" href="#/curso/' + c.id + "/etapa/" + next.id + '">' + ((pr.done_ids || []).length ? "Continuar" : "Comenzar el curso") + " " + icon("der") + "</a>" :
         '<a class="btn lg gold" href="#/curso/' + c.id + '/evaluacion">Ir a la evaluación final ' + icon("der") + "</a>") + "</div>";
    }
    var tries = c.intentos.length ? '<div class="card"><h3>Mis intentos de evaluación</h3><div class="table-wrap" style="border:0"><table><thead><tr><th>Intento</th><th>Fecha</th><th class="num">Nota</th><th>Resultado</th><th></th></tr></thead><tbody>' +
      c.intentos.map(function (a) { return "<tr><td>" + a.numero + "</td><td>" + fcorta(a.enviado_at) + '</td><td class="num">' + a.nota + "/100</td><td>" + LMS.tag(a.aprobado ? "aprobado" : "reprobado", a.aprobado ? "Aprobado" : a.estado === "expirado" ? "Tiempo agotado" : "Reprobado") + '</td><td class="right"><a href="#/intento/' + a.id + '">Ver detalle</a></td></tr>'; }).join("") +
      "</tbody></table></div>" + (cert ? "" : '<p class="small muted" style="margin:.6rem 0 0">' + (c.intentos_restantes == null ? "Intentos ilimitados." : "Le quedan " + c.intentos_restantes + (c.intentos_restantes === 1 ? " intento." : " intentos.")) + "</p>") + "</div>" : "";
    render(shell(crumbsCourse(c).replace(/ \/ <a href="#\/curso\/\d+">.*<\/a>/, " / " + esc(c.titulo)) + (c.preview ? previewNote : "") +
      '<section class="course-banner"><div><div class="k">' + esc(c.categoria.toUpperCase()) + "</div><h1>" + esc(c.titulo) + '</h1><div class="facts">' + facts + '</div><div style="margin-top:.9rem">' + LMS.tag(ls.grupo, ls.label) +
      (st.ampliado_hasta ? " " + LMS.tag("programado", "Plazo ampliado hasta " + fecha(st.ampliado_hasta, true)) : "") + '</div></div><div class="ring" style="--p:' + pr.pct + '" role="img" aria-label="Avance ' + pr.pct + ' por ciento"><span>' + pr.pct + "%</span></div></section>" +
      '<div class="classroom">' + steps(c) + '<div class="stack"><div class="lesson">' + info + "</div>" + tries + "</div></div>"));
  });

  function youtubeEmbed(u) {
    var m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/); if (m) return "https://www.youtube-nocookie.com/embed/" + m[1];
    m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/); if (m) return "https://player.vimeo.com/video/" + m[1];
    return null;
  }
  function downloadUrl(ma) { var u = safeUrl(ma.url); return /\/storage\/v1\/object\/public\//.test(u) ? u + "?download=" + encodeURIComponent(ma.nombre_original || "archivo") : assetUrl(u); }
  function materialHtml(ma) {
    var u = safeUrl(ma.url), a = assetUrl(u), body;
    if (ma.tipo === "video") body = '<div class="player"><video controls preload="metadata" controlslist="nodownload" playsinline src="' + esc(a) + '" data-log="' + ma.id + '">Su navegador no puede reproducir este video.</video></div>';
    else if (ma.tipo === "pdf") body = '<iframe class="doc-frame" title="' + esc(ma.titulo) + '" src="' + esc(a) + '#view=FitH" loading="lazy"></iframe>';
    else if (ma.tipo === "word" || ma.tipo === "ppt") body = /^https?:/.test(absUrl(u)) && !/^https?:\/\/(localhost|127\.)/.test(absUrl(u)) ?
      '<iframe class="doc-frame" title="' + esc(ma.titulo) + '" src="https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(absUrl(u)) + '" loading="lazy"></iframe>' :
      '<p class="muted" style="margin:0">La vista en línea de Word y PowerPoint se activa cuando la plataforma está publicada. ' + (ma.descargable ? "Use el botón Descargar." : "") + "</p>";
    else if (ma.tipo === "imagen") body = '<img class="infographic" src="' + esc(a) + '" alt="' + esc(ma.titulo) + '" loading="lazy">';
    else if (ma.tipo === "enlace") { var emb = youtubeEmbed(u); body = emb ? '<div class="player"><iframe src="' + esc(emb) + '" title="' + esc(ma.titulo) + '" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>' : '<a class="btn ghost" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" data-log-open="' + ma.id + '">' + icon("enlace") + " Abrir enlace</a>"; }
    else body = '<p class="muted" style="margin:0">Este material no se puede mostrar en pantalla.' + (ma.descargable ? " Use el botón Descargar." : " Consulte con el instructor.") + "</p>";
    return '<section class="mat" id="material-' + ma.id + '"><header><span class="row" style="gap:.5rem"><span class="mat-ic">' + icon(ma.tipo) + "</span><b>" + esc(ma.titulo) + '</b> <span class="muted small">' + LMS.KIND[ma.tipo] + (ma.tamano ? " · " + tam(ma.tamano) : "") + '</span></span><span class="row" style="gap:.4rem">' +
      (["pdf", "word", "ppt"].indexOf(ma.tipo) >= 0 ? '<a class="btn sm ghost" href="' + esc(ma.tipo === "pdf" ? a : (/^https?:/.test(absUrl(u)) ? "https://view.officeapps.live.com/op/view.aspx?src=" + encodeURIComponent(absUrl(u)) : a)) + '" target="_blank" rel="noopener" data-log-open="' + ma.id + '">' + icon("ojo") + " Pantalla completa</a>" : "") +
      (ma.descargable && ma.tipo !== "enlace" ? '<a class="btn sm ghost" href="' + esc(downloadUrl(ma)) + '" download="' + esc(ma.nombre_original || "") + '" data-log-dl="' + ma.id + '">' + icon("descargar") + " Descargar</a>" : "") +
      '</span></header><div class="in">' + body + "</div></section>";
  }

  LMS.route("/curso/:id/etapa/:mid", async function (id, mid) {
    mid = +mid;
    try { await api("api_abrir_etapa", { modulo: mid }); } catch (e) { flash(e.message, "info"); return go("/curso/" + id); }
    var c = await api("api_curso", { id: +id }), idx = c.modulos.findIndex(function (m) { return m.id === mid; }), m = c.modulos[idx];
    if (!m) throw new Error("La etapa no existe.");
    var prev = c.modulos[idx - 1], next = c.modulos[idx + 1], done = (c.pr.done_ids || []).indexOf(mid) >= 0, refl = lineas(m.preguntas_reflexion);
    var navR = c.preview ? (next ? '<a class="btn" href="#/curso/' + c.id + "/etapa/" + next.id + '">Siguiente etapa ' + icon("der") + "</a>" : "") :
      done ? (next ? '<a class="btn" href="#/curso/' + c.id + "/etapa/" + next.id + '">Siguiente etapa ' + icon("der") + "</a>" : '<a class="btn gold" href="#/curso/' + c.id + '/evaluacion">Ir a la evaluación final ' + icon("der") + "</a>") :
      '<button class="btn ' + (next ? "" : "gold") + '" data-act="completar" data-curso="' + c.id + '" data-modulo="' + mid + '" data-next="' + (next ? next.id : "") + '">' + icon("check") + " Marcar como completada" + (next ? " y continuar" : "") + "</button>";
    render(shell(crumbsCourse(c, m.titulo) + (c.preview ? previewNote : "") + '<div class="classroom">' + steps(c, mid) +
      '<article class="lesson"><p class="muted small" style="margin:0">Etapa ' + (idx + 1) + " de " + c.modulos.length + (m.obligatorio ? "" : " · opcional") + '</p><h1 style="margin-top:.2rem">' + esc(m.titulo) + '</h1><div class="content">' + formato(m.contenido) + "</div>" +
      m.materiales.map(materialHtml).join("") +
      (refl.length ? '<div class="reflect"><b>Preguntas de reflexión</b><ul>' + refl.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul></div>" : "") +
      '<div class="lesson-nav">' + (prev ? '<a class="btn ghost" href="#/curso/' + c.id + "/etapa/" + prev.id + '">' + icon("izq") + " Etapa anterior</a>" : '<a class="btn ghost" href="#/curso/' + c.id + '">' + icon("izq") + " Presentación del curso</a>") + navR + "</div></article></div>"));
    // Registro de consultas de materiales y tiempo de permanencia
    m.materiales.filter(function (x) { return ["pdf", "word", "ppt", "imagen"].indexOf(x.tipo) >= 0; }).forEach(function (x) { api("api_registrar_material", { material: x.id, accion: "ver" }).catch(function () {}); });
    $$("video[data-log]").forEach(function (v) { v.addEventListener("play", function once() { v.removeEventListener("play", once); api("api_registrar_material", { material: +v.dataset.log, accion: "ver" }).catch(function () {}); }); });
    $$("[data-log-dl]").forEach(function (a) { a.addEventListener("click", function () { api("api_registrar_material", { material: +a.dataset.logDl, accion: "descargar" }).catch(function () {}); }); });
    $$("[data-log-open]").forEach(function (a) { a.addEventListener("click", function () { api("api_registrar_material", { material: +a.dataset.logOpen, accion: "ver" }).catch(function () {}); }); });
    if (!c.preview) {
      var acc = 0, last = Date.now();
      var send = function () { var s = Math.min(acc, 60); acc = 0; if (s) api("api_tiempo", { modulo: mid, segundos: s }).catch(function () {}); };
      LMS.every(5000, function () { var t = Date.now(); if (document.visibilityState === "visible") acc += Math.min(30, Math.round((t - last) / 1000)); last = t; if (acc >= 30) send(); });
    }
  });
  LMS.actions.completar = async function (el) {
    var pr = await api("api_completar_etapa", { modulo: +el.dataset.modulo });
    if (el.dataset.next) go("/curso/" + el.dataset.curso + "/etapa/" + el.dataset.next);
    else { flash(pr.all_done ? "Completó todas las etapas de contenido. Ya puede presentar la evaluación final." : "Etapa completada."); go("/curso/" + el.dataset.curso + "/evaluacion"); }
  };

  // ---------- Evaluación ----------
  LMS.route("/curso/:id/evaluacion", async function (id) {
    var c = await api("api_curso", { id: +id }), pr = c.pr, blocked = null, left = c.intentos_restantes;
    if (c.preview) blocked = "Vista previa: el personal administrativo no presenta evaluaciones. Use una cuenta de colaborador.";
    else if (!c.st.accessible) blocked = "Este curso no está habilitado en este momento.";
    else if (c.cert) blocked = "Usted ya aprobó este curso. Su certificado está disponible.";
    else if (c.exigir_modulos && !pr.all_done) blocked = "Debe completar todas las etapas obligatorias antes de presentar la evaluación.";
    else if (left === 0) blocked = "Ya utilizó todos los intentos permitidos para esta evaluación.";
    else if (!c.eval_lista) blocked = "La evaluación de este curso todavía no está disponible.";
    var need = Math.ceil(c.nota_minima * c.eval_num_preguntas / 100);
    render(shell(crumbsCourse(c, "Evaluación final") + '<div class="classroom">' + steps(c, null, true) + '<div class="lesson"><h1>Evaluación final</h1><p>Responda las preguntas sobre el contenido del curso. La calificación es automática.</p>' +
      '<div class="kpis" style="margin:1.25rem 0"><div class="kpi"><b>' + c.eval_num_preguntas + '</b><span>Preguntas de selección</span></div><div class="kpi"><b>' + num(100 / c.eval_num_preguntas) + '</b><span>Puntos por pregunta</span></div><div class="kpi accent"><b>' + c.nota_minima + '</b><span>Nota mínima para aprobar (de 100)</span></div><div class="kpi"><b>' + (c.eval_tiempo_min ? c.eval_tiempo_min + " min" : "Libre") + "</b><span>Tiempo disponible</span></div></div>" +
      "<ul><li>Para aprobar necesita al menos <b>" + need + " respuestas correctas</b> de " + c.eval_num_preguntas + ".</li><li>" + (left == null ? "Puede repetir la evaluación las veces que necesite." : "Intentos utilizados: " + c.intentos.length + " de " + c.eval_max_intentos + ".") + "</li>" +
      (c.eval_tiempo_min ? "<li>Al terminar el tiempo, sus respuestas se envían automáticamente.</li>" : "") + "<li>Si aprueba, su certificado se genera de inmediato y queda disponible en su perfil.</li></ul>" +
      (blocked ? '<p class="notice">' + esc(blocked) + "</p>" + (/etapas/.test(blocked) ? '<a class="btn" href="#/curso/' + c.id + '">Volver a las etapas</a>' : "")
        : '<button class="btn lg gold" style="margin-top:1.4rem" data-act="iniciar-eval" data-curso="' + c.id + '">' + (c.intento_abierto ? "Continuar la evaluación en curso" : "Comenzar la evaluación") + " " + icon("der") + "</button>") + "</div></div>"));
  });
  LMS.actions["iniciar-eval"] = async function (el) { var r = await api("api_iniciar_evaluacion", { curso: +el.dataset.curso }); go("/intento/" + r.intento); };

  LMS.route("/intento/:id", async function (id) {
    var d = await api("api_intento", { id: +id }), a = d.intento;
    if (a.estado !== "en_curso") return resultView(d);
    var items = d.preguntas, total = items.length;
    render(shell('<div class="crumbs"><a href="#/curso/' + d.curso.id + '">' + esc(d.curso.titulo) + "</a> / Evaluación final · intento " + a.numero + "</div>" +
      '<form data-form="enviar-eval" id="quiz-form" data-id="' + a.id + '"><div class="quiz-bar"><span><b id="answered">0</b> de ' + total + " respondidas</span>" + (a.limite_at ? '<span>Tiempo restante <span class="timer" id="timer">--:--</span></span>' : "") + "</div>" +
      items.map(function (q, i) {
        return '<fieldset class="q"><legend class="sr-only">Pregunta ' + (i + 1) + '</legend><div class="qn">PREGUNTA ' + (i + 1) + " DE " + total + (q.tipo === "multiple" ? " · SELECCIONE TODAS LAS CORRECTAS" : "") + '</div><div class="qt">' + esc(q.texto) + "</div>" +
          q.opciones.map(function (o, k) { return '<label class="opt"><input type="' + (q.tipo === "multiple" ? "checkbox" : "radio") + '" name="q' + q.id + '" value="' + o.id + '"' + (q.tipo === "multiple" ? " data-multi" : "") + '><span class="letter">' + "ABCDEF"[k] + "</span><span>" + esc(o.texto) + "</span></label>"; }).join("") + "</fieldset>";
      }).join("") + '<div class="card row between"><span class="muted small">Revise sus respuestas antes de enviar. Una vez enviada, la evaluación no se puede modificar.</span><button class="btn lg gold" type="submit" id="send" data-busy="Enviando…">Enviar evaluación</button></div></form>', { narrow: true }));
    var form = $("#quiz-form"), counter = function () { var s = {}; $$("input:checked", form).forEach(function (i) { s[i.name] = 1; }); $("#answered").textContent = Object.keys(s).length; return Object.keys(s).length; };
    form.addEventListener("change", counter);
    window.onbeforeunload = function () { return "Su evaluación aún no se ha enviado."; };
    if (a.limite_at) {
      var offset = toDate(d.ahora).getTime() - Date.now(), end = toDate(a.limite_at).getTime(), t = $("#timer");
      var tick = function () { var left = Math.max(0, Math.round((end - (Date.now() + offset)) / 1000));
        t.textContent = ("0" + Math.floor(left / 60)).slice(-2) + ":" + ("0" + left % 60).slice(-2); t.classList.toggle("low", left <= 60);
        if (left <= 0 && !form.dataset.auto) { form.dataset.auto = "1"; form.requestSubmit(); } };
      tick(); LMS.every(1000, tick);
    }
    form.dataset.total = total;
  });
  LMS.forms["enviar-eval"] = async function (f, d) {
    var resp = {}, answered = 0;
    Object.keys(d).forEach(function (k) { if (k[0] === "q") { var v = Array.isArray(d[k]) ? d[k] : [d[k]]; resp[k.slice(1)] = v.map(Number); if (v.length) answered++; } });
    var total = +f.dataset.total;
    if (answered < total && !f.dataset.auto && !window.confirm("Tiene " + (total - answered) + " pregunta(s) sin responder, que se calificarán como incorrectas. ¿Desea enviar de todos modos?")) return;
    var r = await api("api_enviar_evaluacion", { id: +f.dataset.id, respuestas: resp });
    window.onbeforeunload = null; LMS.stopTimers();
    if (r.certificado) LMS.toast("¡Aprobó! Su certificado está listo.");
    go("/intento/" + f.dataset.id + "?r=" + Date.now());
  };
  function resultView(d) {
    var a = d.intento, c = d.curso, cert = d.cert, left = d.restantes, show = c.eval_mostrar;
    var head = '<div class="card pad-lg result-head ' + (a.aprobado ? "" : "fail") + '"><div class="score"><div class="big">' + a.nota + "<small>/100</small></div><div>" + LMS.tag(a.aprobado ? "aprobado" : "reprobado", a.aprobado ? "Aprobado" : "Reprobado") +
      '<p style="margin:.5rem 0 0">' + a.correctas + " de " + a.total + " respuestas correctas · nota mínima " + a.nota_minima + '/100</p><p class="small muted" style="margin:.2rem 0 0">Intento ' + a.numero + " · " + fecha(a.enviado_at, true) + (a.estado === "expirado" ? " · enviado fuera del tiempo permitido" : "") + "</p></div></div>";
    if (a.aprobado && cert) head += '<div class="cert-row ok-row" style="margin-top:1.5rem"><span class="seal">' + icon("sello") + '</span><div><h3>Su certificado está listo</h3><span class="small muted">N.º ' + esc(cert.numero) + " · " + horas(c.horas) + '</span></div><span class="row"><button class="btn ghost" data-act="cert-ver" data-id="' + cert.id + '">' + icon("ojo") + ' Ver</button><button class="btn gold" data-act="cert-pdf" data-id="' + cert.id + '">' + icon("descargar") + " Descargar PDF</button></span></div>";
    else if (!a.aprobado) head += '<p style="margin-top:1.2rem">' + (cert ? "Ya cuenta con un certificado vigente para este curso." : left === 0 ? "Utilizó todos los intentos disponibles. Comuníquese con el área responsable si necesita una nueva oportunidad." :
      "Repase las etapas del curso y vuelva a intentarlo" + (left != null ? " (le " + (left === 1 ? "queda 1 intento" : "quedan " + left + " intentos") + ")" : "") + ".") + '</p><div class="row"><a class="btn ghost" href="#/curso/' + c.id + '">Repasar el curso</a>' + (left !== 0 && !cert ? '<a class="btn" href="#/curso/' + c.id + '/evaluacion">Intentar de nuevo</a>' : "") + "</div>";
    head += "</div>";
    var rev = show === "ninguna" ? "" : '<div class="section-title"><h2>Retroalimentación</h2><span class="muted small">' + (show === "todas" ? "Se muestran las respuestas correctas" : "Se marcan las preguntas incorrectas") + "</span></div>" +
      d.preguntas.map(function (q, i) {
        var sel = q.seleccion || [];
        return '<div class="q"><div class="qn row" style="gap:.5rem">PREGUNTA ' + (i + 1) + " " + LMS.tag(q.correcta ? "aprobado" : "reprobado", q.correcta ? "Correcta" : "Incorrecta") + '</div><div class="qt">' + esc(q.texto) + "</div>" +
          q.opciones.map(function (o, k) { var s = sel.indexOf(o.id) >= 0; return '<div class="opt ' + ((o.correcta === true && (show === "todas" || s)) ? "right " : "") + (s && o.correcta === false ? "wrong" : "") + '" style="cursor:default"><span class="letter">' + "ABCDEF"[k] + "</span><span>" + esc(o.texto) + (s ? ' <b class="small">· su respuesta</b>' : "") + "</span></div>"; }).join("") +
          (q.retroalimentacion && (!q.correcta || show === "todas") ? '<p class="small" style="margin:.6rem 0 0"><b>Retroalimentación:</b> ' + esc(q.retroalimentacion) + "</p>" : "") + "</div>";
      }).join("");
    render(shell('<div class="crumbs"><a href="#/curso/' + c.id + '">' + esc(c.titulo) + "</a> / Resultado del intento " + a.numero + "</div>" + head + rev, { narrow: true }));
  }

  // ---------- Certificado PDF ----------
  async function certData(id) {
    var x = await api("api_certificado", { id: +id });
    return { base: "", nombres: x.snap_nombres, apellidos: x.snap_apellidos, cedula: x.snap_cedula, curso: x.snap_curso, temario: x.snap_temario, horas: x.snap_horas,
      emitido_at: x.emitido_at, numero: x.numero, codigo: x.codigo, ciudad: x.snap_ciudad, firmantes: x.snap_firmantes || [], estado: x.estado, opacidad: x.opacidad,
      url_verificacion: (CFG.publicUrl || (location.origin + location.pathname)).replace(/#.*$/, "").replace(/\/?$/, "/") + "#/verificar/" + x.codigo };
  }
  LMS.certData = certData;
  LMS.actions["cert-pdf"] = async function (el) {
    var old = el.innerHTML; el.innerHTML = "Generando PDF…";
    try { var d = await certData(el.dataset.id), blob = await CERT.pdf(d); XLSX.download(blob, d.numero + ".pdf"); }
    finally { el.innerHTML = old; }
  };
  LMS.actions["cert-ver"] = function (el) { go("/certificado/" + el.dataset.id); };
  LMS.route("/certificado/:id", async function (id) {
    render(shell('<p class="muted">Preparando el certificado…</p>'));
    var d = await certData(id), cv = await CERT.draw(d);
    render(shell('<div class="page-head"><div><h1>Certificado ' + esc(d.numero) + "</h1><p>" + esc(d.curso) + '</p></div><div class="toolbar"><button class="btn gold" data-act="cert-pdf" data-id="' + id + '">' + icon("descargar") + ' Descargar PDF</button><a class="btn ghost" href="#/verificar/' + esc(d.codigo) + '" target="_blank">' + icon("escudo") + " Verificación pública</a></div></div>" +
      '<div class="cert-preview"><img alt="Certificado ' + esc(d.numero) + '" src="' + cv.toDataURL("image/jpeg", 0.85) + '"></div>'));
  });

  // ---------- Perfil ----------
  LMS.route("/perfil", async function (q) {
    var tab = q.get("tab") || "capacitaciones";
    var both = await Promise.all([api("api_inicio", {}), api("api_perfil", {})]), h = both[0], p = both[1], u = p.user, mine = h.cursos;
    var vig = p.certificados.filter(function (c) { return c.estado === "vigente"; });
    var hrs = vig.reduce(function (a, c) { return a + (+c.snap_horas); }, 0), avg = mine.length ? Math.round(mine.reduce(function (a, c) { return a + c.pr.pct; }, 0) / mine.length) : 0;
    var body = "";
    if (tab === "capacitaciones") {
      var f = q.get("estado") || "asignados", by = function (g) { return mine.filter(function (c) { return c.ls.grupo === g; }); };
      var F = [["asignados", "Asignados", mine], ["disponibles", "Disponibles", mine.filter(function (c) { return c.ls.st.code === "abierto" && c.ls.grupo !== "aprobado"; })],
        ["programado", "Programados", by("programado")], ["en_desarrollo", "En desarrollo", by("en_desarrollo")], ["pendiente", "Pendientes", by("pendiente")],
        ["aprobado", "Aprobados", by("aprobado")], ["reprobado", "Reprobados", by("reprobado")], ["vencido", "Vencidos", by("vencido")]];
      var sel = F.find(function (x) { return x[0] === f; }) || F[0];
      body = '<div class="row" style="margin-bottom:1rem;gap:.4rem">' + F.map(function (x) { return '<a class="btn sm ' + (x[0] === sel[0] ? "" : "ghost") + '" href="#/perfil?estado=' + x[0] + '">' + x[1] + " · " + x[2].length + "</a>"; }).join("") + "</div>" +
        (sel[2].length ? '<div class="courses">' + sel[2].map(courseCard).join("") + "</div>" : '<div class="card empty">No hay cursos en esta categoría.</div>');
    } else if (tab === "progreso") {
      body = '<div class="table-wrap"><table><thead><tr><th>Curso</th><th>Estado</th><th>Avance</th><th class="num">Módulos</th><th class="num">Intentos</th><th class="num">Mejor nota</th><th class="num">Horas</th></tr></thead><tbody>' +
        (mine.map(function (c) { var e = c.pr.enrollment; return '<tr><td><a href="#/curso/' + c.id + '">' + esc(c.titulo) + '</a><div class="small muted">' + esc(c.categoria) + "</div></td><td>" + LMS.tag(c.ls.grupo, c.ls.label) +
          '</td><td style="min-width:120px"><div class="bar ' + (c.ls.grupo === "aprobado" ? "ok" : "") + '"><i style="width:' + c.pr.pct + '%"></i></div><span class="small muted">' + c.pr.pct + ' %</span></td><td class="num">' + c.pr.required_done + "/" + c.pr.required +
          '</td><td class="num">' + p.intentos.filter(function (a) { return a.curso_id === c.id; }).length + '</td><td class="num">' + (e && e.mejor_nota != null ? e.mejor_nota : "—") + '</td><td class="num">' + (c.ls.grupo === "aprobado" ? num(c.horas) : "—") + "</td></tr>"; }).join("") || '<tr><td colspan="7" class="empty">Sin cursos asignados.</td></tr>') + "</tbody></table></div>" +
        (p.intentos.length ? '<div class="section-title"><h2>Evaluaciones realizadas</h2></div><div class="table-wrap"><table><thead><tr><th>Curso</th><th>Intento</th><th>Fecha</th><th class="num">Nota</th><th>Resultado</th></tr></thead><tbody>' +
          p.intentos.map(function (a) { return "<tr><td>" + esc(a.titulo) + "</td><td>" + a.numero + "</td><td>" + fcorta(a.enviado_at) + '</td><td class="num">' + a.nota + '/100</td><td><a href="#/intento/' + a.id + '">' + LMS.tag(a.aprobado ? "aprobado" : "reprobado", a.aprobado ? "Aprobado" : "Reprobado") + "</a></td></tr>"; }).join("") + "</tbody></table></div>" : "");
    } else {
      body = '<div class="stack">' + (p.certificados.map(function (c) {
        return '<div class="cert-row"><span class="seal">' + icon("sello") + "</span><div><h3>" + esc(c.snap_curso) + '</h3><div class="small muted">N.º ' + esc(c.numero) + " · emitido el " + fecha(c.emitido_at) + " · " + horas(c.snap_horas) + " certificadas" + (c.estado === "anulado" ? " · " + LMS.tag("anulado", "Anulado") : "") +
          '</div></div><span class="row"><button class="btn ghost sm" data-act="cert-ver" data-id="' + c.id + '">' + icon("ojo") + ' Ver</button><button class="btn gold sm" data-act="cert-pdf" data-id="' + c.id + '">' + icon("descargar") + " Descargar PDF</button></span></div>";
      }).join("") || '<div class="card empty">Aún no tiene certificados. Se emiten automáticamente al aprobar la evaluación final de cada curso.</div>') + "</div>";
    }
    render(shell('<div class="page-head"><div><h1>' + esc(u.nombres + " " + u.apellidos) + '</h1><p>Mi perfil de formación</p></div></div><div class="profile-grid"><aside class="card"><h3>Datos personales</h3><dl class="dl">' +
      [["Nombres", u.nombres], ["Apellidos", u.apellidos], ["Cédula", u.cedula], ["Cargo", u.cargo], ["Área", u.area], ["Línea de negocio", u.linea], ["Ciudad", u.ciudad]].map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + esc(x[1] || "—") + "</dd>"; }).join("") +
      '</dl><p class="small muted" style="margin:1rem 0 .6rem">Para corregir sus datos, comuníquese con Talento Humano.</p><a class="btn ghost sm" href="#/cambiar-clave">' + icon("lock") + " Cambiar contraseña</a></aside><div>" +
      '<div class="kpis" aria-label="Mi progreso"><div class="kpi accent"><b>' + avg + '%</b><span>Avance promedio</span></div><div class="kpi"><b>' + p.modulos_completados + '</b><span>Módulos completados</span></div><div class="kpi"><b>' + p.intentos.length + '</b><span>Evaluaciones realizadas</span></div><div class="kpi"><b>' + num(hrs) + "</b><span>Horas de capacitación aprobadas</span></div></div>" +
      '<nav class="tabs" style="margin-top:1.5rem"><a href="#/perfil" class="' + (tab === "capacitaciones" ? "on" : "") + '">Mis capacitaciones</a><a href="#/perfil?tab=progreso" class="' + (tab === "progreso" ? "on" : "") + '">Mi progreso</a><a href="#/perfil?tab=certificados" class="' + (tab === "certificados" ? "on" : "") + '">Mis certificados (' + vig.length + ")</a></nav>" + body + "</div></div>"));
  });

  // ---------- Verificación pública ----------
  LMS.route("/verificar", function () {
    render(shell('<div class="verify-card"><div class="vb"><img class="verify-logo" src="img/brand/logo_procisa.png" alt="Carso · PROCISA Ecuador S.A."><h1>Verificar un certificado</h1><p class="muted">Ingrese el código de verificación o el número impreso en el certificado, o escanee su código QR.</p>' +
      '<form data-form="verificar" class="row"><input name="codigo" required placeholder="Ej. 7KQ2-M9XD-4TPA" style="flex:1;min-width:220px" aria-label="Código de verificación"><button class="btn" type="submit">Verificar</button></form></div></div>', { bare: !S.token }));
  }, { public: true });
  LMS.forms.verificar = function (f, d) { go("/verificar/" + encodeURIComponent(d.codigo.trim().toUpperCase())); };
  LMS.route("/verificar/:code", async function (code) {
    var v = await api("api_verificar", { codigo: code }), body;
    if (!v.encontrado) body = '<div class="vh unk">' + icon("alerta") + '<h1>Certificado no encontrado</h1></div><div class="vb"><p>No existe ningún certificado con el código <span class="code">' + esc(code) + '</span>. Revise que lo haya escrito exactamente como aparece en el documento.</p><a class="btn ghost" href="#/verificar">Verificar otro código</a></div>';
    else body = (v.estado === "vigente" ? '<div class="vh">' + icon("escudo") + "<h1>Certificado auténtico y vigente</h1></div>" : '<div class="vh bad">' + icon("x") + "<h1>Certificado anulado</h1></div>") +
      '<div class="vb"><dl class="dl">' + [["Participante", v.nombres + " " + v.apellidos], ["Cédula", v.cedula], ["Capacitación", v.curso], ["Carpeta", v.categoria], ["Horas", horas(v.horas)], ["Fecha de emisión", fecha(v.emitido_at)], ["Número", v.numero], ["Código", v.codigo]]
        .concat(v.estado === "anulado" ? [["Anulado el", fecha(v.anulado_at)]] : []).map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd>"; }).join("") +
      '</dl><p class="small muted" style="margin:1.2rem 0 0">Emitido por la Plataforma de Formación Grupo Carso – PROCISA Ecuador. Por protección de datos personales, la cédula se muestra parcialmente.</p></div>';
    render(shell('<img class="verify-logo" src="img/brand/logo_procisa.png" alt="Carso · PROCISA Ecuador S.A." style="margin-top:1.5rem"><div class="verify-card">' + body + "</div>", { bare: !S.token }));
  }, { public: true });

  document.addEventListener("DOMContentLoaded", function () { route(); });
})();
