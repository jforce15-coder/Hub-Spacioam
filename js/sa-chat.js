/* Spacio AM — piezas del chat estilo A (issue #317).
   Funciones puras (sin DOM) que leen un mensaje de Alma y dicen qué pintar debajo:
   · SAChat.opciones(texto): una pregunta seguida de 2 a 5 opciones → tarjeta de acción.
   · SAChat.enlaces(texto): códigos de reserva y enlaces https → filas con «›».
   · SAChat.pintor(contenedor, o): pinta el hilo con esas piezas (chat de la roca y «Alma aquí»).
   Se usan en el Hub (index.html), en el chat de la roca (js/sa-nav.js) y en «Alma aquí» (alma/index.html). */
(function (raiz) {
  "use strict";

  /* Una línea de lista: «• x», «- x», «* x», «1. x» o «1) x». */
  var VINETA = /^\s*(?:[•\-*–]|\d{1,2}[.)])\s+(.+?)\s*$/;
  var MIN = 2, MAX = 5, LARGO_MAX = 90;

  /* «Título — detalle» (raya, semirraya o guion con espacios) separa el subtítulo de la opción. */
  var opcion = function (t) {
    t = String(t || "").replace(/\*\*|__/g, "").replace(/\s+/g, " ").trim();
    if (!t) return null;
    var m = t.match(/^(.+?)\s+[—–-]\s+(.+)$/);
    var o = { titulo: (m ? m[1] : t).replace(/[.;,]$/, "").trim() };
    if (m) o.detalle = m[2].trim();
    return o.titulo ? o : null;
  };

  var limpiar = function (lineas) { return lineas.join("\n").replace(/\n{3,}/g, "\n\n").trim(); };

  /* Bloque explícito: [[opciones]] a | b | c [[/opciones]] (Alma lo puede mandar así cuando quiere botones). */
  var deBloque = function (texto) {
    var m = texto.match(/\[\[opciones\]\]([\s\S]*?)\[\[\/opciones\]\]/i);
    if (!m) return null;
    var ops = m[1].split(/\||\n/).map(opcion).filter(Boolean);
    if (ops.length < MIN || ops.length > MAX) return null;
    var resto = (texto.slice(0, m.index) + "\n" + texto.slice(m.index + m[0].length)).split("\n");
    return { texto: limpiar(resto), opciones: ops };
  };

  /* Pregunta + lista: la línea con «?» justo antes (se permiten líneas en blanco) de 2 a 5 viñetas cortas. */
  var deLista = function (texto) {
    var L = texto.split("\n");
    for (var i = 0; i < L.length; i++) {
      if (!/\?\s*:?\s*$/.test(L[i])) continue;
      var j = i + 1; while (j < L.length && !L[j].trim()) j++;
      var ops = [], k = j;
      for (; k < L.length; k++) {
        var mv = L[k].match(VINETA);
        if (!mv) break;
        ops.push(mv[1]);
      }
      if (ops.length < MIN || ops.length > MAX) continue;
      if (ops.some(function (x) { return x.length > LARGO_MAX; })) continue;
      /* Si la lista sigue (más viñetas tras una línea en blanco), no son opciones: es una lista larga. */
      var k2 = k; while (k2 < L.length && !L[k2].trim()) k2++;
      if (k2 < L.length && VINETA.test(L[k2])) continue;
      var lista = ops.map(opcion).filter(Boolean);
      if (lista.length < MIN) continue;
      return { texto: limpiar(L.slice(0, i + 1).concat(L.slice(k))), opciones: lista };
    }
    return null;
  };

  var opciones = function (texto) {
    texto = String(texto == null ? "" : texto).replace(/\r\n?/g, "\n");
    if (!texto.trim()) return null;
    return deBloque(texto) || deLista(texto);
  };

  /* Fotos que el Hub pone en pantalla (21-nov-2026, apps-script/formlimpieza.js: las de un formulario de limpieza de Epi):
     [[fotos]] una línea por foto «etiqueta | id de Drive» [[/fotos]]. Devuelve { texto (sin el bloque), fotos: [{ t, id, src,
     url }] } o null. src = la miniatura de Drive (el archivo es de «cualquiera con el enlace»); url = abrirla en Drive. */
  var fotos = function (texto) {
    texto = String(texto == null ? "" : texto).replace(/\r\n?/g, "\n");
    var m = texto.match(/\[\[fotos\]\]([\s\S]*?)\[\[\/fotos\]\]/i);
    if (!m) return null;
    var lista = m[1].split("\n").map(function (l) {
      var p = l.split("|"), id = String(p.pop() || "").trim(), t = p.join("|").trim();
      if (!/^[\w-]{10,}$/.test(id)) return null;
      return { t: t || "Foto", id: id, src: "https://drive.google.com/thumbnail?id=" + id + "&sz=w800", url: "https://drive.google.com/file/d/" + id + "/view" };
    }).filter(Boolean).slice(0, 12);
    var resto = (texto.slice(0, m.index) + "\n" + texto.slice(m.index + m[0].length)).replace(/\n{3,}/g, "\n\n").trim();
    return lista.length ? { texto: resto, fotos: lista } : { texto: resto, fotos: [] };
  };

  /* Códigos de reserva de Hospitable (HM + 8 letras o números) y enlaces https: una fila por cada uno, sin repetir. */
  var enlaces = function (texto) {
    texto = String(texto == null ? "" : texto);
    var filas = [], visto = {};
    var urls = texto.match(/https:\/\/[^\s<>"'`]+/g) || [];
    var sinUrls = texto.replace(/https:\/\/[^\s<>"'`]+/g, " ");
    (sinUrls.match(/\bHM[A-Z0-9]{8}\b/g) || []).forEach(function (c) {
      if (visto[c]) return; visto[c] = 1;
      filas.push({ tipo: "reserva", codigo: c, titulo: "Ver reserva " + c });
    });
    urls.forEach(function (u) {
      u = u.replace(/[.,;:!?)\]}»”]+$/, "");
      if (visto[u] || u.length < 12) return; visto[u] = 1;
      var host = u.replace(/^https:\/\//, "").split(/[/?#]/)[0].replace(/^www\./, "");
      filas.push({ tipo: "url", url: u, titulo: "Abrir " + host });
    });
    return filas.slice(0, 4);
  };

  /* Las 6 esferas del chat único (#334), con el color y el ícono del inicio de la app (alma/inicio.html, AV_COLOR).
     c3 = el tono oscuro, legible en texto. */
  var ESFERAS = [
    { n: "Propósito", k: "proposito", c: "#E9826A", c3: "#C9705E", i: '<path d="M3.5 16.5h17"/><path d="M7 16.5a5 5 0 0 1 10 0"/><path d="M12 5.5v2.2M5.6 8.6l1.5 1.5M18.4 8.6l-1.5 1.5"/>' },
    { n: "Relaciones", k: "relaciones", c: "#D99AA0", c3: "#B06F7A", i: '<circle cx="9.2" cy="12" r="5"/><circle cx="14.8" cy="12" r="5"/>' },
    { n: "Finanzas", k: "finanzas", c: "#8FB38C", c3: "#5F8A5E", i: '<path d="M6 18.5v-4M12 18.5v-8M18 18.5V5.5"/>' },
    { n: "Health", k: "health", c: "#E3A47F", c3: "#C47E52", i: '<path d="M18.5 5.5C10 5.5 5.5 10 5.5 18.5c8.5 0 13-4.5 13-13z"/><path d="M5.5 18.5l7-7"/>' },
    { n: "Comunidad", k: "comunidad", c: "#8FA5C8", c3: "#5F7BA8", i: '<circle cx="12" cy="7" r="2.8"/><circle cx="6.3" cy="16" r="2.8"/><circle cx="17.7" cy="16" r="2.8"/>' },
    { n: "Esencia", k: "espiritualidad", c: "#A9A4CC", c3: "#7C76A8", i: '<circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="12" r="5"/><path d="M12 3.4a8.6 8.6 0 0 1 8.6 8.6M12 20.6A8.6 8.6 0 0 1 3.4 12"/>' }
  ];
  /* «Finanzas», «finanzas», «Proposito» o «espiritualidad» → su esfera (o null). */
  var esfera = function (n) {
    var t = String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    for (var i = 0; i < ESFERAS.length; i++) { var z = ESFERAS[i]; if (t && (t === z.k || t === z.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase())) return z; }
    return null;
  };

  /* El pintor de las superficies (js/sa-ui.js, issue #1113): la Tarjeta de acción y el único iconoOpcion. Las páginas lo
     cargan antes que este archivo (sa-nav.js también, en conChat); en Node se pide aquí. */
  var UI = function () { return raiz.SAUi || (typeof require === "function" ? require("./sa-ui.js") : null); };
  var iconoOpcion = function (t) { return UI().iconoOpcion(t); };

  /* Esfera › Tema (#1102 T2; Juan, 27-nov-2026, pregunta 2 → A): dentro de cada esfera, lo de hoy arriba (lo más nuevo
     primero) y debajo el tema con más mensajes. temas = [{ id, nombre, esfera, n, ult }] (opHilo con temas: 1). Devuelve
     { "Propósito": [temas en orden], … } con las 6 esferas (vacías si no tienen). Pura: la prueba .github/temas-vista.js. */
  var ordenTemas = function (temas, ahora) {
    var h = new Date(ahora || Date.now()), h0 = new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime(), out = {};
    var ms = function (t) { var n = raiz.SABusca && raiz.SABusca.tsHoja ? raiz.SABusca.tsHoja(t.ult) : Date.parse(t.ult); return isNaN(n) ? 0 : n || 0; };
    ESFERAS.forEach(function (z) { out[z.n] = []; });
    (temas || []).forEach(function (t) { var z = esfera(t.esfera) || ESFERAS[0]; out[z.n].push(t); });
    Object.keys(out).forEach(function (k) {
      out[k].sort(function (a, b) {
        var ha = ms(a) >= h0, hb = ms(b) >= h0;
        if (ha !== hb) return ha ? -1 : 1;
        if (ha) return ms(b) - ms(a);
        return (Number(b.n) || 0) - (Number(a.n) || 0) || ms(b) - ms(a);
      });
    });
    return out;
  };

  /* ── La fila de esferas (#334): ícono, color y cuántos mensajes de cada una; la elegida en su color y las demás atrás.
     La usan el chat único (abajo) y el chat con Alma del Hub (index.html). Crea los 6 botones una vez; pintar() solo
     cambia números y clases. o = { alElegir(nombre) }: quien la usa decide si filtra o quita el filtro. ── */
  var filaEsferas = function (cont, o) {
    var doc = cont.ownerDocument, botones = {};
    var svg = function (p) { return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; };
    cont.innerHTML = ""; cont.classList.add("sa-chat-esferas"); cont.setAttribute("role", "toolbar"); cont.setAttribute("aria-label", "Filtrar por esfera");
    ESFERAS.forEach(function (z) {
      var b = doc.createElement("button"); b.type = "button"; b.className = "sa-chat-esf"; b.style.setProperty("--c", z.c);
      b.innerHTML = '<span class="sa-chat-esf-pz">' + svg(z.i) + '<i class="sa-chat-esf-ct"></i></span><span class="sa-chat-esf-nm"></span>';
      b.querySelector(".sa-chat-esf-nm").textContent = z.n;
      b.onclick = function () { if (o && o.alElegir) o.alElegir(z.n); };
      cont.appendChild(b); botones[z.n] = b;
    });
    return {
      /* conteo = { Propósito: 12, … } · activa = la esfera filtrada o "". */
      pintar: function (conteo, activa) {
        cont.classList.toggle("sa-chat-esferas--filtro", !!activa);
        ESFERAS.forEach(function (z) {
          var b = botones[z.n], n = conteo ? Number(conteo[z.n]) || 0 : 0, ct = b.querySelector(".sa-chat-esf-ct"), on = activa === z.n;
          ct.textContent = n > 99 ? "99+" : String(n); ct.hidden = !n;
          b.classList.toggle("sa-chat-esf--vacia", !n); b.classList.toggle("sa-chat-esf--on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.setAttribute("aria-label", z.n + ": " + n + (n === 1 ? " mensaje" : " mensajes") + (on ? " · toca para ver todas" : ""));
        });
      }
    };
  };

  /* ── Pintor (DOM): el hilo del chat de la roca (js/sa-nav.js) y de «Alma aquí» (alma/index.html), con las clases de
     ds/chat.css. El Hub pinta con su propia plantilla. Agrupa: etiqueta arriba del grupo, 4 px dentro del grupo y 14 entre
     grupos (.sa-chat-hilo). Las burbujas de Alma no llevan avatar: la única roca del chat es la del pie (Una sola roca). ── */
  /* Los íconos de las opciones viven en js/sa-ui.js (SAUi.ICONOS). */
  var CHEVRON = '<svg class="sa-chat-chevron" viewBox="0 0 12 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 3l5 5-5 5"/></svg>';
  var norm = function (t) { return String(t || "").toLowerCase().replace(/\s+/g, " ").replace(/[.!¡¿?]+$/, "").trim(); };

  /* ── Horas y días del chat (Juan, 2-dic-2026: «horas en las burbujas de los mensajes tipo WhatsApp. Útil sobre todo cuando
     se ve el historial»). La hora real del mensaje (la que guarda el Hub, no la de cuando se pintó), HH:MM en 24 h, en la
     zona del administrador: la que diga la página o el Hub (SAChat.zona(z), o «zona» en la respuesta de opHilo/opEnviar);
     sin ella, la del teléfono, que es donde está. Un Intl.DateTimeFormat por formato y zona, reusado (como this.fechaFmt
     del Hub: armar uno por burbuja traba el iPhone con el historial largo). ── */
  var ZONA = "", FMT = {}, DIA_MS = 86400000;
  var fmt = function (loc, op) {
    var k = ZONA + "|" + loc + "|" + JSON.stringify(op), f = FMT[k];
    if (!f) {
      var o = {}; for (var x in op) o[x] = op[x]; if (ZONA) o.timeZone = ZONA;
      try { f = new Intl.DateTimeFormat(loc, o); } catch (e) { delete o.timeZone; f = new Intl.DateTimeFormat(loc, o); }
      FMT[k] = f;
    }
    return f;
  };
  /* SAChat.zona("Europe/Madrid") fija la zona (una que el navegador no conoce se ignora); sin argumento, la actual ("" = la del teléfono). */
  var zona = function (z) {
    if (arguments.length) { z = String(z || "").trim(); if (z !== ZONA) { try { if (z) new Intl.DateTimeFormat("en", { timeZone: z }); ZONA = z; } catch (e) {} } }
    return ZONA;
  };
  var hora = function (t) { return raiz.SAHora.texto(t, ZONA || undefined); };   // 12 horas en la zona del chat (js/sa-hora.js)
  /* El día de un instante en la zona («2026-12-02»): lo que decide dónde va el separador. */
  var diaClave = function (t) { var d = new Date(t); return isNaN(d) ? "" : fmt("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d); };
  var diaNum = function (k) { var p = String(k).split("-"); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DIA_MS); };
  /* El separador de día del historial: «Hoy», «Ayer», «lunes 30 de noviembre» (con el año si no es este). */
  var separador = function (t, ahora) {
    var k = diaClave(t), h = diaClave(ahora || Date.now()); if (!k) return "";
    var dif = diaNum(h) - diaNum(k);
    if (dif === 0) return "Hoy";
    if (dif === 1) return "Ayer";
    var op = { weekday: "long", day: "numeric", month: "long" }; if (k.slice(0, 4) !== h.slice(0, 4)) op.year = "numeric";
    return fmt("es-GT", op).format(new Date(t)).replace(/,/g, "");
  };

  /* ── Un mensaje se pinta una sola vez (Juan, 2-dic-2026: «en el chat duplica mis mensajes»: «Algún avance ?» y «Si», dos
     veces seguidas). Con una llamada abierta, lo que escribes en el chat se pinta al instante y entra a la llamada; la
     llamada lo devuelve como «lo que dijo Juan» (user_transcript de ElevenLabs: alma-app VozNativa.swift y js/alma-voz.js)
     y se pintaba otra vez. Lo dicho por voz se pinta sin id y el historial (o la vigía) lo trae otra vez con el suyo.
     Cada mensaje lleva su llave (cid) y el pintor nunca pinta dos veces la misma; repetido() decide, antes de pintar, si
     uno que llega ya está en el hilo:
       · el mismo id del Hub;
       · el eco de lo que escribiste: tu mensaje lleva «espera» (el texto que mandaste a la llamada) y el primero que vuelve
         con ese texto, de tu lado y en menos de ECO_MS, es el mismo (solo una vez: un «Sí» dicho dos veces sí sale dos);
       · uno que se pintó sin id y su copia del Hub que llega con id: el mismo lado, el mismo texto y a menos de HIST_MS,
         uno a uno. Dos sin id son dos, y lo que escribes ahora (yo) siempre es nuevo.
     Puras: las prueba .github/chat-una-vez.js. ── */
  var ECO_MS = 120000, HIST_MS = 20 * 60000;
  var claveEco = function (m) {
    if (!m) return "";
    if (m.foto) return "foto:" + String(m.foto).length + ":" + String(m.foto).slice(-32);
    return String(m.texto == null ? "" : m.texto).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  };
  var tiempo = function (m) { var t = typeof m.ts === "number" ? m.ts : Date.parse(m.ts || ""); return isNaN(t) ? 0 : t; };
  var lado = function (m) { return m.de === "alma" ? "alma" : "yo"; };
  var repetido = function (lista, m) {
    if (!m || !lista || !lista.length) return null;
    var k = claveEco(m), t = tiempo(m), cerca = function (x, ms) { var tx = tiempo(x); return !!tx && !!t && Math.abs(tx - t) <= ms; };
    for (var i = lista.length - 1; i >= 0; i--) {
      var x = lista[i]; if (x === m) return x;
      if (m.id && x.id) { if (String(x.id) === String(m.id)) return x; continue; }
      if (lado(x) !== lado(m) || !k) continue;
      /* el eco de lo que escribiste (sin id: lo devuelve la llamada) */
      if (!m.id && x.espera && !x._eco && claveEco({ texto: x.espera }) === k && cerca(x, ECO_MS)) { x._eco = 1; return x; }
      /* el que se pintó sin id (lo dicho en la llamada) y su copia del Hub, con id (el historial o la vigía), uno a uno */
      if (m.id && !x.id && !x._par && claveEco(x) === k && cerca(x, HIST_MS)) { x._par = 1; return x; }
    }
    return null;
  };
  /* Lo que trae el Hub sobre uno que ya estaba: su id, su hora y su esfera (la hora de la burbuja pasa a ser la guardada). */
  var fundir = function (x, m) {
    if (!x || !m || x === m) return x;
    if (m.id && !x.id) { x.id = m.id; if (m.ts) x.ts = m.ts; }
    ["esfera", "subcategoria", "tema_nombre", "tema", "ui", "canal", "pasos", "borrosas"].forEach(function (c) { if (m[c] && !x[c]) x[c] = m[c]; });
    if (m.ui && x.ui && x.ui !== m.ui) { var l = UI().leer(m.ui); if (l && l.tabla && !UI().sigueIgual(x.ui, m.ui)) x.ui = m.ui; }   // la Tarjeta de datos: lo último que dice el Hub
    return x;
  };
  /* Juntar una página del historial con lo que ya está (sin repetir) y en orden de hora. */
  var unirMensajes = function (lista, nuevos) {
    var L = (lista || []).slice();
    (nuevos || []).forEach(function (m) { var x = repetido(L, m); if (x) fundir(x, m); else L.push(m); });
    return L.sort(function (a, b) { return tiempo(a) - tiempo(b); });
  };

  /* o = { alElegir(titulo): envía la opción como tu mensaje · alAbrir(fila): abre una fila con «›» (si falta: la URL en
     pestaña nueva y la reserva en el Hub con ?conv=) · alPintar(): después de cada cambio (si falta, baja al final) ·
     estilo: "messenger" (Chat con Alma, 21-nov-2026: un separador por día al centro en vez de la etiqueta de cada grupo,
     la hora chica abajo a la derecha de cada burbuja (2-dic-2026), «Visto» bajo tu último mensaje y «escribiendo» con
     tres puntos) · alPensando(on): avisa cuando Alma empieza o deja de escribir (la cabecera dice «Escribiendo…») }.
     meta.cid (o meta.id): la llave del mensaje; el pintor nunca pinta dos veces la misma (pintados). */
  var pintor = function (cont, o) {
    o = o || {};
    var doc = cont.ownerDocument, ult = null, pens = null, msn = o.estilo === "messenger", sepDia = "", pintados = {};
    cont.classList.add("sa-chat-hilo");
    if (msn) cont.classList.add("sa-chat-hilo--msn");
    var el = function (tag, cls, html) { var x = doc.createElement(tag); if (cls) x.className = cls; if (html) x.innerHTML = html; return x; };
    /* «Visto»: bajo tu último mensaje cuando Alma ya contestó después o está escribiendo. */
    var visto = function () {
      if (!msn) return;
      Array.prototype.forEach.call(cont.querySelectorAll(".sa-chat-visto"), function (x) { x.parentNode.removeChild(x); });
      var mias = cont.querySelectorAll(".sa-chat-msg--mia"), m = mias[mias.length - 1]; if (!m) return;
      var vio = !!pens; for (var x = m.nextElementSibling; x && !vio; x = x.nextElementSibling) if (x.classList.contains("sa-chat-msg--otro")) vio = true;
      if (!vio) return;
      var v = el("span", "sa-chat-visto"); v.textContent = "Visto"; m.appendChild(v);
    };
    var listo = function () { visto(); if (o.alPintar) o.alPintar(); else cont.scrollTop = cont.scrollHeight; };
    var poner = function (x) { cont.insertBefore(x, pens && pens.parentNode === cont ? pens : null); };
    /* Un mensaje nuevo: sigue el grupo si es del mismo lado, de la misma esfera y llegó en menos de 5 min.
       Alma lleva su esfera (chat único, #334): «Alma · Finanzas · 9:05 a. m.» (en el estilo messenger, en el título). */
    var llave = function (meta) { return meta && (meta.cid || meta.id) ? String(meta.cid || meta.id) : ""; };
    var mensaje = function (de, t, meta) {
      /* La misma llave no se pinta dos veces (un mensaje, una vez): quien llama no pinta nada si vuelve null. */
      var id = llave(meta); if (id && pintados[id]) return null;
      /* «Esfera · tema» (#1102 T2): el nombre del tema del mensaje; si no tiene, su subcategoría. */
      var z = de === "alma" && meta ? esfera(meta.esfera) : null, sub = z && (meta.tema_nombre || meta.subcategoria) ? String(meta.tema_nombre || meta.subcategoria) : "";
      var clave = z ? z.n + "·" + sub : "";
      /* Messenger: un separador cada vez que cambia el día («Hoy», «Ayer», «lunes 30 de noviembre»). */
      var dk = msn ? diaClave(t) : "", corte = msn && !!dk && dk !== sepDia;
      if (corte) { var sp = el("div", "sa-chat-sep"); sp.setAttribute("role", "separator"); sp.textContent = separador(t); poner(sp); sepDia = dk; }
      var junto = !corte && !!ult && ult.de === de && ult.el.parentNode === cont && Math.abs(t - ult.t) < 300000 && ult.clave === clave;
      var m = el("div", "sa-chat-msg sa-chat-msg--" + (de === "alma" ? "otro" : "mia") + (junto ? " sa-chat-msg--sigue" : ""));
      if (id) { m.setAttribute("data-mid", id); pintados[id] = m; }
      m._t = t;
      if (msn && z) m.title = "Alma · " + z.n + (sub ? " · " + sub : "");
      if (!junto && !msn) {
        var e = el("span", "sa-chat-etiqueta");
        if (de === "alma") {
          e.appendChild(doc.createTextNode("Alma · "));
          if (z) { var ez = el("span", "sa-chat-etiqueta-esfera"); ez.style.color = z.c3; ez.textContent = z.n + (sub ? " · " + sub : ""); e.appendChild(ez); e.appendChild(doc.createTextNode(" · ")); }
          e.appendChild(doc.createTextNode(hora(t)));
        } else e.textContent = hora(t);
        m.appendChild(e);
      }
      var fila = el("div", "sa-chat-fila"), cuerpo = el("div", "sa-chat-cuerpo");
      fila.appendChild(cuerpo); m.appendChild(fila); poner(m);
      ult = { de: de, t: t, el: m, clave: clave };
      return cuerpo;
    };
    /* La burbuja. En messenger lleva su hora (data-hora: la pinta ds/chat.css abajo a la derecha, como WhatsApp, sin
       entrar al texto que se copia). */
    var burbuja = function (cuerpo, texto, cls) {
      var b = el("div", "sa-chat-burbuja " + cls); b.textContent = texto;
      if (msn) { var mm = cuerpo.closest ? cuerpo.closest(".sa-chat-msg") : null, h = mm ? hora(mm._t) : ""; if (h) b.setAttribute("data-hora", h); }
      cuerpo.appendChild(b); return b;
    };
    /* Sin burbuja de texto (una foto, la opción elegida, solo la tarjeta): la hora chica debajo, del mismo lado. */
    var horaSuelta = function (cuerpo) {
      if (!msn || cuerpo.querySelector(".sa-chat-burbuja[data-hora]")) return;
      var mm = cuerpo.closest ? cuerpo.closest(".sa-chat-msg") : null, h = mm ? hora(mm._t) : ""; if (!h) return;
      var s = el("span", "sa-chat-hora"); s.textContent = h; mm.appendChild(s);
    };
    /* El resumen de pasos bajo lo que dijo Alma (js/sa-pasos.js; el Hub lo manda en m.pasos). «Seguir» manda lo que escribes
       a esa misma solicitud (o.alSeguir(texto, id)). Al llegar otro de la misma, el de antes deja de latir. Solo el más
       reciente sale completo; los de antes quedan en una línea que se amplía al tocar (en un repintado, api.lote).
       Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md) */
    var lote = false, tarjetas = function () { return Array.prototype.slice.call(cont.querySelectorAll(".sa-pasos")); };
    var resumen = function (cuerpo, x) {
      var P = raiz.SAPasos; if (!P || !x) return;
      var t = P.pintar(x, { doc: doc, alSeguir: x.seguir && o.alSeguir ? function (texto) { o.alSeguir(texto, x.seguir); } : null, corto: lote }); if (!t) return;
      Array.prototype.forEach.call(cont.querySelectorAll(".sa-pasos.en_curso"), function (y) { if (y._pasos && x.seguir && y._pasos.seguir === x.seguir) P.apagar(y); });
      if (!lote) tarjetas().forEach(function (y) { P.encoger(y, true); });
      cuerpo.appendChild(t);
    };
    var filaOpcion = function (op, tag) { return UI().fila(doc, op, tag); };
    var abrir = function (f) {
      if (o.alAbrir) { o.alAbrir(f); return; }
      if (f.tipo === "url") window.open(f.url, "_blank", "noopener");
      else if (window.SANav && window.SANav.convUrl) window.open(window.SANav.convUrl(f.codigo), "_blank", "noopener");   // la única forma de armar el enlace (js/sa-nav.js)
    };
    var api = {
      /* Lo que dice Alma: burbuja, su tarjeta de acción (si trae opciones) y sus filas con «›» (reservas y enlaces). */
      /* meta = { esfera, subcategoria } del mensaje (opcional). */
      alma: function (texto, ts, meta) {
        api.pensando(false);
        /* Con superficie (meta.ui, del Hub): su texto ya viene sin las opciones. Sin ella (mensajes viejos, la voz): las
           opciones del texto se vuelven una superficie local y se pintan con el mismo pintor (SAUi). */
        var sup = meta && meta.ui && UI().leer(meta.ui) ? meta.ui : null;
        texto = String(texto == null ? "" : texto).trim(); if (!texto && !sup) return;
        var fo = fotos(texto); if (fo) texto = fo.texto;
        var op = sup ? null : opciones(texto), cuerpoTxt = op ? op.texto : texto, cuerpo = mensaje("alma", ts || Date.now(), meta);
        if (!cuerpo) return;   // ya está pintado
        if (op) sup = UI().deOpciones(op, ts || Date.now());
        if (cuerpoTxt) burbuja(cuerpo, cuerpoTxt, "sa-chat-burbuja--otro");
        if (fo && fo.fotos.length) {   /* la galería: cada foto con su etiqueta; tocarla la abre en Drive */
          var gal = el("div", "sa-chat-fotos"); gal.setAttribute("role", "group"); gal.setAttribute("aria-label", "Fotos");
          fo.fotos.forEach(function (f) {
            var a = el("a", "sa-chat-fotos-item"); a.href = f.url; a.target = "_blank"; a.rel = "noopener";
            var im = el("img"); im.alt = f.t; im.loading = "lazy";
            im.onerror = function () { if (im.dataset.otra) return; im.dataset.otra = "1"; im.src = "https://lh3.googleusercontent.com/d/" + f.id + "=w800"; };
            var pie = el("span", "sa-chat-fotos-pie"); pie.textContent = f.t;
            /* la copia borrosa que vino con el texto, y la de verdad encima con un fundido (SAFotos.fundir, js/sa-fotos.js) */
            if (raiz.SAFotos && raiz.SAFotos.fundir) a.appendChild(raiz.SAFotos.fundir(im, f.src, ((meta && meta.borrosas) || {})[f.id])); else { im.src = f.src; a.appendChild(im); }
            a.appendChild(pie); gal.appendChild(a);
          });
          cuerpo.appendChild(gal);
        }
        if (sup) {
          /* Tocar: la action vuelve al Hub (o.alAccion); en una superficie local (mensaje viejo), como siempre, el título. */
          var local = /^chat:local/.test(sup.createSurface.surfaceId);
          var tj = UI().pintar(sup, { doc: doc, alDato: o.alDato, alPedir: o.alElegir ? function (t) { o.alElegir(t); } : null, alAccion: function (a) {
            if (!local && o.alAccion) o.alAccion(a); else if (o.alElegir) o.alElegir(a.userMessage);
          } });
          if (tj) cuerpo.appendChild(tj);
        }
        var fs = enlaces(cuerpoTxt);
        if (fs.length) {
          var te = el("div", "sa-chat-tarjeta sa-chat-enlaces");
          fs.forEach(function (f) { var b = el("button", "sa-chat-enlace", "<span></span>" + CHEVRON); b.type = "button"; b.firstChild.textContent = f.titulo; b.onclick = function () { abrir(f); }; te.appendChild(b); });
          cuerpo.appendChild(te);
        }
        resumen(cuerpo, meta && meta.pasos);
        horaSuelta(cuerpo);
        listo();
      },
      /* El resumen que llegó después de pintar el mensaje (la copia del Hub de uno que ya estaba). */
      pasos: function (id, x) { var m = id && pintados[String(id)], c = m && m.querySelector(".sa-chat-cuerpo"); if (c && !c.querySelector(".sa-pasos")) resumen(c, x); },
      /* Lo tuyo. Si es una de las opciones abiertas, se pinta como la tarjeta elegida; desde aquí las opciones de antes se apagan. */
      yo: function (texto, ts, meta) {
        texto = String(texto == null ? "" : texto).trim(); if (!texto) return;
        if (llave(meta) && pintados[llave(meta)]) return;   // ya está pintado
        var abiertas = cont.querySelectorAll(".sa-chat-opcion:not(:disabled)"), elegida = null;
        Array.prototype.forEach.call(abiertas, function (b) { if (!elegida && b._op && !b._op.campo && (norm(b._op.titulo) === norm(texto) || norm(b._op.letra + " · " + b._op.titulo) === norm(texto))) elegida = b._op; b.disabled = true; });
        var cuerpo = mensaje("yo", ts || Date.now(), meta); if (!cuerpo) return;
        if (elegida) { var tj = el("div", "sa-chat-tarjeta sa-chat-tarjeta--elegida"); tj.appendChild(filaOpcion(elegida, "div")); cuerpo.appendChild(tj); }
        else burbuja(cuerpo, texto, "sa-chat-burbuja--mia");
        horaSuelta(cuerpo);
        listo();
      },
      /* Una foto tuya (data: o URL). */
      foto: function (src, ts, meta) { var cuerpo = mensaje("yo", ts || Date.now(), meta); if (!cuerpo) return; var f = el("div", "sa-chat-foto"), im = el("img"); im.src = src; im.alt = "Foto"; f.appendChild(im); cuerpo.appendChild(f); horaSuelta(cuerpo); listo(); },
      /* La hora guardada por el Hub llegó después de pintar (tu mensaje sale al instante): la burbuja dice la del Hub. */
      retocar: function (id, ts) {
        var m = id && pintados[String(id)], h = m ? hora(ts) : ""; if (!h) return;
        m._t = ts; Array.prototype.forEach.call(m.querySelectorAll(".sa-chat-burbuja[data-hora]"), function (b) { b.setAttribute("data-hora", h); });
        var s = m.querySelector(".sa-chat-hora"); if (s) s.textContent = h;
      },
      /* Una línea al centro (avisos: «No pude mandar la foto»). */
      nota: function (texto) { var n = el("div", "sa-chat-nota"); n.textContent = texto; poner(n); ult = null; listo(); return n; },
      /* «Pensando»: la burbuja con las 2 barras que brillan, mientras Alma responde (sin avatar: la roca del pie lleva el destello). */
      pensando: function (on, que) {
        if (!on) {
          if (pens) { if (pens.parentNode) pens.parentNode.removeChild(pens); pens = null; if (o.alPensando) o.alPensando(false); }
          return;
        }
        var M = raiz.SAMov, vivos = function () { var q = msn && M && M.puntos && pens.querySelector(".sa-chat-puntos"); if (q && M.puntos(q, que)) q.classList.add("vivos"); };
        if (pens && pens.parentNode === cont) { vivos(); return; }
        var junto = !!ult && ult.de === "alma" && ult.el.parentNode === cont && Date.now() - ult.t < 300000;
        pens = el("div", "sa-chat-msg sa-chat-msg--otro" + (junto ? " sa-chat-msg--sigue" : ""), '<div class="sa-chat-fila">' +
          (msn ? '<div class="sa-chat-puntos"><i></i><i></i><i></i></div>' : '<div class="sa-chat-pensando"><span class="sa-chat-barra"></span><span class="sa-chat-barra"></span></div>') + '</div>');
        pens.setAttribute("role", "status"); pens.setAttribute("aria-label", msn ? "Alma está escribiendo" : "Alma está pensando");
        vivos(); cont.appendChild(pens); listo(); if (o.alPensando) o.alPensando(true);   // los puntos vivos (SAMov.puntos); sin SAMov, los tres puntos. Decisión 270 (docs/decisiones/270-efectos-sutiles.md)
      },
      /* Un repintado: on antes de los mensajes (salen todos en una línea); al final, la última tarjeta completa. */
      lote: function (on) { lote = on; var t = on ? null : tarjetas().pop(); if (t) raiz.SAPasos.encoger(t, false); },
      /* Lo que tenías abierto o a medio escribir, por la llave del mensaje, para devolverlo tras repintar. */
      tarjetas: function () { return tarjetas().map(function (t) { var m = t.closest(".sa-chat-msg"); return { id: m && m.getAttribute("data-mid"), t: t }; }).filter(function (x) { return x.id; }); },
      /* Ya no sigue por detrás (llegó la respuesta o venció la espera): nada late. tema: solo esa solicitud. */
      apagar: function (tema) { tarjetas().forEach(function (t) { if (!tema || (t._pasos && t._pasos.seguir === tema)) raiz.SAPasos.apagar(t); }); },
      /* La Tarjeta de datos ya pintada, con lo que se marcó en otro aparato: se cambia solo si dice otra cosa y nunca mientras
         guarda un toque (SAUi.sigueIgual). Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md) */
      refrescar: function (id, ui) {
        var m = pintados[String(id)], v = m && m.querySelector(".sa-ui-datos"); if (!v || !ui || UI().sigueIgual(v._s, ui)) return false;
        var n = UI().pintar(ui, { doc: doc, alDato: o.alDato, alPedir: o.alElegir ? function (t) { o.alElegir(t); } : null }); if (!n) return false;
        v.parentNode.replaceChild(n, v); return true;
      },
      vaciar: function () { cont.innerHTML = ""; ult = null; pens = null; sepDia = ""; pintados = {}; }
    };
    return api;
  };


  /* ── Chat único con Alma (#334): el mismo chat en la app, en «Alma aquí» y en el Hub, guardado en vivo.
     Abre limpio (con su saludo) y la píldora «Cargar historial» arriba trae la página anterior (opHilo, 40 por vez);
     si hay más, la píldora se queda arriba. La fila de esferas (ícono, color y cuántos mensajes) filtra el hilo: tocar una
     pide al servidor solo esa esfera (o filtra lo que ya está si aún no pediste historial); tocarla otra vez = todas.
     El total va en la insignia junto a «Alma». La fila aparece cuando hay mensajes.
     o = { hilo: contenedor del hilo, fila: contenedor de la fila de esferas, insignia: el número junto a Alma,
           api: { hilo(params): Promise<{ok, mensajes, conteo, hayMas, antes}>, enviar(texto, seguir): Promise<{ok, yo, alma}> },
           saludo: texto para el hilo vacío (opcional), alAbrir(fila), alElegir(titulo) (si falta, la envía),
           alEnviar(), alResponder() (avisos para quien lo usa), limpio(texto) (limpia lo que dice Alma),
           alTema(info) (el tema de la conversación que trajo la respuesta: temaChat de opEnviar u opHilo; null = sin tema) }. ── */
  /* La vigía del chat (abajo, en unico): lo que dice Alma cuando algo sigue por detrás, y qué mensaje del servidor es esa
     respuesta (de Alma, guardado por el segundo plano en el canal «llamada», después de que empezó a esperar). Puras. */
  /* El tiempo límite de «Escribiendo…» (Decisión 127): a los 25 s sin respuesta, Alma lo dice y ofrece mandarlo otra vez. */
  var ESPERA = {
    AVISO_MS: 25000, REINTENTAR: "Volver a mandarlo", ESPERAR: "Espero",
    opciones: function () { return "\n\n[[opciones]] " + ESPERA.REINTENTAR + " | " + ESPERA.ESPERAR + " [[/opciones]]"; },
    texto: function (conReintento) { return "Me estoy tardando más de lo normal. Sigo en eso: si la respuesta llega, aparece aquí sola." + (conReintento ? ESPERA.opciones() : ""); }
  };
  /* ¿Es la respuesta de Alma que se esperaba (canal app o hub, después de mandar)? Pura. */
  var esperaLlega = function (m, desde) { var t = m && typeof m.ts === "number" ? m.ts : Date.parse((m && m.ts) || ""); return !!m && m.de === "alma" && !!m.id && m.canal !== "llamada" && !isNaN(t) && t >= desde; };
  var VIG_SIGUE_RE = /te aviso al terminar|segundo plano y te aviso|te aviso (?:apenas|cuando) est[eé]|sigo en eso, te aviso/i;
  var vigiaSigue = function (m, desde) {
    var t = typeof m.ts === "number" ? m.ts : Date.parse(m.ts || "");
    return !!m && m.de === "alma" && m.canal === "llamada" && !!m.id && !isNaN(t) && t >= desde && !VIG_SIGUE_RE.test(String(m.texto || "")) && !/^Esto toma un rato/.test(String(m.texto || ""));
  };
  var unico = function (o) {
    var doc = o.hilo.ownerDocument;
    var limpio = o.limpio || function (t) { return String(t || "").replace(/\[(?!\[)[^\[\]\n]{1,40}\](?!\])/g, "").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim(); };
    var S, pintando = false, esperando = 0;
    var vista = function (e) { return { esfera: e || "", msgs: [], antes: "", hayMas: true, cargado: false, pidiendo: false }; };
    var reiniciar = function () { S = { todas: vista(""), v: null, conteo: null, contando: false, historial: false, reintento: null, sigue: "", tarjetas: {} }; S.v = S.todas; esperando = 0; };
    reiniciar();
    var escribe = function () { return !!raiz.SAPasos && raiz.SAPasos.escribiendo(doc); };   // con el foco en «Seguir», el hilo no baja solo
    var pt = pintor(o.hilo, {
      alElegir: function (t) {
        if (t === ESPERA.REINTENTAR && S.reintento) { var x = S.reintento; S.reintento = null; if (S.sigue) u.seguir(x, S.sigue); else u.enviar(x); return; }   // «Volver a mandarlo»: lo mismo otra vez
        if (t === ESPERA.ESPERAR) return;
        if (o.alElegir) o.alElegir(t); else u.enviar(t);
      },
      /* La action de una superficie del Hub (A2UI): quien usa el chat decide (sa-nav.js: en una llamada va como texto); si
         no, va al Hub con api.accion; sin api.accion (una página vieja), como texto. */
      alAccion: function (a) { if (o.alAccion) o.alAccion(a); else if (o.api && o.api.accion) u.accion(a); else if (o.alElegir) o.alElegir(a.userMessage); else u.enviar(a.userMessage); },
      alSeguir: o.seguir === false ? null : function (t, id) { u.seguir(t, id); },   // «Seguir» en el resumen de pasos (Decisión 147)
      /* Marcar en una Tarjeta de datos («Pagado»): directo al Hub, sin mensaje tuyo ni «escribiendo», también en una llamada. */
      alDato: o.api && o.api.accion ? function (a) { return o.api.accion(a); } : null,
      alAbrir: o.alAbrir, estilo: o.estilo, alPensando: o.alPensando,
      alPintar: function () { if (!pintando && !escribe()) { o.hilo.scrollTop = o.hilo.scrollHeight; abajo = true; } }
    });
    /* Si estabas al final y el hilo cambia de alto (el encabezado se agranda al soltar el teclado), sigues al final. */
    var abajo = true;
    o.hilo.addEventListener("scroll", function () { if (!pintando) abajo = o.hilo.scrollHeight - o.hilo.scrollTop - o.hilo.clientHeight < 48; }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(function () { if (escribe()) raiz.SAPasos.acercar(doc); else if (abajo) o.hilo.scrollTop = o.hilo.scrollHeight; }).observe(o.hilo);
    /* La respuesta del Hub puede traer la zona del administrador («zona»): desde ahí las horas salen en esa zona. */
    var tema = function (r) {
      if (r && r.ok && r.zona) zona(r.zona);
      if (o.alTema && r && r.ok && Object.prototype.hasOwnProperty.call(r, "temaChat")) { try { o.alTema(r.temaChat || null); } catch (x) {} }
    };
    if (o.zona) zona(o.zona);
    var esDe = function (m, e) { var z = esfera(m.esfera); return (z ? z.n : "Propósito") === e; };
    var svg = function (p, s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; };

    /* La fila de esferas y la insignia: solo con mensajes y cuando ya se sabe el conteo. */
    var botones = o.fila ? filaEsferas(o.fila, { alElegir: function (n) { u.filtro(S.v.esfera === n ? "" : n); } }) : null;
    var fila = function () {
      var hay = S.todas.msgs.length > 0 || S.v.msgs.length > 0, C = S.conteo, total = 0;
      if (C) ESFERAS.forEach(function (z) { total += Number(C[z.n]) || 0; });
      if (o.insignia) { o.insignia.hidden = !(C && hay && total > 0); o.insignia.textContent = total > 999 ? "999+" : String(total); o.insignia.setAttribute("aria-label", total + " mensajes en total"); }
      if (!o.fila) return;
      o.fila.hidden = !(C && hay);
      if (!o.fila.hidden) botones.pintar(C, S.v.esfera);
    };
    var contar = function () {
      if (S.conteo || S.contando || !o.api || !o.api.hilo) return;
      S.contando = true;
      Promise.resolve(o.api.hilo({ n: 1 })).then(function (r) { S.contando = false; tema(r); if (r && r.ok && r.conteo) { S.conteo = r.conteo; fila(); } }, function () { S.contando = false; });
    };

    /* La píldora «Cargar historial» arriba del hilo. */
    var pildora = function () {
      var v = S.v; if (v.cargado && !v.hayMas) return null;
      var b = doc.createElement("button"); b.type = "button"; b.className = "sa-chat-pildora";
      b.innerHTML = svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 14) + "<span></span>";
      b.lastChild.textContent = v.pidiendo ? "Cargando…" : "Cargar historial";
      b.disabled = v.pidiendo; if (v.pidiendo) b.setAttribute("aria-busy", "true");
      b.onclick = function () { u.cargar(); };
      return b;
    };
    /* Cada mensaje lleva su llave (cid) desde que entra al chat: la del Hub («s:<id>») o una local («l:<n>») que no cambia
       aunque después llegue su id. El pintor no pinta dos veces la misma llave. */
    var nLocal = 0;
    var llave = function (m) { if (!m.cid) m.cid = m.id ? "s:" + m.id : "l:" + (++nLocal); return m.cid; };
    var pintaUno = function (m) {
      llave(m);
      if (m.foto) pt.foto(m.foto, tiempo(m), m);
      else if (m.de === "yo") pt.yo(m.texto, tiempo(m), m);
      else pt.alma(limpio(m.ui && UI().leer(m.ui) ? UI().leer(m.ui).texto : m.texto), tiempo(m), m);
    };
    /* La Pregunta sugerida (Juan, 12-dic-2026; apps-script/sugerida.js): UNA ficha debajo de la última respuesta de Alma,
       a la derecha, con la pregunta que la respuesta trajo (r.sugerida; solo internos y en el chat de texto: lo decide el
       Hub). Tocarla la manda como si la hubieras escrito (alElegir, o enviar). Se va cuando escribes, mandas otra cosa o
       llega otro mensaje. Repintar (historial, filtro) la deja al final si sigues en «todas». */
    var sug = { el: null, texto: "" };
    var sugQuitar = function () { if (sug.el && sug.el.parentNode) sug.el.parentNode.removeChild(sug.el); sug.el = null; sug.texto = ""; };
    var sugPintar = function () {
      if (sug.el && sug.el.parentNode) sug.el.parentNode.removeChild(sug.el);
      sug.el = null; if (!sug.texto || S.v !== S.todas) return;
      var b = doc.createElement("button"); b.type = "button"; b.className = "sa-chat-sugerida";
      b.textContent = sug.texto; b.setAttribute("aria-label", "Pregunta sugerida: " + sug.texto);
      b.onclick = function () { var t = sug.texto; sugQuitar(); if (!t) return; if (o.alElegir) o.alElegir(t); else u.enviar(t); };
      o.hilo.appendChild(b); sug.el = b;
      /* En dos líneas, la ficha se ajusta a la línea más larga (sin el hueco a la derecha que deja el ancho máximo). */
      try {
        var rg = doc.createRange(); rg.selectNodeContents(b); var rs = rg.getClientRects(), w = 0;
        for (var i = 0; i < rs.length; i++) w = Math.max(w, rs[i].width);
        if (rs.length > 1 && w > 0) { var cs = getComputedStyle(b); b.style.width = Math.ceil(w + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) + 1) + "px"; }
      } catch (x) {}
      if (abajo && !escribe()) o.hilo.scrollTop = o.hilo.scrollHeight;
    };
    var sugPoner = function (t) { t = String(t || "").replace(/\s+/g, " ").trim(); sugQuitar(); if (!t || t.length > 80) return; sug.texto = t; sugPintar(); };
    /* Escribir en el cuadro (cualquier campo de texto de la página) la quita: ya estás preguntando otra cosa. */
    doc.addEventListener("input", function (e) {
      var t = e.target; if (!sug.texto || !t || !/^(TEXTAREA|INPUT)$/.test(t.tagName || "")) return;
      if (String(t.value || "").trim()) sugQuitar();
    }, true);
    /* Repinta la vista (al cargar una página o al cambiar de filtro). quieto: deja a la vista lo que estabas leyendo. */
    var pintar = function (quieto) {
      var h0 = o.hilo.scrollHeight, t0 = o.hilo.scrollTop;
      if (raiz.SAPasos) pt.tarjetas().forEach(function (x) { S.tarjetas[x.id] = raiz.SAPasos.estado(x.t); });
      var enCampo = UI().foco(doc);   // escribías en una Tarjeta de datos (su texto vive en la superficie)
      pintando = true; pt.vaciar();
      var p = pildora(); if (p) o.hilo.appendChild(p);
      var v = S.v;
      if (!v.msgs.length) {
        if (v.esfera && v.cargado) pt.nota("Aún no hay mensajes de " + v.esfera + ".");
        else if (!v.esfera && o.saludo) pt.nota(o.saludo);
      }
      pt.lote(true); v.msgs.forEach(pintaUno); pt.lote(false);
      Array.prototype.forEach.call(o.hilo.children, function (c) { c.classList.add("sa-chat-ya"); });   // repintar no anima de nuevo lo que ya estaba
      if (esperando) pt.pensando(true);
      else sugPintar();   // la Pregunta sugerida sigue al final
      o.hilo.classList.toggle("sa-chat-hilo--historial", S.historial && S.todas.msgs.length > 0);
      pintando = false;
      fila();   // antes de bajar: la fila de esferas que aparece le quita alto al hilo
      /* Página anterior: lo que leías se queda en su lugar. Primera carga (no había nada que leer): al final. */
      if (quieto && h0 > o.hilo.clientHeight + 4) o.hilo.scrollTop = Math.max(0, o.hilo.scrollHeight - h0 + t0); else { o.hilo.scrollTop = o.hilo.scrollHeight; abajo = true; }
      if (raiz.SAPasos) pt.tarjetas().forEach(function (x) { if (S.tarjetas[x.id]) raiz.SAPasos.poner(x.t, S.tarjetas[x.id]); });   // al final: si escribías en una, vuelve el foco y queda a la vista
      UI().enfocar(o.hilo, enCampo);
    };
    /* Un mensaje nuevo (tuyo, de Alma o de la voz): a todas y, si es de la esfera filtrada (o es tuyo), a la vista.
       Si ya está (repetido: su id, el eco de lo que escribiste en la llamada o su copia del Hub), no se pinta otra vez:
       solo se le pasa lo que trae (id, hora guardada, esfera). Devuelve el mensaje que quedó en el chat. */
    var agregar = function (m, siempre, nuevo) {
      var ya = nuevo ? null : repetido(S.todas.msgs, m);
      if (ya) {
        var t0 = tiempo(ya); fundir(ya, m);
        if (tiempo(ya) !== t0 && ya.cid) pt.retocar(ya.cid, tiempo(ya));
        if (m.pasos && ya.cid) pt.pasos(ya.cid, m.pasos);
        if (ya.cid && ya.ui) pt.refrescar(ya.cid, ya.ui);
        return ya;
      }
      llave(m);
      sugQuitar();   // llegó otro mensaje: la Pregunta sugerida ya no va
      S.todas.msgs.push(m);
      if (S.v !== S.todas && (siempre || esDe(m, S.v.esfera))) S.v.msgs.push(m);
      fila();
      if (S.v === S.todas || siempre || esDe(m, S.v.esfera)) {
        var nota = o.hilo.querySelector(".sa-chat-nota"); if (nota && !nota._fija) nota.remove();
        pintaUno(m);
      }
      return m;
    };
    var unir = unirMensajes;
    var cursor = function (v) {
      if (v.antes) return v.antes;
      var t = v.msgs.length ? tiempo(v.msgs[0]) : 0; return t ? new Date(t).toISOString() : "";
    };
    /* LA VIGÍA (Juan, 25-nov-2026: lo que Alma terminó en segundo plano nunca apareció en el chat). El hilo solo pintaba lo que
       él mismo mandaba y lo que se decía por voz: la respuesta que el Hub guarda después (canal «llamada», retomar.js) no
       llegaba hasta «Cargar historial». Ahora, cuando Alma dice que sigue por detrás («Sigo en eso; te aviso…», o la respuesta
       trae seguira), el hilo pregunta cada VIG_CADA ms por lo nuevo y pinta esa respuesta en cuanto existe, hasta VIG_MAX ms o
       hasta que llegan las que se esperaban. Con la página oculta no pregunta (vuelve al verse). vigiaSigue() es pura. */
    var VIG = { t: 0, hasta: 0, desde: 0, pend: 0 }, VIG_CADA = 12000, VIG_MAX = 8 * 60000;
    /* Las Tarjetas de datos a la vista se ponen al día con cada lectura del hilo y al volver a la página. */
    var datosAlDia = function (r) { (r && r.ok ? r.mensajes || [] : []).forEach(function (m) { if (!m.id || !m.ui) return; var x = S.todas.msgs.filter(function (y) { return String(y.id) === String(m.id); })[0]; if (x) { fundir(x, m); if (x.cid) pt.refrescar(x.cid, x.ui); } }); };
    var datosVolver = function () { if (!doc.hidden && !VIG.pend && o.api && o.api.hilo && o.hilo.querySelector(".sa-ui-datos")) Promise.resolve(o.api.hilo({ n: 40 })).then(datosAlDia, function () {}); };
    doc.addEventListener("visibilitychange", datosVolver);
    var vigiaTick = function () {
      clearTimeout(VIG.t); VIG.t = 0;
      if (!VIG.pend || Date.now() > VIG.hasta || !o.api || !o.api.hilo) { VIG.pend = 0; VIG.app = false; pt.apagar(); return; }
      if (doc.hidden) { VIG.t = setTimeout(vigiaTick, VIG_CADA); return; }
      Promise.resolve(o.api.hilo({ n: 12 })).then(function (r) {
        var ids = {}; S.todas.msgs.forEach(function (m) { if (m.id) ids[m.id] = 1; });
        datosAlDia(r);
        (r && r.ok ? r.mensajes || [] : []).forEach(function (m) {
          if (ids[m.id] || !(vigiaSigue(m, VIG.desde) || (VIG.app && esperaLlega(m, VIG.desde)))) return;
          agregar(m, true); if (m.tema) pt.apagar(m.tema); VIG.pend = Math.max(0, VIG.pend - 1);
        });
        if (VIG.pend) VIG.t = setTimeout(vigiaTick, VIG_CADA); else pt.apagar();
      }, function () { VIG.t = setTimeout(vigiaTick, VIG_CADA); });
    };
    var vigilar = function () {
      if (!VIG.pend) VIG.desde = Date.now() - 5000;
      VIG.pend++; VIG.hasta = Date.now() + VIG_MAX;
      if (!VIG.t) VIG.t = setTimeout(vigiaTick, VIG_CADA);
    };
    /* La respuesta de un mensaje que tardó más que el pedido (se cortó a los 60 s, js/alma-client.js): el Hub la guarda igual
       en el chat (canal app). La vigía la busca un rato y la pinta en cuanto existe. */
    var vigilarRespuesta = function () { VIG.app = true; vigilar(); };
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden && VIG.pend) { clearTimeout(VIG.t); VIG.t = setTimeout(vigiaTick, 300); } });
    var errorTexto = function (r) {
      var e = (r && r.error) || "";
      return e === "session" ? "Tu sesión venció. Entra otra vez al Hub para seguir." : "No pude responder ahora (" + (e || "sin conexión") + "). Intenta de nuevo.";
    };

    var u = {
      /* La página anterior de la vista actual (todas o una esfera). */
      cargar: function () {
        var v = S.v; if (v.pidiendo || !o.api || !o.api.hilo) return Promise.resolve();
        v.pidiendo = true; pintar(true);
        var q = { n: 40 }, c = cursor(v); if (c) q.antes = c; if (v.esfera) q.esfera = v.esfera;
        return Promise.resolve(o.api.hilo(q)).then(function (r) {
          v.pidiendo = false;
          if (!(r && r.ok)) { if (S.v === v) { pintar(true); pt.nota(r && r.error === "session" ? errorTexto(r) : "No pude traer el historial. Intenta de nuevo."); } return; }
          v.cargado = true; v.hayMas = !!r.hayMas; if (r.antes) v.antes = r.antes; if (!c) tema(r);
          v.msgs = unir(v.msgs, r.mensajes || []);
          if (r.conteo) S.conteo = r.conteo;
          S.historial = true;   // desde aquí los filtros piden su esfera al servidor
          if (S.v === v) pintar(true);
        }, function () { v.pidiendo = false; if (S.v === v) { pintar(true); pt.nota("No pude traer el historial (sin conexión)."); } });
      },
      /* Filtra por una esfera («Finanzas») o "" = todas. Si ya pediste historial, la esfera se pide al servidor.
         traer: la pide al servidor ya (abrir el chat en una esfera, p. ej. desde una pregunta sin responder en Pendientes). */
      filtro: function (e, traer) {
        var z = esfera(e); e = z ? z.n : "";
        if (e === S.v.esfera) { if (traer && e && !S.v.cargado) u.cargar(); return; }
        if (!e) { S.v = S.todas; pintar(); return; }
        var v = vista(e); v.msgs = S.todas.msgs.filter(function (m) { return esDe(m, e); });
        S.v = v; pintar();
        if (S.historial || traer) u.cargar();
      },
      esfera: function () { return S.v.esfera; },
      /* Lo tuyo, al instante (devuelve el mensaje para mandar() después). */
      yo: function (texto) { var m = { de: "yo", texto: String(texto || "").trim(), ts: Date.now() }; if (!m.texto) return null; agregar(m, true, true); return m; },
      /* Manda al servidor (texto puede llevar contexto extra que no se pinta). m: tu mensaje ya pintado (o null).
         accion: la action de una superficie (va por api.accion; su respuesta tiene la misma forma que la de enviar).
         seguir: el id de la solicitud que continúa (api.enviar(texto, seguir)). */
      mandar: function (m, texto, accion, seguir) {
        esperando++; pt.pensando(true); if (o.alEnviar) o.alEnviar();
        /* EL TIEMPO LÍMITE DE «ESCRIBIENDO…» (Juan, 18-dic-2026: Alma se quedó escribiendo sin responder). A los ESPERA.AVISO_MS
           sin respuesta, los tres puntos se van y Alma dice en simple que tarda, con «Volver a mandarlo»; la respuesta que llegue
           después se pinta igual (la misma promesa, o la vigía si se cortó). Lo revisa .github/chat-fallas.js (esperaTope). */
        var tarde = false, tope = setTimeout(function () {
          if (!esperando) return; tarde = true; esperando = Math.max(0, esperando - 1); pt.pensando(false); if (o.alResponder) o.alResponder();
          if (!accion && texto) { S.reintento = texto; S.sigue = seguir || ""; }
          agregar({ de: "alma", texto: ESPERA.texto(!accion && !!texto), ts: Date.now(), local: true }, true);
        }, ESPERA.AVISO_MS);
        var fin = function () { clearTimeout(tope); if (!tarde) { esperando = Math.max(0, esperando - 1); if (o.alResponder) o.alResponder(); } };
        return Promise.resolve(accion && o.api.accion ? o.api.accion(accion) : o.api.enviar(texto, seguir)).then(function (r) {
          fin();
          if (!(r && r.ok && r.alma)) {
            pt.pensando(false);
            if (tarde && r && r.error === "timeout") { vigilarRespuesta(); return r; }   // ya se dijo que tarda: la respuesta, si existe, la trae la vigía
            if (!accion && texto && r && r.error !== "session") { S.reintento = texto; S.sigue = seguir || ""; }
            agregar({ de: "alma", texto: errorTexto(r) + (S.reintento && !accion ? ESPERA.opciones() : ""), ts: Date.now(), local: true }, true); return r;
          }
          S.reintento = null;
          tema(r);
          if (m && r.yo) { m.id = r.yo.id; m.ts = r.yo.ts || m.ts; m.esfera = r.yo.esfera || ""; m.subcategoria = r.yo.subcategoria || ""; if (m.cid) pt.retocar(m.cid, tiempo(m)); }
          var a = { de: "alma", texto: r.alma.texto, ts: r.alma.ts || Date.now(), id: r.alma.id, esfera: r.alma.esfera || "", subcategoria: r.alma.subcategoria || "", tema_nombre: r.alma.tema_nombre || "", acciones: r.alma.acciones || [], ui: r.alma.ui || null, tema: r.alma.tema || "", pasos: r.alma.pasos || null, borrosas: r.alma.borrosas || null };
          if (S.conteo) { var z = esfera(a.esfera), k = z ? z.n : "Propósito"; S.conteo[k] = (Number(S.conteo[k]) || 0) + (m ? 2 : 1); }
          agregar(a, true); contar();
          /* Temporizadores con Alma (js/sa-nav.js, AlmaTemporizador): si el chat puso o quitó uno, el halo y la app lo saben ya. */
          if (a.acciones.some(function (x) { return x && x.tipo === "temporizador"; }) && raiz.dispatchEvent) { try { raiz.dispatchEvent(new CustomEvent("alma-temporizador-cambio")); } catch (x) {} }
          if (r.sugerida && !esperando && !r.seguira) sugPoner(r.sugerida);   // la Pregunta sugerida (solo internos: lo decide el Hub)
          if (r.seguira) vigilar();   // sigue en segundo plano: su respuesta se pinta aquí en cuanto esté
          return r;
        }, function () { fin(); pt.pensando(false); if (!accion && texto) { S.reintento = texto; S.sigue = seguir || ""; } agregar({ de: "alma", texto: errorTexto(null) + (S.reintento && !accion ? ESPERA.opciones() : ""), ts: Date.now(), local: true }, true); });
      },
      enviar: function (texto) { var m = u.yo(texto); return m ? u.mandar(m, m.texto) : Promise.resolve(null); },
      /* «Seguir» en el resumen de pasos: tu mensaje va a esa misma solicitud (Decisión 147). */
      seguir: function (texto, id) { var m = u.yo(texto); return m ? u.mandar(m, m.texto, null, id) : Promise.resolve(null); },
      /* Tocar una opción de una superficie: se pinta como tu elección (userMessage) y la action va al Hub. */
      accion: function (a) { var m = u.yo(a.userMessage); return m ? u.mandar(m, m.texto, a) : Promise.resolve(null); },
      /* Lo que se dijo por voz (la llamada se guarda sola como llamada): solo se pinta. espera: lo que escribiste y se mandó
         a la llamada (el texto que la llamada va a devolver como tuyo): ese eco no se pinta otra vez (repetido). */
      voz: function (de, texto, espera) {
        texto = String(texto || "").trim(); if (!texto) return;
        var m = { de: de === "alma" ? "alma" : "yo", texto: texto, ts: Date.now(), local: true }; if (espera && m.de === "yo") m.espera = String(espera);
        agregar(m, true); if (de === "alma" && VIG_SIGUE_RE.test(texto)) vigilar();
      },
      vigilar: function () { vigilar(); },
      /* La Pregunta sugerida a mano (pruebas, bancos): sugerida("¿…?") la pone; sugerida("") la quita. */
      sugerida: function (t) { if (t) sugPoner(t); else sugQuitar(); },
      foto: function (du) { agregar({ de: "yo", foto: du, ts: Date.now(), local: true }, true, true); },
      nota: function (t) { return pt.nota(t); },
      pensando: function (on, que) { if (!on) esperando = 0; pt.pensando(on, que); },
      /* Empieza limpio (al abrir de nuevo el chat): saludo y «Cargar historial». */
      vaciar: function () { reiniciar(); pintar(); },
      pintor: pt
    };
    pintar();
    return u;
  };

  /* ── Piezas del Chat con Alma estilo messenger (#952) para el panel de la app (alma/index.html): las mismas del chat del
     inicio (js/sa-nav.js). Lo fijado se guarda con la misma clave (sa_chat_fijado:<correo>), así el tema fijado en un
     chat se ve en el otro. ── */
  var EMOJIS = ["👍", "🙏", "😊", "😂", "❤️", "🙌", "👌", "✅", "🎉", "🔥", "🤔", "😅", "👀", "💪", "🏠", "🧹", "🔑", "📅"];
  var DOC_EXT = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", doc: "application/msword",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel", csv: "text/csv", txt: "text/plain",
    mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", amr: "audio/amr" };
  var DOC_ACCEPT = Object.keys(DOC_EXT).map(function (e) { return "." + e; }).join(",") + ",application/pdf,audio/*,image/*";
  /* Lo fijado tiene dos fuentes (Juan, 23-nov-2026, «Chat recomendado»):
     · a mano: «⋯ → Fijar este tema» o el pedido en órbita (sa_chat_fijado:<correo>). Gana hasta que lo quitas con la «×».
     · solo (Alma): el tema de la conversación, que llega en la respuesta del chat (temaChat de opEnviar y opHilo, sin otra
       llamada) y se guarda en sa_chat_tema:<correo>. Cambia solo cuando cambia el tema; sin tema claro, no hay barra.
       La «×» lo esconde hasta que la conversación pase a otro tema. Vale 6 h (la conversación activa). */
  var FIJ_AUTO_MS = 6 * 3600000;
  /* NADA SE FIJA SIN TÍTULO Y MOTIVO (Juan, 18-dic-2026, con la captura del iPhone: «Pedido · No se pudo», «aparecen temas
     fijados arriba que no tienen nada que ver, a veces con una palabra o una letra sin sentido»). Antes se fijaba lo que
     viniera entre «» en la pregunta: el título fijo del aviso («No se pudo») pasaba como si fuera el pedido. Ahora:
     · nombreValido(t): un nombre de verdad: 4 letras o más, con una palabra de 3 letras, y no un título fijo de aviso ni un
       estado («No se pudo», «Cambio listo», «Pedido», «Listo»…).
     · valido(v): lo que se puede fijar. Un pedido lleva su título y su motivo en simple (por qué está ahí); un tema, su nombre.
     · pedidoDe(m): el pedido de un mensaje de Alma (apps-script/mensajes.js): m.pedido { nombre, motivo } o, en los avisos
       ya guardados, sus datos («Pedido: …», «Qué pasó: …») y lo que va entre «» en el texto. null si no hay nombre y motivo.
     · poner se niega a guardar lo que no vale, y leer / leerAuto borran lo malo que ya estaba guardado.
     Lo revisa .github/chat-fallas.js. Decisión 127 (docs/decisiones/127-la-roca-no-tapa-la-caja-del-chat.md) */
  var FIJ_GENERICO = /^(no se pudo|no pude|cambio listo|cambio unido|necesito tu respuesta|ya tengo la respuesta|te toca a ti|todav[ií]a no est[aá]|ya est[aá] lo que pediste|fall[oó] la publicaci[oó]n|pedido( en curso)?|pedidos?|tema|temas?|chat( con alma)?|alma|listo|en curso|en trabajo|error|atorado|hecho|ok|nada|esto|este mensaje|sin t[ií]tulo)$/i;
  var FIJ_MOTIVO_HALLAZGO = /^(Qu[eé] pas[oó]|Por qu[eé]|La duda|Motivo|Estado)\s*:\s*(.+)$/i;
  var fijLimpio = function (t, n) { return String(t == null ? "" : t).replace(/\s+/g, " ").replace(/^[\s«"'“]+|[\s»"'”.…]+$/g, "").trim().slice(0, n || 120); };
  var fijado = {
    nombreValido: function (t) {
      t = fijLimpio(t);
      return t.length >= 4 && /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{3,}/.test(t) && !FIJ_GENERICO.test(t);
    },
    valido: function (v) {
      if (!v || !fijado.nombreValido(v.texto)) return false;
      if ((v.tipo || "tema") !== "pedido") return true;
      var m = fijLimpio(v.motivo, 200); return m.length >= 8 && /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{3,}/.test(m) && !FIJ_GENERICO.test(m) && m.toLowerCase() !== fijLimpio(v.texto).toLowerCase();
    },
    pedidoDe: function (m) {
      if (!m) return null;
      var p = m.pedido || {}, datos = m.datos || [], c = m.contexto || {}, cara = m.cara || {}, nombre = "", motivo = "";
      if (fijado.nombreValido(p.nombre)) nombre = fijLimpio(p.nombre, 90);
      datos.some(function (x) { var r = /^Pedido\s*:\s*(.+)$/i.exec(String(x || "")); if (r && !nombre && fijado.nombreValido(r[1])) nombre = fijLimpio(r[1], 90); return !!nombre; });
      if (!nombre && fijado.nombreValido(cara.titulo)) nombre = fijLimpio(cara.titulo, 90);
      if (!nombre) { var q = /«([^»]{3,90})»/.exec(String(m.texto || c.pasaba || "")); if (q && fijado.nombreValido(q[1])) nombre = fijLimpio(q[1], 90); }
      motivo = fijLimpio(p.motivo, 200);
      if (!motivo) datos.some(function (x) { var r = FIJ_MOTIVO_HALLAZGO.exec(String(x || "")); if (r) motivo = fijLimpio(r[2], 200); return !!motivo; });
      if (!motivo) motivo = fijLimpio(c.problema || c.pasaba || cara.linea || m.texto, 200);
      var v = { texto: nombre, motivo: motivo, tipo: "pedido", orbita: String(m.orbita || (m.donde && m.donde.t === "orbita" && m.donde.id) || "").slice(0, 90), mensaje: String(m.id || "").slice(0, 120) };
      return fijado.valido(v) ? v : null;
    },
    clave: function (correo) { return "sa_chat_fijado:" + String(correo || "yo").toLowerCase(); },
    claveAuto: function (correo) { return "sa_chat_tema:" + String(correo || "yo").toLowerCase(); },
    leer: function (correo) {
      try { var v = JSON.parse(localStorage.getItem(fijado.clave(correo)) || "null"); if (v && fijado.valido(v)) return v; if (v) localStorage.removeItem(fijado.clave(correo)); } catch (x) {}
      return null;
    },
    /* Devuelve false (y no guarda nada) si no vale: nunca un fijado sin título y motivo. */
    poner: function (correo, v) {
      if (v && !fijado.valido(v)) return false;
      try {
        if (v) localStorage.setItem(fijado.clave(correo), JSON.stringify({ texto: fijLimpio(v.texto, 120), motivo: fijLimpio(v.motivo, 200), tipo: v.tipo || "tema", esfera: v.esfera || "", orbita: String(v.orbita || "").slice(0, 90), mensaje: String(v.mensaje || "").slice(0, 120), t: Date.now() }));
        else localStorage.removeItem(fijado.clave(correo));
      } catch (x) {}
      return true;
    },
    leerAuto: function (correo) {
      try { var v = JSON.parse(localStorage.getItem(fijado.claveAuto(correo)) || "null"); if (v && fijado.nombreValido(v.nombre)) return v; if (v) localStorage.removeItem(fijado.claveAuto(correo)); } catch (x) {}
      return null;
    },
    /* El tema que trajo la respuesta: info = { id, nombre, esfera } o null (sin tema claro). undefined = la respuesta no
       dice nada (otra acción): no cambia. Devuelve true si la barra tiene que repintarse. */
    auto: function (correo, info, ahora) {
      if (info === undefined) return false;
      var antes = fijado.leerAuto(correo), nuevo = fijado.mezclar(antes, info, ahora);
      try { if (nuevo) localStorage.setItem(fijado.claveAuto(correo), JSON.stringify(nuevo)); else localStorage.removeItem(fijado.claveAuto(correo)); } catch (x) {}
      return JSON.stringify(antes) !== JSON.stringify(nuevo);
    },
    /* Lo puro: el tema guardado + el que llegó → lo que se guarda. Mismo tema: conserva si lo escondiste con la «×». */
    mezclar: function (antes, info, ahora) {
      if (!info || !fijado.nombreValido(info.nombre)) return null;   // una letra o una palabra suelta no es un tema
      var v = { id: String(info.id || ""), nombre: String(info.nombre).slice(0, 80), esfera: String(info.esfera || ""), t: ahora || Date.now() };
      if (antes && antes.oculto && antes.id === v.id) v.oculto = 1;
      return v;
    },
    /* Lo puro: qué muestra la barra. Lo fijado a mano gana; si no, el tema de Alma (fresco y no escondido); si no, nada. */
    elegir: function (mano, auto, ahora) {
      if (mano && fijado.valido(mano)) return { texto: mano.texto, motivo: mano.motivo || "", tipo: mano.tipo || "tema", esfera: mano.esfera || "", orbita: mano.orbita || "", mensaje: mano.mensaje || "", mano: true };
      if (auto && fijado.nombreValido(auto.nombre) && !auto.oculto && (ahora || Date.now()) - (Number(auto.t) || 0) < FIJ_AUTO_MS) return { texto: auto.nombre, tipo: "tema", esfera: auto.esfera || "", id: auto.id || "", auto: true };
      return null;
    },
    ver: function (correo) { return fijado.elegir(fijado.leer(correo), fijado.leerAuto(correo)); },
    /* La «×»: quita lo fijado a mano (vuelve el automático) o esconde el automático hasta que cambie el tema. */
    quitar: function (correo) {
      if (fijado.leer(correo)) { fijado.poner(correo, null); return; }
      var a = fijado.leerAuto(correo); if (a) { a.oculto = 1; try { localStorage.setItem(fijado.claveAuto(correo), JSON.stringify(a)); } catch (x) {} }
    },
    /* Pinta la barra (la del inicio .san-fijado y la del panel .sa-chat-fijado tienen .pin, .tx y .x). v: lo de ver().
       El tema de Alma lleva el ícono y el color de su esfera y dice «Esfera · Nombre»; lo fijado a mano, la chincheta. */
    pintar: function (b, v, doc) {
      doc = doc || b.ownerDocument; b.hidden = !v; if (!v) return;
      var z = v.auto ? esfera(v.esfera) : null, pin = b.querySelector(".pin"), tx = b.querySelector(".tx");
      if (pin) {
        if (!pin._chincheta) pin._chincheta = pin.innerHTML;
        pin.innerHTML = z ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + z.i + "</svg>" : pin._chincheta;
        pin.style.background = z ? z.c + "2E" : ""; pin.style.color = z ? z.c3 : "";
      }
      tx.textContent = ""; var sm = doc.createElement("small");
      sm.textContent = v.auto ? (z ? z.n : "Tema") : v.tipo === "pedido" ? "Pedido" : "Tema"; if (z) sm.style.color = z.c3;
      tx.appendChild(sm); tx.appendChild(doc.createTextNode(v.texto));
      /* Un pedido dice qué es, por qué no se pudo (o en qué va) en simple y qué puedes hacer: Reintentar · Ver · Quitar.
         Son span con role=button (la barra ya es un botón); la página decide qué hace cada uno (data-f). */
      var ped = v.tipo === "pedido" && !v.auto, acc = b.querySelector(".fj-acc");
      b.classList.toggle("pedido", ped);
      if (ped) {
        var mo = doc.createElement("span"); mo.className = "fj-mot"; mo.textContent = v.motivo || ""; tx.appendChild(mo);
        if (!acc) { acc = doc.createElement("span"); acc.className = "fj-acc"; b.appendChild(acc); }
        acc.textContent = "";
        [["reintentar", "Reintentar"], ["ver", "Ver"], ["quitar", "Quitar"]].forEach(function (a) {
          var x = doc.createElement("span"); x.className = "fj-b fj-" + a[0]; x.setAttribute("role", "button"); x.setAttribute("tabindex", "0"); x.setAttribute("data-f", a[0]);
          x.setAttribute("aria-label", a[1] + " · " + v.texto); x.textContent = a[1]; acc.appendChild(x);
        });
      } else if (acc) acc.remove();
      b.classList.toggle("auto", !!v.auto);
      b.setAttribute("aria-label", (v.auto ? "Tema de la conversación: " + (z ? z.n + " · " : "") : "Fijado: ") + v.texto);
      b.title = v.auto ? "Alma lo fijó: el tema de esta conversación. Toca para ver solo esa esfera." : ped ? v.texto + ": " + (v.motivo || "") : "Lo fijaste tú. La × lo quita.";
    },
    /* «Fijar este tema»: la esfera y el tema del último mensaje de Alma (su title «Alma · Esfera · tema»), o la esfera filtrada. */
    deHilo: function (hilo, esferaActual) {
      var ult = hilo ? hilo.querySelectorAll(".sa-chat-msg--otro[title]") : [], t = ult.length ? ult[ult.length - 1].title.replace(/^Alma · /, "") : "";
      return { texto: t || esferaActual || "Chat con Alma", tipo: "tema", esfera: t.split(" · ")[0] || esferaActual || "" };
    }
  };
  /* Qué es un archivo elegido: foto, documento o audio (null si no se puede abrir). */
  var tipoAdjunto = function (nombre, type) {
    nombre = String(nombre || ""); type = String(type || "");
    var foto = /^image\//.test(type) || /\.(jpe?g|png|heic|webp)$/i.test(nombre), ext = String((/\.([a-z0-9]+)$/i.exec(nombre) || [])[1] || "").toLowerCase();
    var mime = foto ? "image" : DOC_EXT[ext] || (/^audio\//.test(type) ? type.split(";")[0] : "");
    return mime ? { foto: foto, mime: mime, nombre: nombre || (foto ? "Foto" : "archivo") } : null;
  };
  /* Empieza a subir al ELEGIRLO, mientras escribes (Decisión 195 (docs/decisiones/195-al-instante.md)); con la ✕ antes de
     mandar, ALMA.subidaDescartar({ orbita: r.orbita }) bota esa subida. */
  /* Lee una foto o un archivo y se lo pasa a Alma (ALMA.almaFoto / ALMA.almaArchivo). alFoto(dataUrl) en cuanto la foto
     está achicada. Promesa con { ok, nombre, foto, texto } (texto: lo que Alma recibe) o { ok:false, error }. */
  var leerAdjunto = function (archivo, api, alFoto) {
    return new Promise(function (fin) {
      var t = archivo && tipoAdjunto(archivo.name, archivo.type);
      if (!t) { fin({ ok: false, error: "Ese tipo de archivo no lo puedo abrir. Mándame un PDF, Word, Excel, CSV, una foto o un audio." }); return; }
      if (archivo.size > 8e6) { fin({ ok: false, error: "«" + t.nombre + "» pasa de 8 MB." }); return; }
      if (!(api && (t.foto ? api.almaFoto : api.almaArchivo))) { fin({ ok: false, error: "Aquí no puedo recibir archivos." }); return; }
      var mal = function (e) { fin({ ok: false, nombre: t.nombre, error: e || "No lo pude subir. Intenta de nuevo." }); };
      var r = new FileReader(); r.onerror = function () { mal("No pude leer «" + t.nombre + "»."); };
      if (t.foto) r.onload = function () {
        var im = new Image(); im.onerror = function () { mal("No pude abrir la foto."); };
        im.onload = function () {
          var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); var du = c.toDataURL("image/jpeg", .8);
          if (alFoto) alFoto(du);
          api.almaFoto(du).then(function (j) {
            if (!(j && j.ok)) { mal(j && j.error && j.error !== "foto" ? j.error : ""); return; }
            fin({ ok: true, nombre: "Foto", foto: du, orbita: j.orbita || null, texto: "[Te mando una foto" + (j.drive_id ? " (quedó en el Drive del Hub, drive_id " + j.drive_id + ")" : "") + (j.texto ? ". Lo que se ve: " + j.texto : ", pero no pude describirla") + "]" });
          }, function () { mal(); });
        };
        im.src = r.result;
      };
      else r.onload = function () {
        api.almaArchivo({ data: String(r.result).split(",")[1] || "", mime: t.mime, nombre: t.nombre }).then(function (j) {
          if (!(j && j.ok)) { mal(j && j.error); return; }
          fin({ ok: true, nombre: t.nombre, foto: "", orbita: j.orbita || null, texto: "[Te mando el archivo «" + j.nombre + "» (quedó en el Drive del Hub, drive_id " + j.drive_id + ")" + (j.texto ? ". Lo que dice: " + j.texto : ". " + (j.nota || "")) + "]" });
        }, function () { mal(); });
      };
      r.readAsDataURL(archivo);
    });
  };
  /* El menú «⋯» de la cabecera y la hoja de emojis: abren y cierran con su botón, al tocar afuera o con Escape. */
  var desplegable = function (boton, hoja, alAbrir) {
    var doc = boton.ownerDocument;
    var abrir = function (on) {
      if (on && alAbrir) alAbrir();
      hoja.hidden = !on; boton.setAttribute("aria-expanded", on ? "true" : "false");
      if (on && hoja.getAttribute("role") === "menu") { var p0 = hoja.querySelector("button:not([hidden])"); if (p0) try { p0.focus(); } catch (x) {} }
    };
    boton.addEventListener("click", function (e) { e.stopPropagation(); abrir(hoja.hidden); });
    doc.addEventListener("click", function (e) { if (!hoja.hidden && !hoja.contains(e.target) && !boton.contains(e.target)) abrir(false); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && !hoja.hidden) { abrir(false); try { boton.focus(); } catch (x) {} } });
    return abrir;
  };
  /* Emojis: tocar uno lo pone donde está el cursor del cuadro. */
  var emojis = function (boton, hoja, campo, alPoner) {
    var doc = boton.ownerDocument;
    var abrir = desplegable(boton, hoja, function () {
      if (hoja.firstChild) return;
      EMOJIS.forEach(function (x) { var b = doc.createElement("button"); b.type = "button"; b.textContent = x; b.setAttribute("aria-label", x); hoja.appendChild(b); });
    });
    hoja.addEventListener("click", function (e) {
      var x = e.target.closest && e.target.closest("button"); if (!x) return; e.stopPropagation();
      var a = campo.selectionStart != null ? campo.selectionStart : campo.value.length, z = campo.selectionEnd != null ? campo.selectionEnd : a;
      campo.value = campo.value.slice(0, a) + x.textContent + campo.value.slice(z); abrir(false);
      if (alPoner) alPoner();
      try { campo.focus(); var k = a + x.textContent.length; campo.setSelectionRange(k, k); } catch (y) {}
    });
    return abrir;
  };

  var SAChat = { UI: UI, vigiaSigue: vigiaSigue, esperaLlega: esperaLlega, ESPERA: ESPERA, VIG_SIGUE_RE: VIG_SIGUE_RE, separador: separador, hora: hora, diaClave: diaClave, zona: zona,
    repetido: repetido, fundir: fundir, unirMensajes: unirMensajes, claveEco: claveEco, opciones: opciones, enlaces: enlaces, fotos: fotos, iconoOpcion: iconoOpcion, pintor: pintor, unico: unico, filaEsferas: filaEsferas, ESFERAS: ESFERAS, esfera: esfera, ordenTemas: ordenTemas,
    EMOJIS: EMOJIS, DOC_ACCEPT: DOC_ACCEPT, fijado: fijado, tipoAdjunto: tipoAdjunto, leerAdjunto: leerAdjunto, desplegable: desplegable, emojis: emojis };
  if (typeof module !== "undefined" && module.exports) module.exports = SAChat;
  raiz.SAChat = SAChat;
})(typeof window !== "undefined" ? window : globalThis);
