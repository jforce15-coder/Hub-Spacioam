/* La banda «Tu día» y la Pantalla de reposo del Hub (Juan, 19-nov-2026, #898). NO VA EN EL INICIO desde el 28-nov-2026:
   Juan, con capturas: «el Hub está mostrando 2 pantallas en la pantalla de inicio: una adicional que creaste y la que
   teníamos originalmente. La otoñal es la única que permanece; la otra está buena como lockscreen». El inicio del Hub
   muestra solo el bento de siempre (el «otoñal»: Hoy con su foto, Necesita tu acción, ALMA, Reviews…) y una prueba
   (.github/inicio-instantaneo.js, 5) falla si el inicio vuelve a montar la banda.
   · Pantalla de reposo (Juan, 28-nov-2026, eligió A: «Buenos días, Juan / Tu día» en el lugar del atardecer de antes):
     en el iPad y la computadora (900 × 600 o más), si el inicio queda 3 min sin tocar, la pantalla se cubre con la fecha,
     el saludo y la banda «Tu día». Es para mirar: ninguna tarjeta es botón y cualquier toque, tecla o movimiento la quita
     y deja el inicio como estaba, sin recargar (ese primer toque no abre nada). No sale con Alma abierta, escribiendo,
     con una ventana encima ni con la pestaña escondida; la roca de Alma sigue a mano encima. index.html pide este
     archivo en tiempo ocioso y solo en pantalla ancha (en el teléfono nunca) y llama HubBento.vigilarReposo({ enInicio }).
   · Cargar el archivo no pinta, no pide datos ni arma relojes. Hay dos puertas: HubBento.vigilarReposo(op) (la espera
     de 3 min) y HubBento.montarBanda(dónde, { mirar }) (la banda en un lugar; el reposo la monta con mirar: sin botones).
   · La banda: el atardecer de Alma con las tarjetas de vidrio líquido: la imagen de hoy (con la fecha), Necesita tu sí,
     Tu agenda, Familia, Avisos y Tus áreas. En el teléfono van solo la imagen, Necesita tu sí, Tu agenda y Familia. Lo
     que no llega no se pinta y los demás crecen; sin ningún dato, no hay banda.
   · Montada sin mirar, tocar una tarjeta fresca abre lo suyo: Necesita tu sí, Avisos y Tus áreas en el inicio de Alma;
     Familia, la app de la familia.

   Que se sienta instantáneo (Juan, 27-nov-2026, eligió C; ds/velocidad.md, reglas 2, 7 y 8). Antes, en el teléfono, la
   banda llegaba a los 7,5 s y empujaba ~620 px todo lo de abajo. Ahora:
   · La banda está desde el primer pintado de donde se monte (montarBanda pinta en ese mismo instante).
   · Copia de la última vez (C): lo fresco se guarda en el teléfono (sa_foto:hub:<versión>:<correo>:bento, glosario) y al
     abrir se pinta apenas atenuado, con el destello y «actualizando» en cada tarjeta, hasta que llega lo nuevo (fundido).
     Cada tarjeta guarda su alto para que nada salte. Sin copia (la primera vez), el esqueleto B: la forma del contenido
     con un brillo suave. Ninguna tarjeta de la copia ni del esqueleto es botón: se decide solo con lo fresco.
     Qué se guarda (copiaArmar, lista cerrada; la regla del título vive en js/sa-copia.js, la misma de la app de Alma):
     números, de la agenda solo la hora (el título es texto libre y puede traer un huésped), la familia, los nombres de
     las áreas, y de Pendientes el área y el título SOLO si es un PR; cualquier otro título sale como una raya del
     esqueleto. De Avisos, solo cuántos. Vence a las 24 h y se borra al cerrar sesión (SASesion.borrarCopias).
   · Los datos se piden apenas hay con qué (sin esperar el tic de un reloj), en UNA llamada (acción «inicio»,
     apps-script/inicio.js); si el Apps Script todavía no la tiene, las 3 de siempre, y cada tarjeta se pinta al llegar
     lo suyo (nunca se espera a la más lenta). Otra vez cada 5 min con la pantalla a la vista, con las huellas.
   API: HubBento.vigilarReposo(op) · HubBento.montarBanda(dónde, op) · HubBento.reposo(on) · HubBento.datos() · HubBento.cargar() (pruebas: HubBento._prueba) */
(function (w, d) {
  "use strict";
  if (w.HubBento) return;
  var REPOSO_MS = 180000, DATOS_MS = 300000, COPIA_MS = 864e5, COPIA_V = 1;
  /* Las tarjetas en su orden, de qué dato sale cada una y su etiqueta. Avisos y Tus áreas solo en pantalla ancha. */
  var ORDEN = ["pend", "agenda", "familia", "avisos", "areas"];
  var FUENTE = { pend: "pend", agenda: "areas", familia: "areas", avisos: "noti", areas: "areas" };
  var ETIQ = { pend: "Necesita tu sí", agenda: "Tu agenda", familia: "Familia · hoy", avisos: "Avisos", areas: "Tus áreas" };
  var ANCHO_SOLO = { avisos: 1, areas: 1 };
  /* El único título de un pendiente que se guarda es el de un PR (js/sa-copia.js); sin ese archivo, ninguno. */
  function tituloGuardable(fuente, t) { return (w.SACopia && w.SACopia.titulo(fuente, t)) || ""; }
  var H = { d: { pend: undefined, noti: undefined, areas: undefined }, v: {}, falla: {}, pide: null, t: 0, ultimo: Date.now(), rep: null, repDesde: 0, banda: null, celdas: {}, copia: null, guarda: 0, raiz: null, mirar: false, vigila: null };
  var QUIETO = false; try { QUIETO = w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var ATARDECER = "assets/alma/atardecer-" + (Math.floor(Date.now() / 864e5) % 2 ? "b" : "a") + ".jpg", HOY = "assets/hub-hoy-v2.jpg", INICIO_ALMA = "alma/inicio.html";
  var DESTELLO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.4 4.6 1.6 6.2 7 7.5-5.4 1.3-6.6 2.9-7 9.5-.4-6.6-1.6-8.2-7-9.5 5.4-1.3 6.6-2.9 7-7.5z"/></svg>';

  /* ── Vidrio líquido (glosario): vidrio claro esmerilado sobre el atardecer, con su filo de luz y su borde fino. Los
     mismos valores de alma/inicio.html (.bv-c > .tvb-t) para que el Hub y Alma se vean iguales. La banda no entra con
     animación: está en su lugar desde el primer pintado y no empuja nada. ── */
  var CSS = [
    ".hb{position:relative;margin:0 0 clamp(16px,2.4vh,22px);border-radius:26px;padding:10px;overflow:hidden;background:#B9ABAE url(" + ATARDECER + ") center/cover no-repeat;box-shadow:0 18px 50px -30px rgba(40,30,25,.55);font:500 12px/1.4 Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".hb-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(128px,auto);gap:10px;grid-auto-flow:dense}",
    "@media (min-width:780px){.hb{padding:14px}.hb-g{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(150px,auto);gap:14px}}",
    ".hb-t{position:relative;grid-column:span 2;min-width:0;overflow:hidden;box-sizing:border-box;border-radius:22px;padding:14px 16px;text-align:left;color:#3E3F3F;",
    "background:linear-gradient(150deg,rgba(255,255,255,.9) 0%,rgba(255,253,251,.82) 46%,rgba(255,251,248,.86) 100%);-webkit-backdrop-filter:blur(30px) saturate(185%);backdrop-filter:blur(30px) saturate(185%);",
    "box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 1px 0 0 rgba(255,255,255,.5),inset 0 -1px 0 rgba(255,255,255,.3),inset 0 0 0 1px rgba(255,255,255,.42),0 22px 46px -30px rgba(40,30,25,.55)}",
    ".hb-t::after{content:\"\";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(120% 60% at 0% 0%,rgba(255,255,255,.34),rgba(255,255,255,0) 58%);mix-blend-mode:soft-light}",
    "@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.hb-t{background:rgba(255,253,251,.95)}}",
    "@media (prefers-reduced-transparency:reduce){.hb-t{background:#FFFDFB;-webkit-backdrop-filter:none;backdrop-filter:none}}",
    ".hb-t[role=button]{cursor:pointer;transition:transform .18s cubic-bezier(.22,.61,.36,1)}",
    ".hb-t[role=button]:active{transform:scale(.985)}",
    ".hb-t[role=button]:focus-visible{outline:2px solid #E9826A;outline-offset:2px}",
    ".hb-t.ancha{grid-column:1 / -1}",
    ".hb-foto{padding:0;background:#B9A493;min-height:150px}",
    ".hb-foto::after{background:linear-gradient(150deg,rgba(255,255,255,.18),rgba(255,255,255,0) 40%);mix-blend-mode:normal}",
    ".hb-foto>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
    "@media (min-width:780px){.hb-foto:not(.hb-baja){grid-row:span 2}}",
    "@media (max-width:779px){.hb-t.hb-ancho-solo{display:none}}",
    /* el nombre sobre la foto, con su velo (nunca texto directo sobre la foto) */
    ".hb-pie{position:absolute;left:0;right:0;bottom:0;padding:40px 16px 14px;color:#FFFDFB;background:linear-gradient(to top,rgba(30,22,20,.72),rgba(30,22,20,0))}",
    ".hb-pie b{display:block;font:400 26px/1.05 Valky,'Cormorant Garamond',Georgia,serif;text-wrap:balance}",
    ".hb-pie small{display:block;margin-top:4px;font-size:12px;opacity:.92}",
    ".hb-kf{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-width:0}",
    ".hb-k{display:block;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#6F6867;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".hb-v{display:block;margin-top:3px;font:400 28px/1.05 Valky,'Cormorant Garamond',Georgia,serif;color:#3E3F3F}",
    ".hb-nada{font-size:22px}",
    ".hb-l{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:7px}",
    ".hb-l li{display:flex;align-items:center;gap:8px;min-width:0;font-size:13px;line-height:1.3}",
    ".hb-l li>b{flex:none;font:600 9.5px Montserrat,system-ui,sans-serif;padding:3px 8px;border-radius:999px;background:#ECEAE7;color:#3E3F3F}",
    ".hb-l li>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".hb-l li.mas{color:#6F6867;font-size:11.5px}",
    ".hb-frase{display:block;margin-top:8px;quotes:none;font:italic 400 16px/1.3 Valky,'Cormorant Garamond',Georgia,serif;color:#3E3F3F}",
    ".hb-ar{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}",
    ".hb-ar li{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border-radius:999px;background:rgba(255,255,255,.62);font-size:12px}",
    ".hb-ar li b{font-variant-numeric:tabular-nums}",
    /* ── La espera (Juan eligió C): el esqueleto B (la forma del contenido con un brillo suave) y la copia de la última vez
       apenas atenuada, con el destello y «actualizando». Lo fresco entra con un fundido corto. ── */
    ".hb-esq{display:inline-block;vertical-align:middle;width:100%;height:11px;border-radius:8px;position:relative;overflow:hidden;background:rgba(62,63,63,.075)}",
    ".hb-esq::after{content:\"\";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.75) 50%,rgba(255,255,255,0) 100%);animation:hb-brillo 1.6s cubic-bezier(.45,0,.55,1) infinite}",
    "@keyframes hb-brillo{to{transform:translateX(100%)}}",
    ".hb-v .hb-esq{width:24px;height:24px;vertical-align:-4px}",
    ".hb-l li>b.hb-pe{background:transparent;padding:0}.hb-l li>b.hb-pe .hb-esq{display:block;width:58px;height:17px;border-radius:999px}",
    ".hb-frase .hb-esq{width:46%;height:14px}",
    ".hb-ar li .hb-esq{width:60%}",
    ".hb-copia>:not(.hb-kf):not(.hb-act){opacity:.62;filter:saturate(.7);transition:opacity .32s cubic-bezier(.22,.61,.36,1),filter .32s}",
    ".hb-act{position:absolute;right:14px;top:13px;display:flex;align-items:center;gap:5px;font:500 9.5px/1 Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867}",
    ".hb-act svg{width:11px;height:11px;fill:#E9826A;animation:hb-destello 1.8s ease-in-out infinite}",
    ".hb-act.quieto svg{animation:none;opacity:.55}",
    "@keyframes hb-destello{0%,100%{transform:scale(.75) rotate(0);opacity:.55}50%{transform:scale(1.1) rotate(45deg);opacity:1}}",
    ".hb-llega>:not(.hb-kf){animation:hb-entra .32s cubic-bezier(.22,.61,.36,1) both}",
    "@keyframes hb-entra{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}",
    /* ── Pantalla de reposo (Juan eligió A): la fecha, el saludo y la banda «Tu día» cubren la pantalla, sobre el fondo
       claro del inicio. Debajo del menú de Alma (sa-nav, z 880): la roca sigue a mano. ── */
    ".hb-rep{position:fixed;inset:0;z-index:870;display:flex;box-sizing:border-box;overflow:hidden;background:#FAFAFA;color:#3E3F3F;font:500 12px/1.4 Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;opacity:0;transition:opacity .7s cubic-bezier(.22,.61,.36,1);cursor:default;-webkit-user-select:none;user-select:none}",
    ".hb-rep::before{content:\"\";position:absolute;top:-140px;left:50%;transform:translateX(-50%);width:min(900px,150%);height:300px;border-radius:50%;background:radial-gradient(circle,rgba(233,130,106,.07),rgba(233,130,106,0) 68%);pointer-events:none}",
    ".hb-rep.on{opacity:1}",
    ".hb-rep-in{position:relative;flex:1;min-width:0;max-width:1180px;margin:0 auto;display:flex;flex-direction:column;box-sizing:border-box;padding:max(clamp(24px,4.5vh,46px),calc(env(safe-area-inset-top) + 18px)) clamp(24px,4.5vw,56px) max(24px,calc(env(safe-area-inset-bottom) + 16px))}",
    ".hb-rep-fecha{font-size:10.5px;letter-spacing:.24em;text-transform:uppercase;color:#6F6867;margin-bottom:8px;font-weight:500}",
    ".hb-rep-sal{font:400 clamp(36px,4.6vw,52px)/1.04 Valky,'Cormorant Garamond',Georgia,serif;letter-spacing:-.01em;color:#3E3F3F;margin:0 0 clamp(16px,2.6vh,26px)}",
    ".hb-rep-lugar{flex:1;min-height:0;display:flex}",
    ".hb-rep .hb{flex:1;min-height:0;margin:0;display:flex}",
    /* cada renglón mide lo que trae y lo que sobra se reparte (si falta, crecen parejo hasta donde alcance) */
    ".hb-rep .hb-g{flex:1;min-height:0;grid-auto-rows:minmax(0,auto);align-content:stretch}",
    ".hb-rep .hb-t{min-height:0}",
    ".hb-rep .hb-foto .hb-pie b{font-size:clamp(28px,3vw,38px)}",
    "@media (prefers-reduced-motion:reduce){.hb-rep{transition:none}.hb-t[role=button]{transition:none}.hb-esq::after{animation:none;display:none}.hb-act svg{animation:none}.hb-llega>:not(.hb-kf){animation:none}.hb-copia>*{transition:none}}"
  ].join("");

  function el(tag, cls, txt) { var x = d.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
  function estilo() { if (d.getElementById("hb-css")) return; var s = el("style"); s.id = "hb-css"; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  function boton(c, etiqueta, ir) {
    c.setAttribute("role", "button"); c.tabIndex = 0; if (etiqueta) c.setAttribute("aria-label", etiqueta);
    c.onclick = function (e) { e.stopPropagation(); ir(); };
    c.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ir(); } };
    return c;
  }
  function irA(u) { try { if (w.SANav && w.SANav.ir) { w.SANav.ir(u); return; } } catch (e) {} w.location.href = u; }
  function abrirFuera(u) { try { w.open(u, "_blank", "noopener"); } catch (e) {} }
  function fechaLarga(h) { var dia = DIAS[h.getDay()]; return dia.charAt(0).toUpperCase() + dia.slice(1) + " " + h.getDate() + " de " + MESES[h.getMonth()]; }

  /* ── Copia de la última vez: por persona y versión, vence a las 24 h. El correo sale de la sesión firmada del teléfono
     (la misma que lee js/sa-session.js; este archivo corre antes que él). ── */
  function sesion() {
    try {
      var m = d.cookie.match(/(?:^|; )sa_session=([^;]*)/), t = m ? decodeURIComponent(m[1]) : "";
      if (!t) t = w.localStorage.getItem("sa_session") || "";
      var s = t ? JSON.parse(decodeURIComponent(escape(w.atob(t.replace(/-/g, "+").replace(/_/g, "/"))))) : null;
      return s && s.email && (!s.exp || s.exp > Date.now()) ? s : null;
    } catch (e) { return null; }
  }
  function correo() { var s = sesion(); return s ? String(s.email).toLowerCase() : ""; }
  var PREFIJO = "sa_foto:hub:";
  function copiaClave() { var e = correo(); return e ? PREFIJO + COPIA_V + ":" + e + ":bento" : ""; }
  function copiaLeer() {
    try {
      var k = copiaClave(); if (!k) return null;
      /* la copia de otra persona en este teléfono no se queda */
      Object.keys(w.localStorage).forEach(function (x) { if (/^sa_foto:hub:\d+:.+:bento$/.test(x) && x !== k) w.localStorage.removeItem(x); });
      var c = JSON.parse(w.localStorage.getItem(k) || "null");
      return c && c.v === COPIA_V && c.t && Date.now() - c.t < COPIA_MS && c.d && c.forma ? c : null;
    } catch (e) { return null; }
  }
  /* Lo único que se guarda de cada tarjeta (lista cerrada: nada más puede colarse). vis[k]: la vista fresca, null si la
     tarjeta no va, undefined si su dato no ha llegado (se queda lo de la copia anterior). */
  function copiaArmar(vis, prev, altos, ancho) {
    var c = { v: COPIA_V, t: Date.now(), aw: ancho || 0, forma: [], d: {}, alto: {} };
    var txt = function (x) { return String(x == null ? "" : x).slice(0, 120); }, num = function (x) { return typeof x === "number" && isFinite(x) ? x : 0; };
    ORDEN.forEach(function (k) {
      var vi = vis[k];
      if (vi === undefined) {
        if (prev && prev.d && prev.d[k]) { c.forma.push(k); c.d[k] = prev.d[k]; if (prev.aw === c.aw && prev.alto && prev.alto[k]) c.alto[k] = num(prev.alto[k]); }
        return;
      }
      if (!vi) return;
      var g = null;
      if (k === "pend") g = { n: num(vi.n), filas: (vi.filas || []).slice(0, 4).map(function (f) { return [txt(f[0]), tituloGuardable(f[2], f[1])]; }) };
      else if (k === "avisos") g = { n: num(vi.n) };
      else if (k === "agenda") g = { n: num(vi.n), filas: (vi.filas || []).slice(0, 4).map(function (f) { return [txt(f[0]), ""]; }) };   // solo la hora
      else if (k === "familia") g = { filas: (vi.filas || []).slice(0, 3).map(function (f) { return [txt(f[0]), txt(f[1])]; }), frase: txt(vi.frase) };
      else if (k === "areas") g = { filas: (vi.filas || []).slice(0, 6).map(function (f) { return [txt(f[0]), num(f[1])]; }) };
      if (!g) return;
      c.forma.push(k); c.d[k] = g; if (altos && altos[k]) c.alto[k] = num(altos[k]);
    });
    return c;
  }
  function copiaGuardar() {
    H.guarda = 0;
    var k = copiaClave(); if (!k) return;
    var vis = {}, altos = {};
    ORDEN.forEach(function (x) { vis[x] = vistaFresca(x); var c = H.celdas[x]; if (c && c._modo === "fresco" && c.offsetHeight) altos[x] = c.offsetHeight; });
    var c = copiaArmar(vis, H.copia, altos, anchoHoy());
    try { w.localStorage.setItem(k, JSON.stringify(c)); } catch (e) {}
  }
  function anchoHoy() { return (d.documentElement && d.documentElement.clientWidth) || w.innerWidth || 0; }

  /* ── Las vistas: lo que pinta cada tarjeta, de lo fresco. undefined = su dato no ha llegado; null = no va. ── */
  function vistaFresca(k) {
    var x = H.d[FUENTE[k]]; if (x === undefined) return undefined; if (!x) return null;
    var vida = (H.d.areas && H.d.areas.vida) || {};
    if (k === "pend") {
      var nombre = {}; [].concat((H.d.areas && H.d.areas.areas) || [], x.areas || []).forEach(function (a) { if (a && a.k && a.n) nombre[a.k] = a.n; });
      var at = [].concat(x.atencion || []);
      return { n: at.length, filas: at.map(function (p) { return [nombre[p.area] || "", p.titulo || p.resumen || "", String(p.fuente || "")]; }) };
    }
    if (k === "agenda") {
      if (!vida.agenda || !vida.agenda.eventos) return null;
      var ahora = Date.now(), ev = vida.agenda.eventos.filter(function (e) { var f = Date.parse(e.fin || ""); return !f || f > ahora; });
      return { n: ev.length, filas: ev.map(function (e) { return [(e.dia === "mañana" ? "Mañana" : "Hoy") + (e.h ? " " + e.h : ""), e.t || ""]; }) };
    }
    if (k === "familia") {
      var f = vida.familia; if (!f || !(f.lleva || f.frase || f.finde)) return null;
      var filas = f.finde ? [["Hoy", "Fin de semana en familia"]] : [["Lleva", f.lleva], ["En casa", f.casa], ["Tarde", f.tarde]].filter(function (r) { return r[1]; });
      return { filas: filas, frase: f.frase || "", url: /^https:\/\//.test(String(f.url || "")) ? String(f.url) : "" };
    }
    if (k === "avisos") {
      var nl = [].concat(x.items || x.lista || []);
      return { n: nl.length, filas: nl.map(function (n) { return ["", n.titulo || n.texto || ""]; }) };
    }
    if (k === "areas") {
      var ar = x.areas || []; if (!ar.length) return null;
      return { filas: ar.slice(0, 6).map(function (a) { return [a.n || "", typeof a.proyectos === "number" ? a.proyectos : (a.proyectos || []).length]; }) };
    }
    return null;
  }
  /* La copia vuelta vista: lo que no se guardó (el título de un pendiente que no es PR, el de la agenda, las filas de
     Avisos) sale como raya del esqueleto. */
  function vistaCopia(k, g) {
    if (k === "avisos") { var f = []; for (var i = 0; i < Math.min(g.n || 0, 4); i++) f.push(["", null]); return { n: g.n || 0, filas: f }; }
    var n = typeof g.n === "number" ? g.n : (g.filas || []).length;
    if (k === "pend") return { n: n, filas: (g.filas || []).map(function (r) { return [r[0], r[1] || null]; }) };
    if (k === "agenda") return { n: n, filas: (g.filas || []).map(function (r) { return [r[0], r[1] || null]; }) };
    if (k === "familia") return { filas: g.filas || [], frase: g.frase || "" };
    return { filas: g.filas || [] };
  }
  /* El esqueleto B: la forma de cada tarjeta (las mismas piezas, con rayas en lugar de texto: miden lo mismo). */
  function vistaEsq(k) {
    var filas = function (n, pill) { var f = []; for (var i = 0; i < n; i++) f.push([pill ? null : "", null]); return f; };
    if (k === "pend") return { n: null, filas: filas(3, true) };
    if (k === "agenda") return { n: null, filas: filas(2, true) };
    if (k === "familia") return { filas: filas(3, true), frase: null };
    if (k === "avisos") return { n: null, filas: filas(3, false) };
    return { filas: [[null, null], [null, null], [null, null], [null, null], [null, null], [null, null]] };
  }

  /* ── Las tarjetas. Un texto null es una raya del esqueleto (con el ancho que le toca a su fila). ── */
  function raya(ancho) { var i = el("i", "hb-esq"); i.setAttribute("aria-hidden", "true"); if (ancho) i.style.width = ancho; return i; }
  function texto(tag, cls, t, ancho) { var x = el(tag, cls); if (t === null) x.appendChild(raya(ancho)); else x.textContent = t; return x; }
  function cabeza(k) { var c = el("div", "hb-t"), kf = el("div", "hb-kf"); kf.appendChild(el("small", "hb-k", ETIQ[k])); c.appendChild(kf); if (ANCHO_SOLO[k]) c.classList.add("hb-ancho-solo"); return c; }
  function cartaLista(k, vi, vacio) {
    var c = cabeza(k);
    if (vi.n === 0) { c.appendChild(el("b", "hb-v hb-nada", vacio)); return c; }
    c.appendChild(texto("b", "hb-v", vi.n === null ? null : String(vi.n)));
    var u = el("ul", "hb-l");
    vi.filas.slice(0, 4).forEach(function (f, i) {
      var li = el("li");
      if (f[0] === null) li.appendChild(texto("b", "hb-pe", null)); else if (f[0]) li.appendChild(el("b", "", f[0]));
      li.appendChild(texto("span", "", f[1], (88 - i * 13) + "%")); u.appendChild(li);
    });
    if (vi.n > 4) u.appendChild(el("li", "mas", "y " + (vi.n - 4) + " más"));
    c.appendChild(u); return c;
  }
  function cartaFamilia(vi) {
    var c = cabeza("familia"), u = el("ul", "hb-l");
    vi.filas.forEach(function (f, i) { var li = el("li"); li.appendChild(f[0] === null ? texto("b", "hb-pe", null) : el("b", "", f[0])); li.appendChild(texto("span", "", f[1], (80 - i * 14) + "%")); u.appendChild(li); });
    if (u.children.length) c.appendChild(u);
    if (vi.frase || vi.frase === null) c.appendChild(texto("q", "hb-frase", vi.frase));
    return c;
  }
  function cartaAreas(vi) {
    var c = cabeza("areas"), u = el("ul", "hb-ar");
    vi.filas.forEach(function (f) { var li = el("li"); li.appendChild(texto("span", "", f[0])); if (f[1] !== null) li.appendChild(el("b", "", String(f[1] || 0))); u.appendChild(li); });
    c.appendChild(u); return c;
  }
  function carta(k, vi) {
    if (k === "pend") return cartaLista(k, vi, "Todo al día");
    if (k === "agenda") return cartaLista(k, vi, "Agenda libre");
    if (k === "avisos") return cartaLista(k, vi, "Sin avisos nuevos");
    if (k === "familia") return cartaFamilia(vi);
    return cartaAreas(vi);
  }
  /* Solo lo fresco es botón: con la copia o el esqueleto no se decide nada. */
  function conBoton(k, c, vi) {
    if (k === "pend") return boton(c, "Necesita tu sí: abrir Pendientes", function () { irA(INICIO_ALMA); });
    if (k === "avisos") return boton(c, "Avisos: abrir Notificaciones", function () { irA(INICIO_ALMA); });
    if (k === "areas") return boton(c, "Tus áreas: abrir las esferas de Alma", function () { irA(INICIO_ALMA); });
    if (k === "familia" && vi.url) return boton(c, "Familia hoy: abrir The Gentle Stoic Parent", function () { abrirFuera(vi.url); });
    return c;
  }
  function construir(e) {
    var vi = e.modo === "esq" ? vistaEsq(e.k) : e.vi, c = carta(e.k, vi);
    c.setAttribute("data-hb", e.modo); c._modo = e.modo;
    if (e.modo === "fresco") { if (!H.mirar) conBoton(e.k, c, vi); }   // en el reposo es para mirar: nada es botón
    else if (e.modo === "esq") c.setAttribute("aria-busy", "true");
    else {
      c.classList.add("hb-copia");
      var alto = H.copia && H.copia.aw === anchoHoy() && H.copia.alto ? H.copia.alto[e.k] : 0; if (alto) c.style.minHeight = alto + "px";
      var a = el("span", "hb-act" + (e.falla ? " quieto" : "")); a.setAttribute("role", "status"); a.innerHTML = DESTELLO; a.appendChild(d.createTextNode(e.falla ? "sin conexión" : "actualizando")); c.appendChild(a);
    }
    return c;
  }

  /* Qué va en cada lugar: lo fresco; si no ha llegado, la copia; sin copia, el esqueleto (solo donde la última vez hubo
     tarjeta: la copia también recuerda la forma). */
  function estadoDe(k) {
    var vi = vistaFresca(k);
    if (vi) return { k: k, modo: "fresco", vi: vi };
    if (vi === null) return null;
    var c = H.copia, f = FUENTE[k];
    if (c) return c.d[k] ? { k: k, modo: "copia", vi: vistaCopia(k, c.d[k]), falla: !!H.falla[f] } : null;
    return H.falla[f] ? null : { k: k, modo: "esq" };
  }
  function firma(e) { return (H.mirar ? "m" : "") + e.modo + (e.falla ? "!" : "") + JSON.stringify(e.vi || null); }
  function bandaNueva() {
    var b = el("section", "hb"); b.setAttribute("aria-label", "Tu día");
    var g = el("div", "hb-g"), f = el("div", "hb-t hb-foto"), i = el("img"); i.alt = ""; i.decoding = "async"; i.src = HOY; f.appendChild(i);
    var p = el("div", "hb-pie"); p.appendChild(el("b", "", fechaLarga(new Date()))); p.appendChild(el("small", "", "Spacio AM · hoy")); f.appendChild(p);
    g.appendChild(f); b.appendChild(g); return b;
  }
  /* Cada tarjeta se cambia sola cuando cambia lo suyo; las demás no se tocan (ni su brillo ni su fundido). */
  function pintar() {
    estilo();
    var quiere = []; ORDEN.forEach(function (k) { var e = estadoDe(k); if (e) { e.firma = firma(e); quiere.push(e); } });
    if (!quiere.length) { if (H.banda) { H.banda.remove(); H.banda = null; H.celdas = {}; } enganchar(); return; }
    if (!H.banda) { H.banda = bandaNueva(); H.celdas = {}; }
    var g = H.banda.firstChild, ant = g.firstChild, hayFresco = false;
    quiere.forEach(function (e) {
      var cel = H.celdas[e.k];
      if (!cel || cel._firma !== e.firma) {
        var nueva = construir(e); nueva._firma = e.firma;
        if (e.modo === "fresco" && cel && cel._modo !== "fresco" && !QUIETO) nueva.classList.add("hb-llega");
        if (cel) g.replaceChild(nueva, cel); else g.insertBefore(nueva, ant.nextSibling);
        H.celdas[e.k] = cel = nueva;
      } else if (cel.previousSibling !== ant) g.insertBefore(cel, ant.nextSibling);
      if (e.modo === "fresco") hayFresco = true;
      ant = cel;
    });
    Object.keys(H.celdas).forEach(function (k) { if (!quiere.some(function (e) { return e.k === k; })) { H.celdas[k].remove(); delete H.celdas[k]; } });
    /* la imagen ocupa 2 renglones a la derecha de las 2 primeras; después van de a 2 por renglón: si el último queda cojo, se estira */
    quiere.forEach(function (e, i) { H.celdas[e.k].classList.toggle("ancha", i === quiere.length - 1 && quiere.length > 2 && (quiere.length - 2) % 2 === 1); });
    g.firstChild.classList.toggle("hb-baja", quiere.length < 2);   // con una sola tarjeta la imagen no deja un hueco debajo
    enganchar();
    if (hayFresco && !H.guarda) H.guarda = w.requestAnimationFrame ? w.requestAnimationFrame(copiaGuardar) : setTimeout(copiaGuardar, 16);   // se mide ya pintado
  }
  /* La banda vive donde la montó HubBento.montarBanda(dónde); sin montar, no hay banda. */
  function raiz() { return H.raiz && (H.raiz.isConnected !== false) ? H.raiz : null; }
  function enganchar() {
    var r = raiz(); if (!r) return;
    if (H.banda) { if (H.banda.parentNode !== r) r.appendChild(H.banda); }
    else if (r.firstChild) r.textContent = "";
  }

  /* ── Los datos: apenas hay con qué. Una sola llamada («inicio»); si el Apps Script todavía no la tiene o falla, las 3 de
     siempre, y cada tarjeta se pinta al llegar lo suyo. ── */
  var TRANSITORIO = /^(timeout|red|no_url)$|^HTTP /;
  function llega(k, r, caida) {
    if (r && r.ok && r.igual) { if (H.d[k] === undefined) H.v[k] = ""; H.falla[k] = false; }
    else if (r && r.ok) { H.d[k] = r; H.v[k] = r.v || ""; H.falla[k] = false; }
    else if (caida || !r || TRANSITORIO.test(String(r.error || ""))) H.falla[k] = true;   // sin red: se queda lo que había (o la copia)
    else { H.d[k] = null; H.falla[k] = false; }   // el Hub dice que no (p. ej. no eres el administrador principal): no va
    pintar();
  }
  function sueltas(A) {
    var F = { pend: A.pendientes, noti: A.notificaciones, areas: A.areas };
    return Promise.all(["pend", "noti", "areas"].map(function (k) {
      if (!F[k]) { llega(k, { ok: false, error: "sin función" }); return null; }
      var v = H.d[k] ? H.v[k] : "";
      return Promise.resolve(k === "areas" ? F[k].call(A) : F[k].call(A, v)).then(function (r) { llega(k, r); }, function () { llega(k, null, true); });
    }));
  }
  function cargar() {
    var A = w.ALMA; if (!A || !A.hasApi || !A.hasApi() || H.pide) return H.pide;
    var vh = function (k) { return H.d[k] ? H.v[k] || "" : ""; }, p;
    if (A.inicio) {
      p = Promise.resolve(A.inicio({ areas: "resumen", vp: vh("pend"), vn: vh("noti"), va: vh("areas") })).then(function (r) {
        if (!(r && r.ok && (r.pend || r.noti || r.areas))) return sueltas(A);
        llega("pend", r.pend); llega("noti", r.noti); llega("areas", r.areas);
      }, function () { return sueltas(A); });
    } else p = sueltas(A);
    H.pide = p.then(function () { H.pide = null; H.t = Date.now(); return H.d; }, function () { H.pide = null; H.t = Date.now(); return H.d; });
    return H.pide;
  }

  /* ── Montar la banda en un lugar (en el Hub, solo el reposo lo hace). Pinta ya la copia o el esqueleto, pide los
     datos apenas existe ALMA y, desde ahí, corre el reloj de 5 min. op.mirar: ninguna tarjeta es botón. ── */
  var MONTADA = false, ARMADO = false;
  function armar() {
    if (ARMADO) return; ARMADO = true;
    ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "click"].forEach(function (t) { d.addEventListener(t, uso, { capture: true, passive: t !== "pointerdown" && t !== "click" && t !== "keydown" }); });
    setInterval(tic, 1000);
  }
  function montarBanda(donde, op) {
    if (!donde) return;
    H.raiz = donde; H.mirar = !!(op && op.mirar);
    if (!MONTADA) { MONTADA = true; H.copia = copiaLeer(); }
    armar();
    pintar();
    if (w.ALMA) cargar(); else d.addEventListener("DOMContentLoaded", function () { if (raiz()) cargar(); });
  }

  /* ── Pantalla de reposo: la fecha, el saludo y la banda «Tu día», para mirar ── */
  function ancha() { var W = d.documentElement.clientWidth || w.innerWidth, Hh = (w.visualViewport && w.visualViewport.height) || w.innerHeight; return W >= 900 && Hh >= 600; }
  function puedeReposar() {
    if (!H.vigila || !ancha() || d.visibilityState === "hidden") return false;
    try { if (!H.vigila()) return false; } catch (e) { return false; }   // solo desde el inicio del Hub
    if (d.querySelector("#sa-nav-root .san-ov.on")) return false;   // Alma abierta (llamada o chat)
    var a = d.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return false;
    return !d.querySelector('[aria-modal="true"]');
  }
  /* El saludo y la fecha de Guatemala, como el inicio (index.html); se ponen al día solos mientras se ve. */
  function saludar() {
    if (!H.rep) return;
    var s = sesion() || {}, n = String(s.nombre || "").trim().split(/\s+/).filter(Boolean), nombre = n.slice(0, 2).join(" ") || String(s.email || "").split("@")[0];
    var ahora = new Date(), h = ahora.getHours(), fecha = fechaLarga(ahora);
    try {
      h = +new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Guatemala" }).format(ahora);
      fecha = new Intl.DateTimeFormat("es-GT", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Guatemala" }).format(ahora);
    } catch (e) {}
    var sal = (h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches") + (nombre ? ", " + nombre : "") + ".";
    var f = H.repFecha, b = H.repSal;
    if (f && f.textContent !== fecha) f.textContent = fecha;
    if (b && b.textContent !== sal) b.textContent = sal;
  }
  function reposo(on) {
    if (on && !H.rep) {
      estilo();
      var r = el("div", "hb-rep"), dentro = el("div", "hb-rep-in"), lugar = el("div", "hb-rep-lugar");
      r.setAttribute("role", "dialog"); r.setAttribute("aria-label", "Pantalla de reposo");
      H.repFecha = dentro.appendChild(el("div", "hb-rep-fecha")); H.repSal = dentro.appendChild(el("h1", "hb-rep-sal"));
      dentro.appendChild(lugar);
      r.appendChild(dentro);
      H.rep = r; H.repDesde = Date.now(); saludar();
      if (H.banda) { H.banda.remove(); H.banda = null; H.celdas = {}; }   // la foto se arma otra vez, con la fecha de hoy
      d.body.appendChild(r);
      montarBanda(lugar, { mirar: true });
      if (QUIETO) r.classList.add("on"); else w.requestAnimationFrame(function () { w.requestAnimationFrame(function () { if (H.rep === r) r.classList.add("on"); }); });
    } else if (!on && H.rep) {
      var v = H.rep; H.rep = null; H.raiz = null; v.classList.remove("on");   // sin lugar: no se piden más datos
      setTimeout(function () { v.remove(); }, QUIETO ? 0 : 450);
    }
  }
  /* Cualquier toque, tecla o movimiento cuenta como uso. Con el reposo a la vista, lo quita (y ese toque no abre nada). */
  var TRAGO = 0;
  function uso(e) {
    H.ultimo = Date.now();
    if (e.type === "click" && Date.now() - TRAGO < 700) { e.preventDefault(); e.stopPropagation(); return; }   // el clic del toque que quitó el reposo
    if (!H.rep) return;
    if (e.type === "pointermove" && Date.now() - H.repDesde < 800) return;   // el cursor quieto que el navegador reporta al aparecer
    if (e.type === "pointerdown" || e.type === "click" || e.type === "keydown") { e.preventDefault(); e.stopPropagation(); TRAGO = Date.now(); }
    reposo(false);
  }
  /* La espera de 3 min (index.html la arma en pantalla ancha). op.enInicio: si el inicio del Hub está a la vista. */
  function vigilarReposo(op) {
    H.vigila = (op && typeof op.enInicio === "function") ? op.enInicio : function () { return true; };
    H.ultimo = Date.now();
    armar();
  }

  /* Cada 5 min con la banda a la vista, y el reposo. */
  function tic() {
    var r = raiz();
    var viejo = H.t && Date.now() - H.t > (H.falla.pend || H.falla.noti || H.falla.areas ? 30000 : DATOS_MS);   // sin red: otra vez a los 30 s
    if (r && viejo && d.visibilityState !== "hidden") cargar();
    if (H.rep) { saludar(); if (!ancha()) reposo(false); }
    else if (H.vigila && Date.now() - H.ultimo > REPOSO_MS && puedeReposar()) reposo(true);
  }

  w.HubBento = { vigilarReposo: vigilarReposo, montarBanda: montarBanda, reposo: reposo, datos: function () { return H.d; }, cargar: cargar,
    _poner: function (x) { H.d = { pend: x.pend, noti: x.noti, areas: x.areas }; H.t = Date.now(); pintar(); },
    _prueba: { copiaArmar: copiaArmar, copiaLeer: copiaLeer, copiaClave: copiaClave, vistaFresca: vistaFresca, estadoDe: estadoDe, H: H } };
})(window, document);
