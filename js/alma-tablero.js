/* El Tablero oficial de la app de Alma (docs/specs/tablero-oficial.md, T1 y T2). Juan aprobó el diseño del iPad el 5-dic-2026
   («Así está perfecto», prototipo v9 del «Tablero para iPad», prueba pr:pjmx8u88lr943) y eligió B para el teléfono (la barra
   abajo): este archivo copia los prototipos, no los reinventa (medidas, colores, resortes y acomodos salen de ahí). Es el
   único tablero de la app: reemplaza al reposo del Bento vivo y al Tablero del teléfono (nunca dos tableros vivos).
   · iPad y computadora (toda pantalla de 900 × 600 o más: cabe()): el botón redondo del inicio (#tb-b-tablero), a la
     izquierda a media altura, crece hasta llenar la pantalla con el Motion Insignia (SAMov.crece) y el menú aparece dentro: el
     menú de la izquierda (el del Kindle); la roca, ya chica
     (74 px), baja a su lugar abajo del menú. La tecla T lo abre y lo cierra.
   · Teléfono (lo demás; P3 = B, Juan 5-dic-2026): el mismo botón, redondo y abajo a la izquierda, crece hasta llenar la
     pantalla con el Motion Insignia (SAMov.crece) y el menú aparece dentro: una barra abajo, donde llega el pulgar: la roca chica (46 px) al principio, los iconos que se deslizan de lado y
     «‹ Alma» al final. Los mismos bloques, en el mismo orden, en 2 columnas que se deslizan hacia abajo.
     El menú es el Menú único (SAMenu de js/sa-nav.js; Juan, 11-dic-2026, T6 de specs/2026-12-11-menu-unico): el mismo del
     inicio y del Centro de mando, la elegida con su nombre y las demás solo el icono, con un movimiento al azar en cada
     cambio (también al deslizar el dedo); en el teléfono y en el iPad (antes, la Gota del Tablero en el teléfono y la píldora
     de SAMov.insignia en el iPad). Las pantallas entran con SAMov.pantalla (Decisión 029).
   · La roca: SANav.escena la achica en su lugar y luego viaja (nunca cambia de tamaño al viajar); al cerrar vuelve al
     revés. Sigue siendo la roca: tocarla es hablar con Alma. «‹ Alma», la tecla T o Esc cierran. Pendientes y las hojas
     van encima del Tablero; la conversación y las esferas lo cierran.
   · El Inicio del tablero: el Acomodo del Tablero (ACOMODOS: A · Mezcla, ajustada, de fábrica; B · Dos pisos; C · Páginas;
     se elige en Ajustes del Tablero y se guarda en el aparato). En A, Guatemala y el clima van dentro de Valencia, más
     chicos y más tenues (Juan, 5-dic-2026); en el teléfono, debajo de Valencia, en el mismo bloque.
   · Datos de verdad, nunca de ejemplo: Pendientes, Notificaciones y las áreas con la vida personal (lo que ya trae la
     acción «inicio»; sin conexión, la Copia de la última vez) y la acción «tablero» (apps-script/tableroalma.js: el clima, Hoy en
     Spacio, Casa y Sonando, con las funciones del Kindle; ⏮ ⏯ ⏭ de Sonando usan «musica_control»).
     Lo que todavía no llega dice en una línea qué falta.
   · Las horas en 12 horas (Juan, 5-dic-2026): paletas «05:30» con la palabra del momento y textos «5:30 p. m.». Todas salen
     de la función compartida de las horas (SAHora, js/sa-hora.js, que la página carga en <head>).
   · Estilo Automático: de día vidrio claro (B), de la puesta al amanecer en Valencia vidrio oscuro (A), con fundido lento
     (js/alma-fondo.js: puesta y amanecer). Detrás se ve el fondo de la página (el atardecer de Alma).
   · Liviano (Hub #1367): sombras con tope, sin will-change, lo que no se ve no se pinta (visibility) y un solo bucle de
     animación, que corre solo mientras algo se mueve (bucle(), más abajo).
   API: AlmaTablero.iniciar({ raiz, datos, hub, abrir, imagen }) · abrir() · cerrar(sinRoca) · abierto() · cabe() ·
        acomodo(k) · ir(p) · pagina(n) · datos() · areas(r) · estado() (pruebas) */
(function (w, d) {
  "use strict";
  if (w.AlmaTablero && w.AlmaTablero.oficial) return;
  var ZV = "Europe/Madrid", ZG = "America/Guatemala", GAP = 14, COLS = 6;
  var RM = false; try { RM = w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var src = (d.currentScript && d.currentScript.src) || "";
  var T = { cfg: {}, tel: false, raiz: null, el: null, abierto: false, cierra: false, aco: "a", pag: 0, p: "inicio", areas: null,
    clima: null, climaV: "", climaT: 0, tb: { llego: false }, cards: {}, digV: [], digG: [], morf: null, timers: [] };
  try { var a0 = localStorage.getItem("alma_tablero_acomodo"); if (/^[abc]$/.test(a0 || "")) T.aco = a0; } catch (e) {}

  /* ── Las horas (Juan, 5-dic-2026: «siempre formato de 12 horas»): la función compartida, SAHora (js/sa-hora.js) ── */
  function hora() { return w.SAHora; }
  /* «5:30 p. m.» con «p. m.» más chico (como el prototipo) */
  function horaHtml(t) { var m = /^(.*?)(\s| )([ap]\.\s?m\.)$/.exec(String(t || "").replace(/ /g, " ")); return m ? esc(m[1]) + '<small class="tbo-am"> ' + esc(m[3]).replace(" ", "&nbsp;") + "</small>" : esc(t); }
  /* «Domingo 6 de diciembre» (sin hora: SAHora.fecha) */
  function fecha(zona) { var f = String(hora().fecha(Date.now(), zona, { weekday: "long", day: "numeric", month: "long" }) || "").replace(",", ""); return f.charAt(0).toUpperCase() + f.slice(1); }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel, r) { return (r || T.el).querySelector(sel); }
  function $$(sel, r) { return [].slice.call((r || T.el).querySelectorAll(sel)); }
  function cabe() { var W = d.documentElement.clientWidth || w.innerWidth, H = (w.visualViewport && w.visualViewport.height) || w.innerHeight; return W >= 900 && H >= 600; }
  function ov() { return d.querySelector("#sa-nav-root .san-ov"); }
  function despierta() { try { if (w.SANav && SANav.siesta) SANav.siesta({ despertar: true }); } catch (e) {} }

  /* ── Un solo bucle de animación para todo el Tablero: corre solo mientras hay algo moviéndose (la Gota de la barra,
     los números que cuentan) y se apaga solo. Cada tarea devuelve true mientras sigue. ── */
  var TAREAS = [], RAF = 0;
  function tarea(fn) { TAREAS.push(fn); if (!RAF) RAF = requestAnimationFrame(bucle); }
  /* una tarea que pide otra mientras corre el bucle (el Giro que avisa «listo» a la app) no se pierde: entra al cuadro siguiente */
  function bucle(t) { RAF = 0; var ya = TAREAS; TAREAS = []; var siguen = ya.filter(function (f) { try { return f(t) === true; } catch (e) { return false; } }); TAREAS = siguen.concat(TAREAS); if (TAREAS.length && !RAF) RAF = requestAnimationFrame(bucle); }

  /* ── Los iconos del menú (los del Kindle y los del inicio) ── */
  var ICO = {
    inicio: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    libros: '<path d="M4 19V5M8 19V5M12 19V7M15 7l4 12"/>',
    spacio: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M9.5 7h1M13.5 7h1M9.5 11h1M13.5 11h1M9.5 15h1M13.5 15h1"/>',
    casa: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
    musica: '<path d="M9 18V5l10-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="15" r="3"/>',
    cocina: '<path d="M4.5 10h15v5.5a4.5 4.5 0 0 1-4.5 4.5H9a4.5 4.5 0 0 1-4.5-4.5z"/><path d="M2.5 10h19M9.5 6.5c0-1.2.6-2.2 1.6-2.5M13.5 6.5c0-1.2.6-2.2 1.6-2.5"/>',
    lectura: '<path d="M3 6c3-1.5 6-1.5 9 0v13c-3-1.5-6-1.5-9 0zM21 6c-3-1.5-6-1.5-9 0v13c3-1.5 6-1.5 9 0z"/>',
    finanzas: '<path d="M6 18.5v-4M12 18.5v-8M18 18.5V5.5"/>',
    familia: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3 2.2-5 5-5s5 2 5 5M14 20c0-2.4 1.4-4 3-4s3 1.6 3 4"/>',
    enfoque: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    ciudades: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/><circle cx="12" cy="12" r="3.5"/>',
    alice: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    nav: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/>',
    camara: '<path d="M3 8.5a2 2 0 0 1 2-2h2.2l1.6-2.5h6.4l1.6 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.6"/>',
    clubs: '<circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="3.4" r="1.7"/><circle cx="19.4" cy="16.3" r="1.7"/><circle cx="4.6" cy="16.3" r="1.7"/>',
    entretenimiento: '<rect x="3" y="5" width="18" height="13" rx="3"/><path d="M10 9v5l4.2-2.5z"/><path d="M8 21h8"/>',
    chats: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5c-1.3 0-2.5-.3-3.6-.9L4 19.5l1.4-4.6a7.5 7.5 0 1 1 14.6-3.4z"/>',
    salud: '<path d="M12 20s-8-4.6-8-10.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.6C20 15.4 12 20 12 20z"/><path d="M4.6 12.5h3.9l1.5-2.8 2.3 5 1.5-2.2h5.6"/>',
    cuerpo: '<circle cx="12" cy="4.8" r="2.2"/><path d="M6.5 10.2c1.7-.8 3.6-1.2 5.5-1.2s3.8.4 5.5 1.2M9.3 9.5v5.2L8.5 21M14.7 9.5v5.2l.8 6.3M9.3 14.7h5.4"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'
  };
  /* ── EL MENÚ: UNA SOLA TABLA (Juan, 12-dic-2026: «Si estoy en el inicio y pongo Música me aparece un pop-up, nada que ver:
     me debería aparecer toda la pantalla completa… Cuando pongo Casa… el menú ya no es tipo píldora, sino un cuadrado
     redondeado, y cambió la posición de los íconos. Eso está mal. Y tenemos muchas pantallas vacías»).
     Decisión 047 (docs/decisiones/047-menu-una-tabla.md)
     De aquí salen los dos menús: el del inicio (#tb-apps, al lado del botón del Tablero) y el del Tablero (.tbo-tira). Los mismos botones, en el mismo orden, con la misma píldora (SAMenu con vidrio y la
     escala del inicio): menuBotones() los arma para los dos y ninguna pantalla define el suyo. Lo revisa .github/menu-unico.js.
     · APPS: el nombre y qué abre cada opción: { pantalla } del Tablero (pantalla completa, Alma abajo a la izquierda),
       { pagina } (otra página del Hub) o { hace } (algo del inicio). Sin «abre» no sale en el menú: una pantalla vacía no va
       en el menú hasta que tenga contenido (falta: lo que va a tener). solo: «principal» (el administrador principal),
       «app» (dentro de la app de Alma), «camara», «clubs» o «salud» (dentro de una app que lo avisa en su estado: html[data-camara],
       html[data-clubs], html[data-salud]).
     · ORDEN_MENU, por papel del aparato (html[data-aparato]: papelAparato() de alma/inicio.html, Decisión 030): «casa» (el
       iPad y la computadora: Cocina, Música y Lectura; luego Finanzas y el negocio, Libros y lo demás) y «calle» (el
       teléfono: Música y Navegación primero). El Tablero va siempre primero, fuera de la lista.
     · Regla nueva (Juan, 14-dic-2026: «La Cámara debería estar en el menú de navegación a la par de Música»): la Cámara va
       justo después de Música en los dos: casa Cocina · Música · Cámara · Lectura…; calle Música · Cámara · Navegación…
       (donde la app no sabe abrirla, no sale y Música queda junto a lo que sigue). ── */
  var APPS = {
    /* Chats (Juan, 28-dic-2026: «una sección inbox o chat»): lo que espera por él y el chat de cada tema (js/sa-chats.js). Va justo
       después de Navegación en los dos: lo que Juan pidió primero en su menú (12-dic-2026) no se mueve. Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md) */
    chats: { nombre: "Chats", abre: { hace: "chats" }, solo: "principal" },
    cocina: { nombre: "Cocina", abre: { pagina: "cocina.html" } },
    musica: { nombre: "Música", abre: { pantalla: "musica" } },
    lectura: { nombre: "Lectura", abre: { pantalla: "lectura" }, solo: "principal" },
    finanzas: { nombre: "Finanzas", abre: { hace: "finanzas" }, solo: "principal" },
    spacio: { nombre: "Spacio", abre: { pagina: "https://hub.spacioam.com/" } },
    libros: { nombre: "Libros", falta: "Tus libros, como en el Kindle." },
    casa: { nombre: "Casa", abre: { pantalla: "casa" }, solo: "principal" },
    familia: { nombre: "Familia", falta: "Nuestro ritmo y el día de la familia." },
    enfoque: { nombre: "Enfoque", falta: "La Prioridad de hoy." },
    ciudades: { nombre: "Ciudades", falta: "La hora, el clima, el amanecer y el anochecer de Valencia y Guatemala." },
    alice: { nombre: "Traducción", abre: { hace: "alice" }, solo: "app" },
    nav: { nombre: "Navegación", abre: { hace: "nav" }, solo: "app" },
    /* Cámara (Juan, 14-dic-2026: no encontraba la Cámara ni Moments dentro de Alma): la Cámara de la app a pantalla completa
       (alma-app CamaraVista.swift); solo en una app que sabe abrirla (camara en su estado) */
    camara: { nombre: "Cámara", abre: { hace: "camara" }, solo: "camara" },
    /* Clubs › Grupo privado (Juan, 16-dic-2026: «Ahorita desarrollemos»): el módulo Clubs de la app a pantalla completa
       (alma-app Clubs/ClubsVista.swift); solo en una app que sabe abrirlo (clubs en su estado: html[data-clubs]). En el
       teléfono va después de Navegación (Música y Navegación primero); en el iPad y la computadora, al final.
       Decisión 067 (docs/decisiones/067-clubs-grupo-privado.md) */
    clubs: { nombre: "Clubs", abre: { hace: "clubs" }, solo: "clubs" },
    /* Entretenimiento (Juan, 17-dic-2026: «nunca implementamos la pantalla de entretenimiento… sobre todo va a estar disponible
       en móvil, pero es especialmente importante en la versión de iPad»): el bento con el buscador, Xbox, Netflix, Disney+ y
       Moments (ENT, más abajo; con TV en vivo y los que agrega cada quien). En el iPad y la computadora va junto a Música y la Cámara; en el teléfono, después de
       Clubs. Sale en todas partes: en la app cada cuadro lo abre la app; en un navegador, su página. */
    entretenimiento: { nombre: "Entretenimiento", abre: { pantalla: "entretenimiento" } },
    /* Health y Body (Juan, 31-dic-2026: «la opción de Health debe estar abajo en las opciones de navegación… Y al seleccionar
       Health o Body, deberían de aparecer ahí los dos»): la cámara baja del inicio a Health (js/alma-salud-escena.js). Solo en una app
       que sabe hacerlo (saludEnEscena en su estado: html[data-salud]); los datos y la figura son de la app. Después de Navegación y Chats.
       Decisión 263 (docs/decisiones/263-la-camara-baja-a-health.md) */
    salud: { nombre: "Health", abre: { hace: "salud" }, solo: "salud" },
    cuerpo: { nombre: "Body", abre: { hace: "cuerpo" }, solo: "salud" }
  };
  var ORDEN_MENU = {
    casa: ["cocina", "musica", "camara", "lectura", "nav", "chats", "salud", "cuerpo", "entretenimiento", "finanzas", "spacio", "libros", "casa", "familia", "enfoque", "ciudades", "alice", "clubs"],
    calle: ["musica", "camara", "nav", "chats", "salud", "cuerpo", "clubs", "entretenimiento", "alice", "cocina", "finanzas", "spacio", "casa", "libros", "lectura", "familia", "enfoque", "ciudades"]
  };
  /* Las pantallas del Tablero que ya tienen contenido; las demás dicen qué falta (FALTA_P) y no salen en el menú */
  var HECHAS = { inicio: 1, ajustes: 1, casa: 1, musica: 1, lectura: 1, entretenimiento: 1, notas: 1 };
  var FALTA_P = {};
  /* El papel del aparato: el de alma/inicio.html (papelAparato, en html[data-aparato]); sin él, por el tamaño */
  function papel() { var p = d.documentElement.getAttribute("data-aparato"); return p === "casa" || p === "calle" ? p : cabe() ? "casa" : "calle"; }
  function enApp() { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); }
  function esPrincipal() { try { return !!(w.AlmaAreas && AlmaAreas.puede()); } catch (e) { return false; } }
  /* ¿Sale en el menú? Solo si abre algo de verdad y esta persona en este aparato puede abrirlo */
  function sale(k) {
    var a = APPS[k]; if (!a || !a.abre) return false;
    return a.solo === "principal" ? esPrincipal() : a.solo === "app" ? enApp() : a.solo === "camara" || a.solo === "clubs" || a.solo === "salud" ? enApp() && d.documentElement.hasAttribute("data-" + a.solo) : true;
  }
  function ordenMenu() { return (ORDEN_MENU[papel()] || ORDEN_MENU.casa).filter(function (k) { return APPS[k] && APPS[k].abre; }); }
  /* Los botones del menú, los mismos para los dos menús: en el Tablero, primero el suyo (data-p="inicio", «Tablero»); en el
     inicio ese lugar es el botón redondo del Tablero (#tb-b-tablero, que ya está en la página). Luego las apps en su orden. */
  function menuBotones(enTablero) {
    var L = (enTablero ? ["tablero"] : []).concat(ordenMenu());
    return L.map(function (k, i) {
      var b = d.createElement("button"), t = k === "tablero", nom = t ? "Tablero" : APPS[k].nombre;
      b.type = "button"; b.setAttribute("data-app", k); b.setAttribute("aria-label", nom); b.style.setProperty("--i", i);
      if (enTablero) { b.setAttribute("data-p", t ? "inicio" : k); b.setAttribute("data-k", t ? "inicio" : k); }
      b.innerHTML = svg(ICO[t ? "inicio" : k]) + '<span class="sa-menu-nom" aria-hidden="true">' + esc(nom) + "</span>";
      b.hidden = !t && !sale(k);
      return b;
    });
  }
  /* Quién sale (el principal se sabe después de entrar; la app, al cargar): los dos menús a la vez */
  function menuVer() {
    [d.getElementById("tb-apps"), T.el && $(".tbo-tira")].forEach(function (fr) {
      if (!fr) return; var cambio = false;
      [].forEach.call(fr.querySelectorAll("button[data-app]"), function (b) { var k = b.getAttribute("data-app"), h = k !== "tablero" && !sale(k); if (b.hidden !== h) { b.hidden = h; cambio = true; } });
      if (cambio && fr.__saMenu) fr.__saMenu.medir();
    });
  }
  /* Lo que hace cada opción del inicio que no es una pantalla del Tablero */
  var HACE = {
    chats: function () { if (w.SAChats) SAChats.abrir(); },
    finanzas: function () { if (w.AlmaAreas) AlmaAreas.abrir("finanzas"); },
    /* Modo Alice (Juan, 12-dic-2026): con una app que sabe (aliceEnLinea), el inicio se transforma (js/alma-alice.js); si no,
       la app abre su pantalla */
    alice: function () { if (w.AlmaAlice && AlmaAlice.puede()) { AlmaAlice.abrir(); return; } nativa({ accion: "alice" }); },
    nav: function () { if (w.AlmaNavegador) AlmaNavegador(); },
    camara: function () { nativa({ accion: "camara" }); },   // la app pone su Cámara a pantalla completa (alma-app Puente.swift)
    salud: function () { if (w.AlmaSaludEscena) AlmaSaludEscena.ir(1); },   // la cámara baja a Health (js/alma-salud-escena.js)
    cuerpo: function () { if (w.AlmaSaludEscena) AlmaSaludEscena.ir(2); },
    clubs: function () { nativa({ accion: "clubs" }); }   // la app pone Clubs a pantalla completa (alma-app Puente.swift)
  };
  /* Abrir una opción del menú, desde cualquiera de los dos menús o desde un bloque del Tablero. Una pantalla del Tablero se
     abre a pantalla completa con Alma abajo a la izquierda (abrir() y rocaAbajo); nunca una hoja ni un pop-up. desdeMenu: la
     píldora ya se movió (SAMenu). */
  function abrirApp(k, desdeMenu) {
    if (k === "tablero") { if (!T.abierto) abrir(); else ir("inicio", !!desdeMenu); return true; }
    if (!sale(k)) return false;
    var x = APPS[k].abre;
    if (x.pantalla) { var ya = T.abierto; if (!ya) abrir(); if (T.abierto) ir(x.pantalla, ya && !!desdeMenu); return true; }
    if (x.pagina) { w.location.href = x.pagina; return true; }
    if (T.abierto) cerrar();
    if (HACE[x.hace]) HACE[x.hace]();
    return true;
  }

  /* ── Entretenimiento (Juan, 17-dic-2026). Los cuadros del bento: [clave, nombre, línea, ícono, web]. En la app de Alma
     (html[data-entretenimiento]) el cuadro se lo pide a la app (nativa: alma-app EntretenimientoReglas): Xbox abre su pantalla con
     Better xCloud ya puesto y la nueva URL corregida (XboxReglas); Netflix y Disney+ su app (la web no reproduce en el iPhone ni
     en el iPad); Moments, Clubs. En un navegador abre su página. Solo el nombre de cada servicio: nada de sus logos. Nunca se
     piden ni se guardan contraseñas.
     El buscador (Juan, 17-dic-2026: Netflix, Disney+ y «simplemente un buscador… si yo pongo una película, me debería
     de buscar en Disney Plus, en Netflix, en IPTV, en Right Now Media… y abrir directamente la opción para ver esa película»):
     la acción «entretenimiento_buscar» (apps-script/entretenimiento.js) dice en qué servicio está cada título (TMDB con datos de
     JustWatch: se dice abajo) y cada botón abre ese enlace (entIr). RightNow Media, TV en vivo y los que agregó cada quien no
     están en esos datos: van siempre al final.
     TV en vivo (Juan, 26-dic-2026, en lugar de IPTV): ENT_TV, canales gratis con licencia. Tus servicios: lo que la persona
     agrega (nombre y enlace), solo en su cuenta (acción «entretenimiento_mios») y bajo su responsabilidad (ENT_AVISO). ── */
  var ENT = [
    ["xbox", "Xbox", "Juegos en la nube · con Better xCloud", '<path d="M6.5 9.5h11a3.5 3.5 0 0 1 3.4 4.3l-.8 3.3a2 2 0 0 1-3.5.8L15 16H9l-1.6 1.9a2 2 0 0 1-3.5-.8l-.8-3.3a3.5 3.5 0 0 1 3.4-4.3z"/><path d="M8 12v2M7 13h2M16 12.5h.01M17.5 14h.01"/>', "https://www.xbox.com/es-ES/play"],
    ["netflix", "Netflix", "Abre su app", '<rect x="3" y="5" width="18" height="13" rx="2.5"/><path d="M10 9v5l4-2.5z"/>', "https://www.netflix.com/browse"],
    ["disneyplus", "Disney+", "Abre su app", '<rect x="3" y="5" width="18" height="13" rx="2.5"/><path d="M10 9v5l4-2.5z"/>', "https://www.disneyplus.com/home"],
    ["youtube", "YouTube", "Abre su página", '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.5 9.5v5l4-2.5z"/>', "https://www.youtube.com/", "web"],
    ["moments", "Moments", "De tu gente cercana y tus grupos", '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.4"/>', ""]
  ];
  var ENT_BUSCA = { netflix: ["Netflix", "https://www.netflix.com/search?q="], disneyplus: ["Disney+", "https://www.disneyplus.com/search?q="] };
  var ENT_TV = [{ clave: "pluto", nombre: "Pluto TV", url: "https://pluto.tv/" }, { clave: "rtve", nombre: "RTVE Play", url: "https://www.rtve.es/play/" }];
  var ENT_AVISO = "Tú eliges qué agregas y eres responsable de tener derecho a usarlo. Alma no lo revisa ni lo recomienda: solo guarda el nombre y el sitio en tu cuenta, nunca contraseñas.";
  function entFuera(url) { if (/^https:\/\//.test(url)) w.open(url, "_blank", "noopener"); }
  function entChip(x) { return '<button type="button" class="tbo-ent-ir" data-fuera="' + esc(x.url) + '">' + esc(x.nombre) + "</button>"; }
  function entListas() {
    return '<div class="tbo-ent-l"><b>TV en vivo</b><small>Canales gratis; algunos cambian según el país</small><div class="tbo-ent-en">' + ENT_TV.map(entChip).join("") + "</div></div>" +
      '<div class="tbo-ent-l"><b>Tus servicios</b><small>Agrega los que uses; solo los ves tú</small><div class="tbo-ent-en" data-mios></div></div>' +
      '<form class="tbo-ent-mas" autocomplete="off" hidden><label>Nombre<input name="nombre" maxlength="24" required placeholder="Mi servicio"></label>' +
      '<label>Enlace<input name="url" type="text" inputmode="url" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="300" required placeholder="https://…"></label><p>' + ENT_AVISO + "</p>" +
      '<p class="tbo-ent-err" role="alert"></p><div class="tbo-ent-en"><button type="submit" class="tbo-ent-si">Acepto y agrego</button><button type="button" class="tbo-ent-ir" data-cierra>Listo</button></div></form>';
  }
  /* La copia de aquí pinta al instante; el Hub manda al abrir y en cada cambio (como el Dock) */
  function entClave() { var p = null; try { p = w.SASesion && SASesion.perfilRapido ? SASesion.perfilRapido() : null; } catch (e) {} return p && p.email ? "sa_foto:ent_mios:" + p.email : ""; }   // sa_foto: se borra al cerrar sesión (sa-sesion.js, borrarCopias)
  function entMios(l) {
    if (l) { T.mios = l; try { if (entClave()) localStorage.setItem(entClave(), JSON.stringify(l)); } catch (e) {} entMiosPintar(); return l; }
    if (!T.mios) { try { T.mios = JSON.parse(localStorage.getItem(entClave()) || "[]"); } catch (e) {} T.mios = (Array.isArray(T.mios) ? T.mios : []).filter(function (x) { return x && typeof x.nombre === "string" && /^https:\/\//.test(x.url); }).slice(0, 8); }
    return T.mios;
  }
  function entMiosPintar() {
    var c = $("[data-mios]"), f = $(".tbo-ent-mas"); if (!c || !f) return; var ed = !f.hidden;
    c.innerHTML = entMios().map(function (x, i) { return ed ? '<button type="button" class="tbo-ent-ir" data-quita="' + i + '" aria-label="Quitar ' + esc(x.nombre) + '">' + esc(x.nombre) + " ✕</button>" : entChip(x); }).join("") +
      (ed ? "" : '<button type="button" class="tbo-ent-ir tbo-ent-add" data-agrega>' + (entMios().length ? "Cambiar" : "Agregar") + "</button>");
  }
  function entMiosTraer() {
    entMiosPintar(); if (T.miosYa) return; T.miosYa = true;
    hub("entretenimiento_mios").then(function (r) { if (r && r.ok && T.miosYa !== 2) entMios(r.lista); else if (!r || !r.ok) T.miosYa = false; }, function () { T.miosYa = false; });
  }
  /* Guardar: lo que devuelve el Hub (ya limpio) es lo que queda; si no contesta, no cambia nada y se dice */
  function entMiosGuardar(l) {
    var f = $(".tbo-ent-mas"), er = $(".tbo-ent-err", f), n = l.length, b = $(".tbo-ent-si", f); T.miosYa = 2; er.textContent = ""; b.disabled = true;
    return hub("entretenimiento_mios", { lista: l }).then(function (r) {
      b.disabled = false; if (!r || !r.ok) throw 0;
      entMios(r.lista); if (r.lista.length < n) { er.textContent = n > 8 ? "Caben 8 como mucho." : "Ese enlace no sirve: tiene que ser una página, como https://ejemplo.com"; return false; } return true;
    }).catch(function () { b.disabled = false; er.textContent = "No se pudo guardar. Prueba otra vez."; return false; });
  }
  function entToca(e) {
    var b = e.target.closest ? e.target.closest("button") : null, f = $(".tbo-ent-mas"); e.stopPropagation(); if (!b) return;
    if (b.hasAttribute("data-fuera")) entFuera(b.getAttribute("data-fuera"));
    else if (b.hasAttribute("data-agrega")) { f.hidden = false; entMiosPintar(); f.nombre.focus(); }
    else if (b.hasAttribute("data-cierra")) { f.hidden = true; f.reset(); $(".tbo-ent-err", f).textContent = ""; entMiosPintar(); }
    else if (b.hasAttribute("data-quita") && !$(".tbo-ent-si", f).disabled) entMiosGuardar(entMios().filter(function (x, i) { return i !== Number(b.getAttribute("data-quita")); }));
  }
  function entAgrega(e) {
    e.preventDefault(); e.stopPropagation(); var f = e.target, u = f.url.value.trim(); if (!/^[a-z]+:/i.test(u)) u = "https://" + u;
    entMiosGuardar(entMios().concat({ nombre: f.nombre.value.trim(), url: u })).then(function (ok) { if (ok) { f.reset(); f.hidden = true; entMiosPintar(); } });
  }
  function entCuadro(x) {
    var k = x[0], txt = "<div><b>" + esc(x[1]) + "</b><small>" + esc(x[2]) + "</small></div>";
    return '<button type="button" class="tbo-ent-t" data-ent="' + k + '" aria-label="' + esc(x[1]) + '"><span class="ho-f" aria-hidden="true"></span><span class="ho-g" aria-hidden="true"></span>' + svg(x[3]) +
      (k === "xbox" ? "<em>Listo para jugar</em>" : "") + txt + (k === "moments" ? '<span class="tbo-ent-mo" aria-hidden="true"><i></i><i></i><i></i></span>' : "") + "</button>";
  }
  /* El buscador es Alma (Juan, 28-dic-2026: eligió «A · Estantes», con el buscador de la prueba): tocas la roca o el micrófono y le
     dices qué quieres ver (SAPregunta.dictado, el mismo micrófono de «Pregúntame»), o lo escribes. Si nombras un título de los
     estantes, se abre de una vez (AlmaEstantes.busca); si no, se busca en qué servicio está (entretenimiento_buscar). Lo que
     pasa se dice en .tbo-ent-oye, un nodo fijo (aria-live). */
  function entBuscador() {
    return '<form class="tbo-ent-bus" role="search" autocomplete="off"><button type="button" class="tbo-ent-roca" data-oir aria-label="Decirle a Alma qué quieres ver"></button>' +
      '<input type="search" name="q" maxlength="80" enterkeyhint="search" placeholder="Dile a Alma qué ver" aria-label="Buscar con Alma una película o serie">' +
      '<button type="button" class="tbo-ent-mic" data-oir aria-label="Dictar"></button>' +
      '<p class="tbo-ent-oye" aria-live="polite"></p><div class="tbo-ent-res" aria-live="polite"></div></form>';
  }
  function entDice(t) { var o = $(".tbo-ent-oye"); if (!o) return; o.textContent = t || ""; clearTimeout(T.entDiceT); if (t) T.entDiceT = setTimeout(function () { o.textContent = ""; }, 4000); }
  /* Los estantes (js/alma-estantes.js): se cargan solo al abrir Entretenimiento, para no pesar en el inicio. Mientras, el
     esqueleto de .tbo-ent-est guarda su lugar. Lo último que abriste: la copia de la última vez (SACopia.entUlt, solo la clave del
     título; dura 24 h y se borra al cerrar sesión). */
  function entUltClave() { var c = entClave(); return c && w.SACopia ? "sa_foto:alma:2:ent_ult:" + c.split(":ent_mios:")[1] : ""; }
  function entEstOps() {
    return { ir: entIr, fuera: entFuera, dice: entDice,
      lista: entHoloArma,
      ultimo: function () { var f = entUltClave() ? SACopia.leer(entUltClave()) : null; return f && f.datos && f.datos.k || ""; },
      guardar: function (k) { if (entUltClave()) SACopia.guardar(entUltClave(), "entUlt", { k: k }); } };
  }
  function entEstantes() {
    var el = $(".tbo-ent-est"); if (!el) return;
    if (w.AlmaEstantes) { AlmaEstantes.pintar(el, entEstOps()); entPortadas(el); entHoloArma(); return; }
    if (T.entEstCarga) return; T.entEstCarga = 1;
    var s = d.createElement("script"); s.async = true; s.src = src.replace(/alma-tablero\.js.*$/, "alma-estantes.js?v=2026-12-29-holo");
    s.onload = function () { entEstantes(); };
    s.onerror = function () { T.entEstCarga = 0; el.innerHTML = '<p class="tbo-ent-aviso">No pude cargar los estantes. Vuelve a abrir Entretenimiento.</p>'; };
    (d.head || d.documentElement).appendChild(s);
  }
  /* Los carteles de verdad (Juan, 29-dic-2026): los da el Hub (entretenimiento_portadas, TMDB) y se guardan 24 h en el
     aparato (SACopia.entPort; iguales para todos: nada personal). Sin llave o sin red se queda la imagen del video o el dibujo. */
  function entPortadas(el) {
    if (T.entPort) return; T.entPort = 1;
    var k = "sa_foto:alma:2:ent_port", c = w.SACopia ? SACopia.leer(k) : null;
    if (c && c.datos.fotos) { AlmaEstantes.fotos(el, c.datos.fotos); return; }
    hub("entretenimiento_portadas").then(function (r) {
      if (!r || !r.ok || !r.fotos) { T.entPort = 0; return; }
      if (w.SACopia) SACopia.guardar(k, "entPort", r.fotos);
      AlmaEstantes.fotos(el, r.fotos);
    }, function () { T.entPort = 0; });
  }
  /* La lámina holográfica de Entretenimiento (Juan, 29-dic-2026): la de Jam Studio, en cada portada y en «Abrir». Sigue el giro
     del aparato, el dedo o el mouse y, sin nada de eso, se mece sola. Va en el único bucle (tarea), solo mueve transform y solo lo
     que se ve; se para al irte. Con «reducir movimiento» queda quieta. */
  var EH = { vis: [], io: null, dedo: null, tD: 0, x: .2, y: -.1, corre: false, t0: 0 };
  function entHoloArma() {
    var pan = $(".tbo-ent"); if (!pan || RM || !w.IntersectionObserver) return;
    if (!EH.io) {
      EH.io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var i = EH.vis.indexOf(e.target); if (e.isIntersecting && i < 0) EH.vis.push(e.target); else if (!e.isIntersecting && i >= 0) EH.vis.splice(i, 1); });
        entHoloVa();
      });
      var sigue = function (e) { EH.dedo = [e.clientX / w.innerWidth * 2 - 1, e.clientY / w.innerHeight * 2 - 1]; EH.tD = w.performance ? performance.now() : Date.now(); };
      ["pointermove", "pointerdown"].forEach(function (n) { pan.addEventListener(n, sigue, { passive: true }); });
      d.addEventListener("visibilitychange", entHoloVa);
    }
    $$(".ho-f", pan).forEach(function (f, i) { var c = f.parentNode; if (c._ho) return; c._ho = { f: f, g: f.nextSibling, p: (i * 67) % 90, ch: c.classList.contains("ee-cv") }; EH.io.observe(c); });
    entHoloVa();
  }
  function entHoloSi() { return EH.vis.length && T.abierto && T.p === "entretenimiento" && !d.hidden; }
  function entHoloVa() { if (!EH.corre && entHoloSi()) { EH.corre = true; EH.t0 = 0; tarea(entHoloPaso); } }
  function entHoloPaso(now) {
    if (!entHoloSi()) { EH.corre = false; return false; }
    var dt = EH.t0 ? Math.min(.05, (now - EH.t0) / 1000) : 0, t = now / 1000, k = Math.min(1, dt * 4.5); EH.t0 = now;
    var o = EH.dedo && now - EH.tD < 1600 ? EH.dedo : HO.sen && now - HO.tSen < 1500 ? HO.sen : [Math.sin(t * .62) * .85, Math.sin(t * .41 + 1) * .6];
    EH.x += (o[0] - EH.x) * k; EH.y += (o[1] - EH.y) * k;
    EH.vis.forEach(function (c) {
      var h = c._ho;
      h.f.style.transform = h.ch ? "translate3d(" + (EH.x * 22 + (h.p - 45) * .12).toFixed(2) + "%," + (EH.y * 12).toFixed(2) + "%,0)"
        : "translate3d(" + (EH.x * 12).toFixed(2) + "%," + (EH.y * 9).toFixed(2) + "%,0) rotate(" + (h.p + EH.x * 42 + EH.y * 14).toFixed(2) + "deg)";
      h.g.style.transform = "translate3d(" + (EH.x * 34).toFixed(2) + "%,0,0)";
    });
    return true;
  }
  /* Al entrar: Tus servicios y los estantes; al irte, el micrófono se apaga */
  function entVa(si) { if (si) { entMiosTraer(); entEstantes(); } else if (T.entDic) T.entDic.parar(); }
  function entOir(f) {
    if (!w.SAPregunta || !SAPregunta.dictado) { entDice("Aquí no puedo grabar: escríbelo"); try { f.q.focus(); } catch (e) {} return; }
    if (!T.entDic) T.entDic = SAPregunta.dictado({ etiqueta: entDice,
      grabando: function (si) { f.classList.toggle("tbo-oye", si); $$("[data-oir]", f).forEach(function (b) { b.setAttribute("aria-pressed", si ? "true" : "false"); }); if (w.SARecord) SARecord.estado($(".tbo-ent-mic", f), si ? "graba" : "quieto"); },
      texto: function (t) { f.q.value = t; entBuscar(f); } });
    T.entDic.tocar();
  }
  function entAbrir(k) {
    var x = ENT.filter(function (y) { return y[0] === k; })[0]; if (!x) return;
    if (x[5] === "web") { entFuera(x[4]); return; }   // la app no lo conoce (EntretenimientoReglas): su página, o su app por el enlace universal
    if (enApp() && d.documentElement.hasAttribute("data-entretenimiento")) { nativa({ accion: "entretenimiento", servicio: k }); return; }
    if (x[4]) { w.open(x[4], "_blank", "noopener"); return; }
    var c = $('.tbo-ent-t[data-ent="' + k + '"] small');
    if (c) c.textContent = "Se abren en la app de Alma";
  }
  /* un resultado del buscador: el enlace de ese servicio; la app lo abre en su app (solo si es de ese servicio) */
  function entIr(k, url) {
    if (k === "mio") { entFuera(url); return; }
    if (enApp() && d.documentElement.hasAttribute("data-entretenimiento")) { nativa({ accion: "entretenimiento", servicio: k, url: url }); return; }
    if (/^https:\/\//.test(url)) w.open(url, "_blank", "noopener");
  }
  function entBoton(x) {
    return '<button type="button" class="tbo-ent-ir' + (x.url ? "" : " tbo-falta") + '" data-sv="' + esc(x.clave) + '" data-url="' + esc(x.url || "") + '"' + (x.url ? "" : " disabled") + ">" +
      esc(x.nombre) + (x.linea ? "<small>" + esc(x.linea) + "</small>" : "") + "</button>";
  }
  function entDirecto(q) {
    return Object.keys(ENT_BUSCA).map(function (k) { return { clave: k, nombre: ENT_BUSCA[k][0], url: ENT_BUSCA[k][1] + encodeURIComponent(q) }; });
  }
  var ENT_OTROS = [{ clave: "rightnow", nombre: "RightNow Media", url: "https://app.rightnowmedia.org/", linea: "Búscala en su biblioteca" }];
  function entPintar(res, q, r) {
    var h = "", ts = r && r.ok && Array.isArray(r.titulos) ? r.titulos : null;
    if (ts && ts.length) {
      h += ts.slice(0, 5).map(function (t) {
        return '<div class="tbo-ent-r"><p><b>' + esc(t.titulo) + "</b><small>" + esc([t.anio, t.tipo].filter(Boolean).join(" · ")) + "</small></p>" +
          (t.en && t.en.length ? '<div class="tbo-ent-en">' + t.en.map(entBoton).join("") + "</div>" : '<small class="tbo-ent-no">No está en Netflix ni en Disney+</small>') + "</div>";
      }).join("");
    } else {
      h += '<p class="tbo-ent-aviso">' + (r && r.ok === false && r.error ? esc(r.error) : ts ? "No encontré «" + esc(q) + "». Búscala directo:" : "Búscala directo en cada servicio:") + "</p>" +
        '<div class="tbo-ent-en">' + entDirecto(q).map(entBoton).join("") + "</div>";
    }
    h += '<div class="tbo-ent-otros"><span>También</span>' + ENT_OTROS.concat(ENT_TV.concat(entMios()).map(function (x) { return { clave: "mio", nombre: x.nombre, url: x.url, linea: "Ábrelo y búscala ahí" }; })).map(entBoton).join("") + "</div>";
    if (ts) h += '<p class="tbo-ent-fte">Dónde está en ' + esc(r.pais || "ES") + ": datos de JustWatch</p>";
    res.innerHTML = h;
    $$(".tbo-ent-ir", res).forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); entIr(b.getAttribute("data-sv"), b.getAttribute("data-url")); }); });
  }
  function entBuscar(f) {
    var q = String(f.q.value || "").replace(/\s+/g, " ").trim(), res = $(".tbo-ent-res", f); if (!res || q.length < 2) return;
    try { f.q.blur(); } catch (e) {}
    entDice("");   // lo que dijo antes ya no es de esta búsqueda
    if (w.AlmaEstantes) {
      var k = AlmaEstantes.busca(q); if (k) { f.q.value = ""; f.classList.remove("tbo-con"); res.innerHTML = ""; AlmaEstantes.abrir(k, entEstOps()); entEstantes(); return; }
      q = AlmaEstantes.limpia(q) || q; f.q.value = q;
    }
    res.innerHTML = '<p class="tbo-ent-aviso">Buscando «' + esc(q) + "»…</p>"; f.classList.add("tbo-con");
    hub("entretenimiento_buscar", { q: q }).then(function (r) { if (String(f.q.value || "").replace(/\s+/g, " ").trim() === q) entPintar(res, q, r); },
      function () { entPintar(res, q, null); });
  }

  /* ── Música (Juan, 12-dic-2026): Sonando de verdad y las cuatro entradas para hacer música. Lo que ya es página abre la
     página; lo que todavía es prueba abre su prueba directo (SANav.prueba, sin pantallas de por medio). ── */
  /* Modo Director se quitó (Juan, 12-dic-2026: «no lo entendió en lo absoluto… rehazlo o quítalo si sobra»): su idea vive
     dentro de Jam Studio como los comandos de voz y «Alma sigue» (specs/2026-12-13-estudio-loops). */
  /* El orden de lectura (Juan, 14-dic-2026: «abajo 3 bloques: Aprender, Afinar y Jam Studio. Jam Studio debería estar
     highlighted, llamar la atención y hacer una invitación»): Aprender · Afinar · Jam Studio, y Jam Studio es la tarjeta de
     lámina holográfica (musJam, más abajo) con su invitación y «Entrar». */
  var MUS_ENT = [["aprender", "Aprender", "Toca tu piano: la clase te espera si te equivocas. También en la pared.", "Entrar"],
    ["afinar", "Afinar", "Afina la guitarra o el ukelele con el micrófono, o cualquier nota.", "Probar"],
    ["estudio", "Jam Studio", "Crea por capas: personajes, ritmos e instrumentos que se repiten en bucle.", "Entrar", "Toca con otros en vivo."]];
  /* las pruebas de lo que todavía no es página: Aprender · Afinar (pjmxkyvg0h531) */
  var MUS_PRUEBA = { afinar: "pjmxkyvg0h531" };
  var MUS_PORTADA = /^https:\/\/i\.scdn\.co\/image\/[a-f0-9]{16,64}$/;
  function hubUrl(p) { return src ? src.replace(/js\/alma-tablero\.js.*$/, p) : "../" + p; }

  /* ── El acomodo (prototipo v9): cada grupo es una rejilla de 6 columnas; cada bloque mide [ancho, alto] en celdas (2 × 1 si
     no se dice otra cosa) y va en el primer lugar libre de arriba a la izquierda, nunca uno encima de otro.
     En el teléfono (prueba del menú del teléfono, B): los mismos grupos y el mismo orden en 2 columnas; tel: [columnas, alto
     en px] (lo que no se dice ocupa las 2 columnas con su ALTO). El Inicio del tablero se desliza hacia abajo. ── */
  var ACOMODOS = {
    a: { gua: "dentro", grupos: [{ filas: 4, orden: ["valencia", "imagen", "agenda", "necesita", "avisos", "areas", "familia", "sonando", "casa", "spacio"], tam: { valencia: [4, 1], imagen: [2, 2] } }],
      tel: { valencia: [2, 236], casa: [1, 150], spacio: [1, 150] } },
    b: { piso: 30, pisoTel: 40, grupos: [
      { filas: 2, orden: ["valencia", "guate", "familia", "sonando", "casa"], tam: { valencia: [4, 1] } },
      { filas: 2, orden: ["agenda", "necesita", "avisos", "areas", "spacio"], tam: { agenda: [2, 2] } }],
      tel: { familia: [2, 226], casa: [2, 120], spacio: [2, 120] } },
    c: { paginas: true, grupos: [
      { filas: 3, orden: ["valencia", "guate", "casa", "familia", "sonando", "spacio"], tam: { valencia: [4, 2] } },
      { filas: 3, orden: ["imagen", "agenda", "necesita", "avisos", "areas"], tam: { imagen: [2, 3], agenda: [2, 2], areas: [4, 1] } }],
      tel: { familia: [2, 226], casa: [1, 150], spacio: [1, 150] } }
  };
  var ALTO = { valencia: 140, guate: 160, imagen: 260, agenda: 236, necesita: 180, avisos: 156, areas: 170, familia: 160, sonando: 158, casa: 150, spacio: 150 }, GAP_T = 10;
  var BLOQUES = ["valencia", "guate", "imagen", "agenda", "necesita", "avisos", "areas", "familia", "sonando", "casa", "spacio"];
  function region(i, W, H) {
    var a = ACOMODOS[T.aco];
    if (a.paginas) return { x: i * (W + 40), y: 0, w: W, h: H - 28 };
    if (a.piso) { var h = (H - a.piso) / 2; return { x: 0, y: i ? h + a.piso : 0, w: W, h: h }; }
    return { x: 0, y: 0, w: W, h: H };
  }
  function empacar(i, W, H) {
    var g = ACOMODOS[T.aco].grupos[i], R = region(i, W, H), F = g.filas, cw = (R.w - GAP * (COLS - 1)) / COLS, rh = (R.h - GAP * (F - 1)) / F, occ = [], res = {};
    g.orden.forEach(function (k) {
      var t = g.tam[k] || [2, 1], bw = t[0], bh = t[1];
      for (var r = 0; r < 12; r++) for (var c = 0; c <= COLS - bw; c++) {
        var libre = true;
        for (var y = r; y < r + bh && libre; y++) { occ[y] = occ[y] || [0, 0, 0, 0, 0, 0]; for (var x = c; x < c + bw; x++) if (occ[y][x]) { libre = false; break; } }
        if (!libre) continue;
        for (y = r; y < r + bh; y++) for (x = c; x < c + bw; x++) occ[y][x] = 1;
        res[k] = { x: R.x + c * (cw + GAP), y: R.y + r * (rh + GAP), w: bw * cw + (bw - 1) * GAP, h: bh * rh + (bh - 1) * GAP, tam: bw + "x" + bh, g: i };
        return;
      }
    });
    return res;
  }
  /* El teléfono: lo largo ocupa las 2 columnas; lo corto, una, y llena el hueco que deje otro (nunca uno encima de otro).
     En C, la página que no se ve queda a un lado (x); en B, el segundo piso empieza debajo del primero. */
  function empacarTel(i, W, y0) {
    var a = ACOMODOS[T.aco], g = a.grupos[i], x0 = a.paginas ? (i - T.pag) * (W + 40) : 0, cw = (W - GAP_T) / 2, col = [0, 0], huecos = [], res = {};
    g.orden.forEach(function (k) {
      var t = a.tel[k] || [2, ALTO[k] || 150], hh = t[1], c, y;
      if (t[0] === 2) {
        y = Math.max(col[0], col[1]); c = col[0] < col[1] ? 0 : 1;
        if (col[c] < y) huecos.push({ c: c, y: col[c], h: y - col[c] - GAP_T });
        col[0] = col[1] = y + hh + GAP_T; res[k] = { x: x0, y: y0 + y, w: W, h: hh, tam: "tf", g: i }; return;
      }
      var hu = huecos.filter(function (u) { return u.h >= hh - .5; })[0];
      if (hu) { huecos.splice(huecos.indexOf(hu), 1); c = hu.c; y = hu.y; }
      else { c = col[0] <= col[1] ? 0 : 1; y = col[c]; col[c] += hh + GAP_T; }
      res[k] = { x: x0 + c * (cw + GAP_T), y: y0 + y, w: cw, h: hh, tam: "th", g: i };
    });
    res._alto = Math.max(col[0], col[1]) - GAP_T; return res;
  }

  /* ── El estilo Automático: vidrio claro (B) de día, oscuro (A) de la puesta al amanecer en Valencia. Sale del Vidrio del
     momento (SAVidrio.momento, js/sa-nav.js: una sola función decide día, noche o básico; Decisión 033): de noche, oscuro;
     de día y en el básico (Kindle, ahorro de energía), claro. Sin js/sa-nav.js, la misma regla de la puesta. ── */
  function estiloAhora(ms) {
    if (w.SAVidrio && SAVidrio.momento) return SAVidrio.momento(ms) === "noche" ? "a" : "b";
    var F = w.AlmaFondo; if (!F || !F.puesta || !F.amanecer) return "b";
    var f = new Date(ms), pu = +F.puesta(f), am = +F.amanecer(f);
    return ms < am || ms >= pu ? "a" : "b";
  }
  function estilo(lento) {
    var k = estiloAhora(Date.now()), h = d.documentElement;
    h.style.setProperty("--tbo-fundido", lento ? "9s" : "0s");
    if (h.getAttribute("data-tbo-estilo") !== k) h.setAttribute("data-tbo-estilo", k);
  }

  /* ── La hoja de estilo (la del prototipo v9; las clases llevan «tbo-» para no chocar con las de la página) ── */
  var CSS = [
    "@property --tbo-tx{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-sub{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-card{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-card2{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-borde{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-velo{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-rail{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-activo{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-activo-tx{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-flip{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-flip-tx{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-linea{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-sel{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-sel-tx{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-sel-ico{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-rail-brillo{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-crece{syntax:'<color>';inherits:true;initial-value:transparent}",
    ":root{--tbo-c1:#9CC9A4;--tbo-c2:#EBC97C;--tbo-c3:#E9826A;--tbo-c4:#9DB2D6;--tbo-tinta:#1E1C1C;--tbo-blur:26px;",
    "--tbo-tx:#2F2E2E;--tbo-sub:rgba(47,46,46,.6);--tbo-card:rgba(255,252,249,.58);--tbo-card2:rgba(52,50,50,.78);--tbo-borde:rgba(255,255,255,.55);--tbo-velo:rgba(255,250,246,.08);--tbo-rail:rgba(255,252,249,.45);--tbo-activo:rgba(47,46,46,.88);--tbo-activo-tx:#FFFDFB;--tbo-flip:#3E3D3D;--tbo-flip-tx:#FFFDFB;--tbo-linea:rgba(47,46,46,.12);",
    /* estilo Apple (Juan, 10-dic-2026, #1514): la opción elegida en cápsula clara con el icono coral; colores opacos (el filtro «goo» de la gota multiplica el alfa) */
    "--tbo-sel:#FFFFFF;--tbo-sel-tx:#1E1C1C;--tbo-sel-ico:#D9694F;--tbo-rail-brillo:rgba(255,255,255,.7);--tbo-crece:#EFE9E4;",
    "transition:--tbo-tx var(--tbo-fundido,0s) ease,--tbo-sub var(--tbo-fundido,0s) ease,--tbo-card var(--tbo-fundido,0s) ease,--tbo-card2 var(--tbo-fundido,0s) ease,--tbo-borde var(--tbo-fundido,0s) ease,--tbo-velo var(--tbo-fundido,0s) ease,--tbo-rail var(--tbo-fundido,0s) ease,--tbo-activo var(--tbo-fundido,0s) ease,--tbo-activo-tx var(--tbo-fundido,0s) ease,--tbo-flip var(--tbo-fundido,0s) ease,--tbo-flip-tx var(--tbo-fundido,0s) ease,--tbo-linea var(--tbo-fundido,0s) ease,--tbo-sel var(--tbo-fundido,0s) ease,--tbo-sel-tx var(--tbo-fundido,0s) ease,--tbo-sel-ico var(--tbo-fundido,0s) ease,--tbo-rail-brillo var(--tbo-fundido,0s) ease,--tbo-crece var(--tbo-fundido,0s) ease}",
    ":root[data-tbo-estilo=a]{--tbo-tx:#F5F0EB;--tbo-sub:rgba(245,240,235,.62);--tbo-card:rgba(30,27,27,.55);--tbo-card2:rgba(12,11,11,.72);--tbo-borde:rgba(255,255,255,.1);--tbo-velo:rgba(18,14,14,.52);--tbo-rail:rgba(14,13,13,.55);--tbo-activo:rgba(255,255,255,.92);--tbo-activo-tx:#1E1C1C;--tbo-flip:#2B2928;--tbo-flip-tx:#F5F0EB;--tbo-linea:rgba(255,255,255,.14);--tbo-sel:#4A4645;--tbo-sel-tx:#FFFDFB;--tbo-sel-ico:#F2A089;--tbo-rail-brillo:rgba(255,255,255,.16);--tbo-crece:#1F1C1B}",
    /* la capa: dentro de la de la roca, debajo de ella; escondida (sin pintarse) mientras no está abierta */
    ".tbo{position:absolute;inset:0;color:var(--tbo-tx);font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;text-align:left;user-select:none;-webkit-user-select:none;visibility:hidden;opacity:0;pointer-events:none;transition:opacity .6s ease,visibility 0s linear .7s}",
    "html.tbo-on .tbo{visibility:visible;opacity:1;pointer-events:auto;transition:opacity .6s ease,visibility 0s}",
    ".tbo-velo{position:absolute;inset:0;background:var(--tbo-velo)}",
    ".tbo button{font-family:inherit;-webkit-tap-highlight-color:transparent}",
    /* el menú de la izquierda */
    /* El Vidrio del momento (Juan, 11-dic-2026; Decisión 033): el menú lleva el vidrio de html[data-vidrio] (js/sa-nav.js,
       vidrioMomento: de día la Gota con brillo de vidrio, de noche el vidrio oscuro, en el Kindle o con ahorro el vidrio claro
       simple), igual en el iPad y en el teléfono; nunca del ancho. Lo revisa .github/vidrio-momento.js.
       Decisión 033 (docs/decisiones/033-vidrio-del-momento.md) */
    /* El menú del Tablero es la misma píldora del inicio (Decisión 047): el riel solo acomoda la roca (.tbo-hueco), el menú
       (.tbo-tira, SAMenu con vidrio) y «‹ Alma»; no tiene vidrio ni forma propia (antes era un cuadrado redondeado) */
    ".tbo-rail{position:absolute;left:calc(14px + env(safe-area-inset-left,0px));top:calc(14px + env(safe-area-inset-top,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));width:92px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:0;gap:10px;pointer-events:none;transition:opacity .22s ease}",
    ".tbo-rail>*{pointer-events:auto}",
    /* «‹ Alma»: aparte del menú, con el mismo vidrio (como el Centro de mando en el inicio) */
    ".tbo-rail .tbo-volver{flex:none;height:46px;width:auto;min-width:46px;box-sizing:border-box;border:0;border-radius:999px;padding:0 14px 0 10px;display:grid;grid-auto-flow:column;align-items:center;justify-content:center;gap:3px;color:var(--vid-ico,var(--tbo-sub));font:600 11px Montserrat,sans-serif;letter-spacing:-.01em;cursor:pointer;background:var(--vid-barra,var(--tbo-rail));backdrop-filter:var(--vid-filtro,blur(26px) saturate(1.8));-webkit-backdrop-filter:var(--vid-filtro,blur(26px) saturate(1.8));box-shadow:inset 0 0 0 1px var(--vid-luz,var(--tbo-borde)),var(--vid-sombra,0 18px 40px -22px rgba(0,0,0,.4));transition:transform .42s cubic-bezier(.3,1.3,.55,1),background .6s var(--vid-salida,ease)}",
    ".tbo-rail .tbo-volver svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    /* Motion Insignia (Decisión 029): la píldora de la opción elegida es una sola y viaja como gota (SAMov.insignia) */
    /* El Menú único (SAMenu, js/sa-nav.js; T6 de specs/2026-12-11-menu-unico): la tira es el menú; él acomoda los botones y
       mueve la píldora (nada de flex, imán ni máscara: solo si no cabe, se desliza con la orilla desvanecida) */
    ".tbo .tbo-rail .tbo-tira.sa-menu{display:block;flex:0 1 auto;min-width:0;min-height:0;gap:0;padding:0;overflow:visible;scroll-snap-type:none;-webkit-mask-image:none;mask-image:none}",
    /* acostado, la columna queda pegada a la roca, abajo (como la del inicio, que crece desde la esquina de abajo) */
    ".tbo.tbo-lado:not(.tbo-tel) .tbo-rail .tbo-tira.sa-menu{margin-top:auto}",
    ".tbo .tbo-rail .tbo-tira.sa-menu>.sa-menu-op svg{color:inherit}.tbo .tbo-rail .tbo-tira.sa-menu>.sa-menu-op[aria-selected=true] svg{color:var(--vid-ico-on,var(--tbo-sel-ico))}",
    ".tbo .tbo-rail .tbo-tira.sa-menu.sa-menu-larga[data-eje=x]{overflow-x:auto;overflow-y:hidden;-webkit-mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 24px),transparent 100%);mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 24px),transparent 100%)}",
    ".tbo .tbo-rail .tbo-tira.sa-menu.sa-menu-larga[data-eje=y]{overflow-y:auto;overflow-x:hidden;-webkit-mask-image:linear-gradient(0deg,#000 0,#000 calc(100% - 24px),transparent 100%);mask-image:linear-gradient(0deg,#000 0,#000 calc(100% - 24px),transparent 100%)}",
    ".tbo .tbo-rail .tbo-tira.sa-menu>.sa-menu-op{animation:none;background:transparent;transition:color .3s ease;border-radius:22px}",
    ".tbo:not(.tbo-tel) .tbo-rail .tbo-nom{display:block;max-width:none;opacity:1;transform:none;transition:none}",
    ".tbo-rail .tbo-volver:active{transform:scale(.9)}",
    ".tbo-rail .tbo-volver svg{width:17px;height:17px}",
    ".tbo-hueco{flex:none;height:88px;width:100%}",
    ".tbo-tira{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;flex:1 1 auto;min-height:0;width:100%}",
    "html.tbo-morf .tbo-rail{opacity:0;transition:none}",
    ".tbo-rail.tbo-llega button{animation:tbo-izq .5s cubic-bezier(.2,.85,.25,1) both;animation-delay:calc(var(--i,0) * 32ms)}",
    "@keyframes tbo-izq{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}",
    /* las pantallas */
    ".tbo-pantallas{position:absolute;left:calc(120px + env(safe-area-inset-left,0px));top:calc(14px + env(safe-area-inset-top,0px));right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px))}",
    ".tbo-pantalla{position:absolute;inset:0;opacity:0;pointer-events:none;visibility:hidden;transition:opacity .3s ease,visibility 0s linear .3s}",
    ".tbo-pantalla.tbo-on{opacity:1;pointer-events:auto;visibility:visible;transition-delay:0s}",
    "html.tbo-morf .tbo-pantallas{opacity:0}.tbo-pantallas{transition:opacity .5s ease}",
    /* al abrir, lo de adentro se esconde de una vez (la gota de SAMov.crece lo tapa y luego asienta); al cerrar se desvanece */
    "html.tbo-morf:not(.tbo-cierra) .tbo-pantallas{transition:none}",
    /* el bloque: vidrio con sombra de tope fijo (nunca crece: Hub #1367) */
    ".tbo-c{position:absolute;box-sizing:border-box;border-radius:26px;background:var(--tbo-card);backdrop-filter:blur(var(--tbo-blur)) saturate(1.35);-webkit-backdrop-filter:blur(var(--tbo-blur)) saturate(1.35);box-shadow:inset 0 0 0 1px var(--tbo-borde),0 20px 40px -28px rgba(0,0,0,.45);padding:20px 22px;overflow:hidden;min-width:0;min-height:0;container-type:size;cursor:pointer}",
    ".tbo-c.tbo-fuera{visibility:hidden}",
    ".tbo-c.tbo-sin{display:none}",
    ".tbo-t{font:600 11.5px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.18em;text-transform:uppercase;color:var(--tbo-sub)}",
    ".tbo-s{font:500 13px Montserrat,sans-serif;color:var(--tbo-sub)}",
    ".tbo-fila2{display:flex;align-items:center;justify-content:space-between;gap:10px}",
    ".tbo-pill{font:700 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.12em;text-transform:uppercase;padding:5px 9px;border-radius:999px;background:var(--tbo-c1);color:var(--tbo-tinta);white-space:nowrap}",
    ".tbo-falta{margin-top:12px;font:500 14px/1.35 Montserrat,sans-serif;color:var(--tbo-sub)}",
    ".tbo-am{font-size:.72em;font-weight:inherit;letter-spacing:0;opacity:.8}b:has(>.tbo-am){white-space:nowrap}",
    ".tbo-entra .tbo-c{animation:tbo-cae .9s cubic-bezier(.2,.85,.25,1) both;animation-delay:calc(var(--i,0) * 75ms + 120ms)}",
    /* El efecto A del menú (Juan, 11-dic-2026, banco «Efectos: menú y rueda»: A · Se desliza): al elegir una opción, la píldora
       viaja como gota (SAMov.insignia; en el teléfono, la Gota), el icono elegido da un brinco corto y los bloques de la pantalla
       nueva suben uno tras otro (40 ms + 45 ms cada uno). Solo transform y opacidad. Decisión 033 */
    ".tbo-sube .tbo-c{animation:tbo-sube .5s cubic-bezier(.3,1.15,.5,1) both;animation-delay:calc(var(--i,0) * 45ms + 40ms)}",
    "@keyframes tbo-sube{from{opacity:0;transform:translateY(18px) scale(.96)}to{opacity:1;transform:none}}",
    ".tbo-rail button.tbo-brinca svg{animation:tbo-brinca .5s cubic-bezier(.2,.9,.3,1) both}",
    "@keyframes tbo-brinca{0%{transform:scale(.8)}35%{transform:scale(1.12)}60%{transform:scale(.96)}80%{transform:scale(1.02)}100%{transform:none}}",
    /* La X de Alma (banco del vidrio, «Cuándo Alma muestra la X»: B · después de 8 s sin tocar nada): con el Tablero abierto y
       quieto, la cara de la roca cambia sus ojos por una X; tocarla vuelve al inicio. Cualquier toque la quita. */
    ".tbo-x{position:fixed;z-index:20;left:0;top:0;width:46px;height:46px;margin:0;padding:0;border:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#E9826A;-webkit-tap-highlight-color:transparent;" +
      "background:var(--san-esfera,#EFECE8);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .42s cubic-bezier(.16,1,.3,1),visibility 0s linear .42s}",
    ".tbo-x svg{width:44%;height:44%;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;transform:scale(.6) rotate(-20deg);transition:transform .42s cubic-bezier(.16,1,.3,1)}",
    "html.tbo-on .tbo-x.tbo-on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .42s cubic-bezier(.16,1,.3,1),visibility 0s}html.tbo-on .tbo-x.tbo-on svg{transform:none}",
    "@media (prefers-reduced-motion:reduce){.tbo-sube .tbo-c,.tbo-rail button.tbo-brinca svg{animation:none}.tbo-x,.tbo-x svg{transition:none}}",
    "@keyframes tbo-cae{0%{opacity:0;transform:translateY(-46px) scale(.97)}55%{opacity:1;transform:translateY(6px)}78%{transform:translateY(-2px)}100%{opacity:1;transform:none}}",
    /* el reloj de paletas */
    ".tbo-flip{display:flex;gap:10px;align-items:center}",
    ".tbo-dig{position:relative;width:var(--w,98px);height:var(--h,132px);border-radius:12px;background:var(--tbo-flip);color:var(--tbo-flip-tx);font:600 var(--f,104px)/1 Montserrat,sans-serif;perspective:400px;box-shadow:0 10px 18px -10px rgba(0,0,0,.5);font-variant-numeric:tabular-nums}",
    ".tbo-mitad{position:absolute;left:0;right:0;height:50%;overflow:hidden;background:inherit;display:flex;justify-content:center}",
    ".tbo-mitad span{display:block;line-height:var(--h,132px);height:var(--h,132px)}",
    ".tbo-arr{top:0;border-radius:12px 12px 0 0}.tbo-aba{bottom:0;border-radius:0 0 12px 12px}.tbo-aba span{margin-top:calc(var(--h,132px) / -2)}",
    ".tbo-dig::after{content:'';position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:rgba(0,0,0,.45);z-index:3}",
    ".tbo-gira-a{z-index:2;transform-origin:bottom;backface-visibility:hidden;animation:tbo-giraA .32s ease-in both}",
    ".tbo-gira-b{z-index:2;transform-origin:top;backface-visibility:hidden;animation:tbo-giraB .32s .32s ease-out both}",
    "@keyframes tbo-giraA{to{transform:rotateX(-90deg)}}@keyframes tbo-giraB{from{transform:rotateX(90deg)}to{transform:none}}",
    ".tbo-dos{font:600 60px Montserrat,sans-serif;opacity:.55;margin:0 2px}",
    ".tbo-flip.tbo-chico{gap:5px;--w:40px;--h:54px;--f:40px}.tbo-chico .tbo-dig{border-radius:7px}.tbo-chico .tbo-dos{font-size:26px}",
    ".tbo-fecha{font:600 20px Montserrat,sans-serif}",
    /* Valencia según su tamaño */
    ".tbo-val .tbo-flip{margin-top:22px;--w:112px;--h:142px;--f:114px;gap:12px}",
    ".tbo-val[data-tam='2x1'] .tbo-flip{margin-top:12px;--w:56px;--h:76px;--f:60px;gap:6px}.tbo-val[data-tam='2x1'] .tbo-dos{font-size:32px;margin:0}.tbo-val[data-tam='2x1'] .tbo-fecha{font-size:13px}",
    ".tbo-val[data-tam='4x1'] .tbo-flip{margin-top:10px;--w:80px;--h:104px;--f:86px}.tbo-val[data-tam='4x1'] .tbo-dos{font-size:48px}",
    ".tbo-val[data-tam='4x2']{display:flex;flex-direction:column}.tbo-val[data-tam='4x2'] .tbo-flip{margin:auto 0;padding-bottom:20px;--w:128px;--h:168px;--f:136px;gap:14px}.tbo-val[data-tam='4x2'] .tbo-dos{font-size:76px}.tbo-val[data-tam='4x2'] .tbo-fecha{font-size:24px}",
    /* A ajustada (Juan, 5-dic-2026): Guatemala y el clima, secundarios dentro de Valencia */
    ".tbo-val.tbo-conGua{display:flex;flex-direction:column}",
    ".tbo-val.tbo-conGua .tbo-fila2,.tbo-val.tbo-conGua>.tbo-flip{width:66%}.tbo-val.tbo-conGua .tbo-fila2{padding-right:18px;box-sizing:border-box}",
    ".tbo-val.tbo-conGua[data-tam]>.tbo-flip{margin:auto 0 4px;--w:78px;--h:100px;--f:88px;gap:8px}.tbo-val.tbo-conGua[data-tam]>.tbo-flip .tbo-dos{font-size:44px;margin:0}.tbo-val.tbo-conGua[data-tam] .tbo-fecha{font-size:15px}",
    ".tbo-val>.tbo-gua.tbo-dentro{position:absolute;left:auto;right:0;top:0;bottom:0;width:31%;height:auto;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;border-radius:0;border-left:1px solid var(--tbo-linea);padding:20px 20px 16px 18px;display:flex;flex-direction:column;opacity:.82;animation:none;transform:none}",
    ".tbo-gua .tbo-fila2{margin-top:12px;justify-content:flex-start;gap:12px}",
    ".tbo-gua.tbo-dentro .tbo-fila2{margin-top:10px;gap:4px 8px;flex-wrap:wrap}",
    ".tbo-gua.tbo-dentro .tbo-chico{--w:24px;--h:33px;--f:25px;gap:3px}.tbo-gua.tbo-dentro .tbo-chico .tbo-dig{border-radius:5px}.tbo-gua.tbo-dentro .tbo-chico .tbo-dos{font-size:16px}.tbo-gua.tbo-dentro .tbo-fila2 .tbo-s{font-size:12px}",
    ".tbo-clima{display:flex;align-items:center;gap:10px;margin-top:14px}.tbo-clima .tbo-g{font:300 38px Montserrat,sans-serif;letter-spacing:-.02em}.tbo-sol{width:44px;height:44px;flex:none}",
    ".tbo-gua.tbo-dentro .tbo-clima{margin-top:auto;gap:8px}.tbo-gua.tbo-dentro .tbo-clima .tbo-g{font-size:24px}.tbo-gua.tbo-dentro .tbo-sol{width:26px;height:26px}.tbo-gua.tbo-dentro .tbo-clima .tbo-s{font-size:11px;line-height:1.25}",
    ".tbo-gua.tbo-dentro .tbo-falta{margin-top:auto;font-size:12px}",
    /* las listas de los bloques de antes */
    ".tbo-lv{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:7px}",
    ".tbo-lv li{display:flex;align-items:center;gap:10px;min-width:0;font:500 14px/1.3 Montserrat,sans-serif}",
    ".tbo-lv li>b{flex:none;font:700 10.5px Montserrat,sans-serif;padding:4px 9px;border-radius:999px;background:rgba(127,127,127,.18);font-variant-numeric:tabular-nums}",
    ".tbo-lv li>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tbo-av li>b{background:color-mix(in srgb,var(--tbo-c4) 60%,transparent)}",
    /* Sonando, Casa y Hoy en Spacio (la acción «tablero»): el disco quieto (Liviano: nada gira sin fin), los botones redondos */
    ".tbo-son{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;margin-top:10px}.tbo-son>span{min-width:0}",
    ".tbo-disco{width:40px;height:40px;fill:none;stroke:currentColor;stroke-width:1.2;opacity:.75}.tbo-disco circle:first-child{fill:rgba(127,127,127,.16)}",
    ".tbo-son em{display:block;font:500 17px/1.25 var(--letra-alma,Montserrat,sans-serif);font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tbo-son small{display:block;margin-top:3px;font:500 12px Montserrat,sans-serif;color:var(--tbo-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tbo-mbs{display:flex;gap:10px;margin-top:10px}",
    ".tbo-mb{width:38px;height:38px;border-radius:50%;border:0;padding:0;display:grid;place-items:center;background:rgba(127,127,127,.18);color:inherit;cursor:pointer}",
    ".tbo-mb svg{width:18px;height:18px;fill:currentColor;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
    ".tbo-casa li>i{flex:none;width:9px;height:9px;border-radius:50%;background:rgba(127,127,127,.35)}.tbo-casa li.tbo-on>i{background:var(--tbo-c2);box-shadow:0 0 0 3px color-mix(in srgb,var(--tbo-c2) 35%,transparent)}",
    ".tbo-casa li>span small{font-size:11px;color:var(--tbo-sub)}.tbo-casa li>b{order:3}.tbo-casa li.tbo-on>b{background:color-mix(in srgb,var(--tbo-c2) 60%,transparent)}",
    ".tbo-aviso{margin-top:8px;font-size:12px}",
    ".tbo-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.tbo-nums b{display:block;font:300 34px/1 Montserrat,sans-serif;font-variant-numeric:tabular-nums}.tbo-nums small{display:block;margin-top:4px;font:500 11.5px Montserrat,sans-serif;color:var(--tbo-sub)}",
    ".tbo-spl li>b{background:color-mix(in srgb,var(--tbo-c1) 55%,transparent)}.tbo-spf{margin-top:8px;font-size:12px}",
    "@container (max-height:170px){.tbo-casa li:nth-child(n+3),.tbo-spl li:nth-child(n+2){display:none}.tbo-aviso{display:none}.tbo-son{margin-top:6px}.tbo-mbs{margin-top:6px}}",
    "@container (max-height:130px){.tbo-spl,.tbo-spf{display:none}.tbo-casa{margin-top:8px;gap:5px}.tbo-casa li:nth-child(n+3){display:none}}",
    "@container (max-width:240px){.tbo-casa li>b,.tbo-casa li>span small{display:none}.tbo-casa li{font-size:13px}}",
    ".tbo-prox{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center;margin-top:10px}.tbo-prox>span{min-width:0}",
    ".tbo-prox>b{font:400 33px/1 var(--letra-alma,Montserrat,sans-serif);font-variant-numeric:tabular-nums}",
    ".tbo-prox em{display:block;font:500 18px/1.25 var(--letra-alma,Montserrat,sans-serif);font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tbo-prox small{display:block;margin-top:3px;font:500 12px Montserrat,sans-serif;color:var(--tbo-sub)}",
    "@container (max-height:170px){.tbo-agl li:nth-child(n+2){display:none}.tbo-agl{margin-top:8px}.tbo-prox{margin-top:8px}.tbo-fam .tbo-ev{padding:6px 0;font-size:13.5px}}",
    "@container (min-height:300px){.tbo-prox>b{font-size:46px}.tbo-prox em{font-size:23px;white-space:normal}.tbo-prox{margin-top:18px}.tbo-agl{margin-top:18px;gap:10px}}",
    ".tbo-ns{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}",
    ".tbo-ns li{display:flex;align-items:center;gap:7px;min-width:0;transition:opacity .5s}.tbo-ns li>span{flex:1;min-width:0}",
    ".tbo-ns em{display:block;font:500 13.5px/1.2 Montserrat,sans-serif;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tbo-ns small{display:block;font:600 9.5px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:var(--tbo-sub)}",
    ".tbo-ns button{flex:none;height:30px;min-width:40px;padding:0 11px;border-radius:999px;font:700 12px Montserrat,sans-serif;cursor:pointer}",
    ".tbo-si{border:0;background:var(--tbo-tx);color:var(--tbo-card2)}:root:not([data-tbo-estilo=a]) .tbo-si{color:#FFFDFB}",
    ".tbo-ver{border:1px solid rgba(127,127,127,.45);background:transparent;color:inherit}",
    ".tbo-ns li.tbo-hecho{opacity:.45}.tbo-ns li.tbo-hecho button{visibility:hidden}",
    "@container (min-height:190px){.tbo-ns em{white-space:normal}.tbo-ns{gap:10px;margin-top:14px}}",
    "@container (min-height:300px){.tbo-ns{gap:12px;margin-top:16px}.tbo-ns em{font-size:15px}}",
    ".tbo-ar{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:2px 16px}",
    ".tbo-ar li{display:grid;grid-template-columns:9px 1fr auto;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(127,127,127,.16);font:500 13px Montserrat,sans-serif;min-width:0}",
    ".tbo-ar li i{width:9px;height:9px;border-radius:50%;background:var(--e);box-shadow:0 0 0 3px color-mix(in srgb,var(--e) 28%,transparent)}",
    ".tbo-ar li span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tbo-ar li b{font:400 18px/1 var(--letra-alma,Montserrat,sans-serif)}",
    "@container (min-width:520px) and (min-height:190px){.tbo-ar{grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px}.tbo-ar li{grid-template-columns:auto 1fr;gap:12px;padding:12px 14px;border:0;border-radius:18px;background:color-mix(in srgb,var(--e) 55%,transparent);color:var(--tbo-tinta)}.tbo-ar li i{display:none}.tbo-ar li b{font-size:29px;order:-1}.tbo-ar li span{font-size:13px;font-weight:600}}",
    ".tbo-fam .tbo-ev{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;padding:9px 0;border-top:1px solid rgba(127,127,127,.18);font:500 14px Montserrat,sans-serif}.tbo-fam .tbo-ev:first-of-type{border-top:0}.tbo-fam .tbo-ev b{font-weight:600}",
    ".tbo-frase{display:none;quotes:none;margin-top:10px;font:400 17px/1.32 var(--letra-alma,Montserrat,sans-serif);color:var(--tbo-tx)}@container (min-height:190px){.tbo-frase{display:block}}",
    /* la Imagen del día: su nombre sobre un velo, nunca directo sobre la foto */
    ".tbo-c.tbo-imagen{padding:0}",
    ".tbo-foto,.tbo-fondoDia{background:radial-gradient(circle at 50% 57%,#FFE7C2 0 6.5%,rgba(255,231,194,0) 6.8%),radial-gradient(ellipse 60% 40% at 50% 58%,rgba(255,186,140,.7),transparent 70%),linear-gradient(180deg,#F2D4BC 0%,#EBAE8E 36%,#C97C72 58%,#6E5468 59.5%,#4A4258 76%,#2F2C3C 100%);background-size:cover;background-position:center}",
    ".tbo-foto{position:absolute;inset:0}",
    ".tbo-pieFoto{position:absolute;left:0;right:0;bottom:0;padding:48px 20px 18px;color:#FFFDFB;background:linear-gradient(to top,rgba(30,22,20,.74),rgba(30,22,20,0))}",
    ".tbo-pieFoto span{display:block;font:600 10.5px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.2em;text-transform:uppercase;opacity:.85}",
    ".tbo-pieFoto b{display:block;margin-top:4px;font:500 26px/1.08 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}",
    ".tbo-pieFoto small{display:block;margin-top:4px;font:500 12.5px Montserrat,sans-serif;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    /* B · Dos pisos: la Imagen del día de fondo, difuminada, y su nombre entre los pisos */
    ".tbo-fondoDia{position:absolute;inset:-40px;filter:blur(22px) saturate(1.1);opacity:0;visibility:hidden;transition:opacity 1.2s ease,visibility 0s linear 1.2s}",
    ".tbo[data-acomodo=b][data-pantalla=inicio] .tbo-fondoDia{opacity:1;visibility:visible;transition-delay:0s}",
    ".tbo-pieDia{position:absolute;right:6px;display:none;padding:4px 12px;border-radius:999px;background:rgba(20,18,18,.42);color:#F5F0EB;font:500 11.5px Montserrat,sans-serif}",
    ".tbo[data-acomodo=b] .tbo-pieDia{display:block}",
    /* C · Páginas: la pista se desliza y los puntitos abajo */
    ".tbo-pista{position:absolute;inset:0;transition:transform .6s cubic-bezier(.2,.8,.2,1)}",
    ".tbo-ini{overflow:visible}.tbo[data-acomodo=c] .tbo-ini{clip-path:inset(-400px 0 -80px 0)}",
    ".tbo-puntos{position:absolute;left:50%;bottom:0;transform:translateX(-50%);display:none;gap:4px}.tbo[data-acomodo=c] .tbo-puntos{display:flex}",
    ".tbo-puntos button{width:22px;height:22px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}",
    ".tbo-puntos button::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--tbo-tx);opacity:.32;transition:opacity .3s,width .3s}",
    ".tbo-puntos button[aria-selected=true]::before{opacity:.9;width:20px;border-radius:4px}",
    /* Ajustes del Tablero y las pantallas que todavía no llegan */
    ".tbo-pan{position:absolute;inset:0;display:grid;align-content:start;gap:14px}",
    ".tbo-pan .tbo-c{position:relative;cursor:default;container-type:normal}",
    ".tbo-pan h2{margin:6px 0 4px;font:500 30px/1.16 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}",
    ".tbo-aco{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:14px}",
    ".tbo-aco button{border:0;border-radius:18px;padding:16px;text-align:left;background:rgba(127,127,127,.16);color:inherit;cursor:pointer;display:grid;gap:4px;transition:background .3s,color .3s,transform .15s}",
    ".tbo-aco button b{font:600 16px Montserrat,sans-serif}.tbo-aco button small{font:500 12.5px/1.35 Montserrat,sans-serif;opacity:.75}",
    ".tbo-aco button[aria-pressed=true]{background:var(--tbo-activo);color:var(--tbo-activo-tx)}.tbo-aco button:active{transform:scale(.97)}",
    ".tbo-otra{display:grid;place-content:center;text-align:center;min-height:260px;color:var(--tbo-sub)}.tbo-otra b{font:500 30px var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;color:var(--tbo-tx);margin-bottom:6px}",
    /* Casa: los botones de Ajustes → Casa por sala, grandes para el dedo */
    ".tbo-casaP{display:grid;align-content:start;gap:6px}.tbo-casaP h2{margin:6px 0 4px}.tbo-cAj{font:600 12px Montserrat,sans-serif;color:var(--tbo-sub);text-decoration:none;padding:6px 10px;border-radius:999px;background:rgba(127,127,127,.14)}",
    ".tbo-cSalas{display:grid;gap:18px;margin-top:6px}.tbo-cSala h3{margin:0 0 10px;font:600 11.5px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.18em;text-transform:uppercase;color:var(--tbo-sub)}",
    ".tbo-cBtns{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}",
    ".tbo-cBtn{min-height:64px;border:0;border-radius:20px;padding:12px 16px;text-align:left;font:600 15px/1.25 Montserrat,sans-serif;color:var(--tbo-tx);background:rgba(127,127,127,.16);cursor:pointer;transition:transform .15s,background .3s,opacity .3s}",
    ".tbo-cBtn:active{transform:scale(.97)}.tbo-cBtn.tbo-manda{opacity:.55}",
    ".tbo-pantalla[data-p=casa] .tbo-pan{overflow-y:auto}",
    ".tbo-cRes{min-height:20px;font:500 13.5px/1.4 Montserrat,sans-serif;color:var(--tbo-sub)}.tbo-cRes.tbo-mal{color:#B54D36}",
    /* ── El teléfono (Juan, 5-dic-2026: B): la barra abajo, donde llega el pulgar; la roca chica al principio, los iconos que
       se deslizan de lado y «‹ Alma» al final; los bloques en 2 columnas que se deslizan hacia abajo ── */
    /* de pie, el menú queda a la misma altura que el del inicio (bottom de .tb-barra en alma/inicio.html) */
    ".tbo-tel .tbo-rail{left:calc(8px + env(safe-area-inset-left,0px));right:calc(8px + env(safe-area-inset-right,0px));top:auto;bottom:max(18px,calc(env(safe-area-inset-bottom,0px) + 8px));width:auto;height:auto;flex-direction:row;padding:0;gap:8px}",
    ".tbo-tel .tbo-tira{order:1;display:flex;flex-direction:row;flex:1 1 auto;min-width:0;width:auto;height:100%;align-items:center;gap:2px;padding:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;scroll-snap-type:x mandatory;position:relative;-webkit-mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 24px),transparent 100%);mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 24px),transparent 100%)}",
    ".tbo-tel .tbo-tira::-webkit-scrollbar{display:none}",
    ".tbo-gotita{position:absolute;top:34px;left:0;width:12px;height:12px;margin-top:-6px;border-radius:50%;background:var(--tbo-sel);opacity:0}",
    ".tbo-tel .tbo-rail .tbo-volver{order:2;width:50px;min-width:0;height:50px;padding:0;margin:0;font-size:9px;grid-auto-flow:row;gap:1px}.tbo-tel .tbo-rail .tbo-volver svg{width:16px;height:16px}",
    /* la roca va primera en el riel: Alma es el primer ícono de todo menú de navegación. Decisión 048 (docs/decisiones/048-alma-primero-en-el-menu.md) */
    ".tbo-tel .tbo-hueco{order:0;width:46px;height:46px;margin:0}",
    ".tbo-tel .tbo-rail.tbo-llega button{animation-name:tbo-arr}@keyframes tbo-arr{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}",
    ".tbo-tel .tbo-pantallas{left:calc(8px + env(safe-area-inset-left,0px));right:calc(8px + env(safe-area-inset-right,0px));top:calc(12px + env(safe-area-inset-top,0px));bottom:calc(80px + env(safe-area-inset-bottom,0px))}",
    /* ── El Giro (Juan, 11-dic-2026; Decisión 034): de pie la barra abajo, acostado una columna a la izquierda con la roca abajo
       («‹ Alma» arriba). Lo decide disposicion() (alto contra ancho), igual en el teléfono, el iPad y la computadora; en
       pantalla grande el menú es el del iPad (más grande y con nombres). ── */
    ".tbo-tel.tbo-lado .tbo-rail{left:calc(8px + env(safe-area-inset-left,0px));right:auto;top:calc(8px + env(safe-area-inset-top,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));width:64px;height:auto;flex-direction:column-reverse;padding:0}",
    ".tbo-tel.tbo-lado .tbo-rail .tbo-volver{margin-bottom:auto}",
    ".tbo-tel.tbo-lado .tbo-tira{flex-direction:column-reverse;width:100%;height:auto;min-height:0;overflow-x:hidden;overflow-y:auto;scroll-snap-type:none;-webkit-mask-image:linear-gradient(0deg,#000 0,#000 calc(100% - 24px),transparent 100%);mask-image:linear-gradient(0deg,#000 0,#000 calc(100% - 24px),transparent 100%)}",
    ".tbo-tel.tbo-lado .tbo-pantallas{left:calc(80px + env(safe-area-inset-left,0px));top:calc(12px + env(safe-area-inset-top,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px))}",
    ".tbo.tbo-abajo:not(.tbo-tel) .tbo-rail{top:auto;right:calc(14px + env(safe-area-inset-right,0px));bottom:max(18px,calc(env(safe-area-inset-bottom,0px) + 8px));width:auto;height:auto;flex-direction:row;padding:0}",
    ".tbo.tbo-abajo:not(.tbo-tel) .tbo-hueco{order:0;width:74px;height:74px;margin:0}",
    ".tbo.tbo-abajo:not(.tbo-tel) .tbo-tira{order:1;flex-direction:row;width:auto;height:100%;min-width:0}",
    ".tbo.tbo-abajo:not(.tbo-tel) .tbo-rail .tbo-volver{order:2;height:52px;margin:0}",
    ".tbo.tbo-abajo:not(.tbo-tel) .tbo-pantallas{left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(120px + env(safe-area-inset-bottom,0px))}",
    ".tbo.tbo-abajo:not(.tbo-tel) .tbo-rail.tbo-llega button{animation-name:tbo-arr}",
    /* mientras gira: el menú de verdad no se ve (lo dibuja el títere, .tbo-tt) */
    "html.tbo-girando .tbo-rail,html.tbo-inclina .tbo-rail{visibility:hidden}",
    /* lo de adentro ya no se funde al girar: cada bloque viaja a su lugar nuevo (SAMov.flip; Decisión 037) */
    "@keyframes tbo-gira-ve{from{opacity:0}to{opacity:1}}",
    ".tbo-rail.tbo-gira-fin .sa-menu-pil{animation:tbo-gira-ve var(--d-fast,180ms) ease both}",
    ".tbo-tt{position:absolute;inset:0;pointer-events:none;overflow:hidden}",
    ".tbo-tt-barra{position:absolute;left:0;top:0;transform-origin:0 50%;visibility:hidden}",
    ".tbo-tt-i{position:absolute;left:0;top:0;box-sizing:border-box;display:grid;justify-items:center;align-content:center;gap:3px;padding:0;letter-spacing:-.01em;white-space:nowrap;visibility:hidden}",
    ".tbo-tt-i.tbo-tt-gota{display:flex;align-items:center;justify-content:flex-start;gap:7px;padding:0 14px 0 13px;border-radius:22px}.tbo-tt-i b{display:flex}",
    ".tbo-tt-i svg{flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    ".tbo-tel .tbo-pista{overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y;padding-top:6px}.tbo-tel .tbo-pista::-webkit-scrollbar{display:none}",
    ".tbo-tel[data-acomodo=c] .tbo-pista{bottom:28px}.tbo-tel[data-acomodo=c] .tbo-c{transition:left .6s cubic-bezier(.2,.8,.2,1)}",
    ".tbo-relleno{position:absolute;left:0;width:1px;height:1px}",
    ".tbo-tel .tbo-c{border-radius:22px}.tbo-tel .tbo-c:not(.tbo-imagen){padding:15px 16px}",
    ".tbo-tel .tbo-val>.tbo-flip{margin-top:10px;--w:52px;--h:72px;--f:56px;gap:6px}.tbo-tel .tbo-val>.tbo-flip .tbo-dos{font-size:30px;margin:0}.tbo-tel .tbo-fecha{font-size:12.5px}",
    ".tbo-tel .tbo-fila2{flex-wrap:wrap;row-gap:2px}",
    /* A en el teléfono: Guatemala y el clima debajo de Valencia, en el mismo bloque, más chicos y más tenues */
    ".tbo-tel .tbo-val.tbo-conGua .tbo-fila2,.tbo-tel .tbo-val.tbo-conGua>.tbo-flip{width:auto;padding-right:0}",
    ".tbo-tel .tbo-val.tbo-conGua[data-tam]>.tbo-flip{margin:10px 0 0;--w:52px;--h:72px;--f:56px;gap:6px}.tbo-tel .tbo-val.tbo-conGua[data-tam]>.tbo-flip .tbo-dos{font-size:30px}.tbo-tel .tbo-val.tbo-conGua[data-tam] .tbo-fecha{font-size:12.5px}",
    ".tbo-tel .tbo-val>.tbo-gua.tbo-dentro{left:0;right:0;top:auto;bottom:0;width:auto;height:92px;border-left:0;border-top:1px solid var(--tbo-linea);padding:12px 16px;display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto 1fr;column-gap:12px;align-items:center}",
    ".tbo-tel .tbo-gua.tbo-dentro>.tbo-t{grid-column:1}.tbo-tel .tbo-gua.tbo-dentro>.tbo-fila2{grid-column:1;margin-top:6px}",
    ".tbo-tel .tbo-gua.tbo-dentro>.tbo-climaL{grid-column:2;grid-row:1 / 3;justify-self:end;min-width:0}.tbo-tel .tbo-gua.tbo-dentro .tbo-clima{margin-top:0}.tbo-tel .tbo-gua.tbo-dentro .tbo-falta{margin-top:0;text-align:right}",
    ".tbo-tel .tbo-pan h2{font-size:25px}.tbo-tel .tbo-aco{grid-template-columns:1fr}.tbo-tel .tbo-pan{overflow-y:auto}",
    /* ── Música (Juan, 12-dic-2026): a pantalla completa, oscura como la web app de Cocina (alma/cocina.html, .rc) y editorial:
       la portada grande, el título en la letra de Alma, los textos chicos en mayúsculas espaciadas y filetes finos. El fondo negro tapa
       todo el Tablero (no es una ventana encima) y el menú sigue a mano. ── */
    ".tbo-musFondo{position:absolute;inset:0;background:#0B0A09;overflow:hidden;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .45s ease,visibility 0s linear .45s}",
    ".tbo[data-pantalla=musica] .tbo-musFondo,.tbo[data-pantalla=lectura] .tbo-musFondo,.tbo[data-pantalla=entretenimiento] .tbo-musFondo{opacity:1;visibility:visible;transition-delay:0s}",
    ".tbo-musFondo i{position:absolute;left:-6%;top:-14%;width:34vmax;height:34vmax;background:center/cover no-repeat;transform:scale(2.4);transform-origin:0 0;filter:blur(22px) saturate(1.3);opacity:0;transition:opacity 1.2s ease}",
    ".tbo-musFondo i.tbo-on{opacity:.26}.tbo-musFondo b{position:absolute;inset:0;background:radial-gradient(90% 70% at 18% 0,rgba(227,166,92,.16),transparent 60%),linear-gradient(180deg,rgba(11,10,9,.2),#0B0A09 72%)}",
    ".tbo[data-pantalla=musica],.tbo[data-pantalla=lectura],.tbo[data-pantalla=entretenimiento]{--tbo-tx:#F3EEE7;--tbo-sub:rgba(243,238,231,.6);--tbo-rail:rgba(24,21,19,.66);--tbo-borde:rgba(243,238,231,.1);--tbo-activo:rgba(243,238,231,.92);--tbo-activo-tx:#0B0A09}",
    ".tbo-mus{overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;color:#F3EEE7;container-type:inline-size;user-select:text;-webkit-user-select:text}.tbo-mus::-webkit-scrollbar{display:none}",
    /* ── Entretenimiento · Estantes (Juan, 28-dic-2026, eligió «A · Estantes»): el buscador con Alma arriba, los estantes de
       js/alma-estantes.js y abajo «Abrir», el bento de los servicios. ── */
    /* ── Entretenimiento (Juan, 17-dic-2026; banco «Bento de entretenimiento», A · Xbox grande mientras Juan elige): negro mate
       como Música; Xbox en el cuadro grande, Moments abajo a lo ancho. Solo el nombre de cada servicio, sin sus logos. ── */
    ".tbo-ent-b{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(128px,auto);gap:clamp(8px,1.4cqi,14px)}",
    ".tbo-ent-t{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:3px;min-width:0;padding:14px 16px;border:1px solid rgba(243,238,231,.12);border-radius:22px;background:rgba(243,238,231,.06);color:inherit;text-align:left;font:inherit;cursor:pointer;transition:background .2s ease,scale .18s ease}",
    ".tbo-ent-t:active{scale:.98}.tbo-ent-t:hover{background:rgba(243,238,231,.1)}",
    ".tbo-ent-t svg{position:absolute;top:14px;left:16px;width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;opacity:.85}",
    ".tbo-ent-t b{display:block;font:600 clamp(15px,1.9cqi,21px)/1.1 Montserrat,sans-serif}.tbo-ent-t small{display:block;font-size:12px;color:rgba(243,238,231,.6)}",
    ".tbo-ent-t[data-ent=xbox]{grid-column:span 2;grid-row:span 2;background:radial-gradient(120% 90% at 20% 0%,rgba(140,190,120,.26),rgba(243,238,231,.05) 60%)}",
    ".tbo-ent-t[data-ent=xbox] b{font:500 clamp(30px,5.3cqi,63px)/1.02 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}",
    ".tbo-ent-t em{position:absolute;top:14px;right:14px;font:600 10px/1 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.14em;text-transform:uppercase;font-style:normal;padding:5px 9px;border-radius:999px;background:rgba(243,238,231,.14);white-space:nowrap}",
    ".tbo-ent-t[data-ent=netflix]{grid-column:span 2;background:#3A0D10}.tbo-ent-t[data-ent=disneyplus]{background:#0B1E6B}.tbo-ent-t[data-ent=youtube]{background:#B00D13}.tbo-ent-t[data-ent=xbox]{background-color:#0E5A0E}",
    /* El buscador con Alma (Estantes, 28-dic-2026): la roca, el campo y el micrófono en una píldora; grabando, el micrófono se enciende */
    ".tbo-ent-bus{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;padding:6px 7px;border:1px solid rgba(243,238,231,.14);border-radius:32px;background:#1A1816;color:inherit}",
    ".tbo-ent-bus input{min-width:0;border:0;outline:0;background:none;color:inherit;font:500 17px/1.3 Montserrat,sans-serif;min-height:46px;padding:0;-webkit-appearance:none;appearance:none;text-overflow:ellipsis}.tbo-ent-bus input::placeholder{color:inherit;opacity:.6}",
    ".tbo-ent-bus input::-webkit-search-cancel-button{display:none}",
    ".tbo-ent-roca,.tbo-ent-mic{width:48px;height:48px;flex:none;border:0;padding:0;border-radius:50%;display:grid;place-items:center;background:none;color:inherit;cursor:pointer;transition:background .2s ease,color .2s ease}",
    ".tbo-ent-oye{grid-column:1/-1;margin:0 0 2px 16px;font:500 13px/1.35 Montserrat,sans-serif;color:rgba(243,238,231,.78)}.tbo-ent-oye:empty{display:none}",
    /* Los estantes (js/alma-estantes.js): «Seguir viendo» grande y tres filas de portadas que se recorren de lado. Encima
       del dibujo va la imagen de verdad (.ee-foto) y, sobre ella, la lámina holográfica (.ho-f, .ho-g; la mueve entHoloPaso):
       está pintada una vez y solo se mueve con transform. El velo del nombre va encima: el texto siempre se lee. */
    ".ho-f,.ho-g{position:absolute;z-index:1;pointer-events:none;will-change:transform}",
    ".ho-f{left:50%;top:50%;width:260%;aspect-ratio:1;margin:-130% 0 0 -130%;opacity:.24;background:repeating-conic-gradient(#ff9ad5 0deg,#ffe27a 5deg,#a6ffb8 10deg,#8fe3ff 15deg,#b6a2ff 20deg,#ff9ad5 25deg)}",
    ".ee-cv .ho-f{inset:-20% -50%;left:-50%;top:-20%;width:auto;aspect-ratio:auto;margin:0;opacity:.36;background:repeating-linear-gradient(112deg,transparent 0 9%,#ff9ad5 14%,#ffe27a 18%,#a6ffb8 22%,#8fe3ff 26%,#b6a2ff 30%,transparent 35% 44%)}",
    ".ho-g{inset:-10% -50%;background:linear-gradient(112deg,transparent 42%,rgba(255,255,255,.42) 50%,transparent 58%)}",
    ".tbo-ent-t{overflow:hidden;isolation:isolate}.tbo-ent-t>:not(.ho-f):not(.ho-g){z-index:2}.tbo-ent-t>div{position:relative}.tbo-ent-t b,.tbo-ent-t small{text-shadow:0 1px 10px rgba(0,0,0,.6)}",
    ".ee-foto{position:absolute;inset:0;z-index:0;width:100%;height:100%;object-fit:cover;display:block;animation:ee-foto .3s ease both}@keyframes ee-foto{from{opacity:0}}",
    ".ee-cartel .ee-n{display:none}.ee-cre{margin:0;font:500 12px/1.45 Montserrat,sans-serif;color:rgba(243,238,231,.62)}.ee-cre[hidden]{display:none}",
    ".ee-h:empty{display:none}.tbo-ent-est{display:grid;gap:clamp(22px,3.4cqi,38px);min-width:0}.tbo-ent-est>*{min-width:0}",
    ".tbo-ent-h2,.ee-sec h2{margin:0 0 12px;font:500 clamp(20px,2.6cqi,27px)/1.16 var(--letra-alma,Montserrat,sans-serif);letter-spacing:0}",
    ".ee-fila,.tbo-ent-esq{display:grid;grid-auto-flow:column;grid-auto-columns:clamp(138px,19cqi,200px);gap:14px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x proximity;padding:2px 2px 6px;scrollbar-width:none}.ee-fila::-webkit-scrollbar{display:none}",
    ".tbo-ent-esq{overflow:hidden}.tbo-ent-esq i{aspect-ratio:2/3;border-radius:22px;background:rgba(243,238,231,.07)}",
    ".ee-cv,.ee-sigue{position:relative;isolation:isolate;display:block;overflow:hidden;border:0;padding:0;margin:0;border-radius:22px;background:#171514;color:#fff;text-align:left;font:inherit;cursor:pointer;transition:scale .18s ease}",
    ".ee-cv{aspect-ratio:2/3;scroll-snap-align:start}.ee-cv:active,.ee-sigue:active{scale:.98}",
    ".ee-cv::after,.ee-sigue::after{content:\"\";position:absolute;inset:0;z-index:3;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.3)}",
    ".ee-mundo{position:absolute;inset:0;width:100%;height:100%;z-index:0;display:block}",
    ".ee-n{position:absolute;z-index:2;left:0;right:0;bottom:0;padding:46px 14px 13px;font:500 clamp(18px,2.3cqi,23px)/1.08 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;background:linear-gradient(0deg,rgba(0,0,0,.72),transparent);overflow-wrap:anywhere}",
    ".ee-sv{position:absolute;z-index:2;top:11px;left:11px;padding:6px 9px;border-radius:10px;background:rgba(0,0,0,.66);font:600 11px/1 Montserrat,sans-serif;letter-spacing:.02em}.ee-sv.ee-falta{background:rgba(0,0,0,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}",
    ".ee-sigue{width:100%;height:clamp(230px,34cqi,380px)}",
    ".ee-t{position:absolute;z-index:2;left:0;right:0;bottom:0;display:grid;justify-items:start;gap:6px;padding:80px clamp(18px,3cqi,32px) clamp(18px,2.6cqi,26px);background:linear-gradient(0deg,rgba(9,12,22,.88),transparent)}",
    ".ee-t small{font:600 10.5px/1.3 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.2em;text-transform:uppercase;opacity:.85}.ee-t b{font:500 clamp(37px,6.5cqi,76px)/1.02 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.02em}.ee-t span{font-size:15px}",
    ".ee-t em{margin-top:8px;display:inline-flex;align-items:center;min-height:46px;padding:0 22px;border-radius:99px;background:#F5F2EE;color:#0B0A09;font:700 14px/1 Montserrat,sans-serif;font-style:normal}",
    "@media (prefers-reduced-motion:reduce){.ee-cv,.ee-sigue,.tbo-ent-roca,.tbo-ent-mic{transition:none}.ee-foto{animation:none}}",
    ".tbo-ent-res{grid-column:1/-1;display:none;flex-direction:column;gap:10px;padding:4px 10px 6px}.tbo-ent-bus.tbo-con .tbo-ent-res{display:flex}",
    ".tbo-ent-r{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;padding:10px 0;border-top:1px solid rgba(243,238,231,.12)}",
    ".tbo-ent-r p{margin:0;min-width:0}.tbo-ent-r p b{display:block;font:600 15px/1.25 Montserrat,sans-serif}.tbo-ent-r small,.tbo-ent-no,.tbo-ent-fte,.tbo-ent-aviso{font-size:12px;opacity:.65;margin:0}",
    ".tbo-ent-en,.tbo-ent-otros{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.tbo-ent-otros span{font:600 10px/1 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;opacity:.6;margin-right:4px}",
    ".tbo-ent-ir{display:inline-flex;flex-direction:column;align-items:flex-start;gap:2px;border:1px solid rgba(243,238,231,.22);border-radius:14px;padding:8px 14px;background:rgba(243,238,231,.08);color:inherit;font:600 13px/1.1 Montserrat,sans-serif;cursor:pointer}",
    ".tbo-ent-ir small{font:500 11px/1.2 Montserrat,sans-serif;opacity:.65}.tbo-ent-ir.tbo-falta{border-style:dashed;cursor:default;opacity:.75}",
    ".tbo-ent-t[data-ent=moments]{grid-column:1/-1;flex-direction:row;align-items:center;justify-content:space-between;padding-left:56px}.tbo-ent-t[data-ent=moments] svg{top:50%;margin-top:-12px}",
    ".tbo-ent-mo{display:flex;gap:8px}.tbo-ent-mo i{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#6B5A86,#C0796A)}.tbo-ent-mo i:nth-child(2){background:linear-gradient(135deg,#4F7A86,#A8B46A)}.tbo-ent-mo i:nth-child(3){background:linear-gradient(135deg,#865A6B,#6A8CC0)}",
    "@container (max-width:620px){.tbo-ent-b{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(118px,auto)}.tbo-ent-t[data-ent=xbox]{grid-row:span 1;min-height:170px}.tbo-ent-t[data-ent=netflix],.tbo-ent-t[data-ent=disneyplus]{grid-column:span 1}.tbo-ent-t[data-ent=youtube]{grid-column:span 2}.tbo-ent-t[data-ent=moments]{padding-left:52px}.tbo-ent-mo i{width:28px;height:28px}.tbo-ent .tbo-mus-cab span{display:none}}",
    ".tbo-ent-l{grid-column:span 2;display:flex;flex-direction:column;gap:4px;min-width:0;padding:14px 16px;border:1px solid rgba(243,238,231,.12);border-radius:22px;background:#1A1816}.tbo-ent-l b{font:600 clamp(15px,1.9cqi,21px)/1.1 Montserrat,sans-serif}.tbo-ent-l small{font-size:12px;opacity:.7}",
    ".tbo-ent-l .tbo-ent-en{margin-top:8px}.tbo-ent-l .tbo-ent-ir,.tbo-ent-mas button{min-height:44px;justify-content:center;max-width:100%;overflow-wrap:anywhere}.tbo-ent-add{border-style:dashed}",
    ".tbo-ent-mas{grid-column:1/-1;display:grid;grid-template-columns:1fr 2fr;gap:12px;padding:16px;border:1px solid rgba(243,238,231,.16);border-radius:22px;background:#1A1816}.tbo-ent-mas[hidden]{display:none}.tbo-ent-mas p,.tbo-ent-mas .tbo-ent-en{grid-column:1/-1;margin:0;font:500 13px/1.45 Montserrat,sans-serif}.tbo-ent-err:empty{display:none}.tbo-ent-err{color:#F2A48E}",
    ".tbo-ent-mas label{display:grid;gap:6px;font:600 12px/1 Montserrat,sans-serif;min-width:0}.tbo-ent-mas input{min-width:0;width:100%;box-sizing:border-box;min-height:44px;padding:0 14px;border:1px solid rgba(243,238,231,.3);border-radius:14px;background:rgba(243,238,231,.06);color:inherit;font:500 16px/1.2 Montserrat,sans-serif}.tbo-ent-mas input::placeholder{color:inherit;opacity:.6}",
    ".tbo-ent-si{border:0;border-radius:14px;padding:0 18px;background:#F3EEE7;color:#141210;font:600 13px/1 Montserrat,sans-serif;cursor:pointer}.tbo-ent-si:disabled{opacity:.5}@container (max-width:620px){.tbo-ent-mas{grid-template-columns:1fr}}",
    "@media (prefers-reduced-motion:reduce){.tbo-ent-t{transition:none}}",
    ".tbo-mus-in{max-width:1180px;margin:0 auto;padding:6px 6px 48px;display:grid;gap:clamp(26px,4vw,46px)}",
    ".tbo-mus-cab{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;border-bottom:1px solid rgba(243,238,231,.18);padding-bottom:12px}",
    ".tbo-mus-cab h1{margin:0;font:500 clamp(40px,7cqi,92px)/1.02 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.025em}",
    ".tbo-mus-k,.tbo-mus-cab span,.tbo-mus-sec{font:600 10.5px/1.3 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.2em;text-transform:uppercase;color:#A39C94}.tbo-mus-k{color:#E3A65C}",
    ".tbo-mus-cab span{text-align:right;padding-bottom:6px}",
    ".tbo-mus-son{display:grid;grid-template-columns:minmax(0,clamp(220px,36cqi,420px)) minmax(0,1fr);gap:clamp(22px,4cqi,56px);align-items:end}",
    ".tbo-mus-por{position:relative;aspect-ratio:1;border-radius:4px;overflow:hidden;background:linear-gradient(150deg,#2B221B,#0B0A09);box-shadow:0 34px 70px -34px #000}",
    ".tbo-mus-por img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
    ".tbo-mus-por svg{position:absolute;inset:18%;width:64%;height:64%;fill:none;stroke:rgba(243,238,231,.28);stroke-width:.6}",
    ".tbo-mus-tit{margin:14px 0 10px;font:500 clamp(32px,5.6cqi,72px)/1.16 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.018em;overflow-wrap:anywhere;text-wrap:balance;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}",
    ".tbo-mus-art{margin:0;font:400 clamp(15px,2cqi,22px)/1.32 var(--letra-alma,Montserrat,sans-serif);color:#D4CBC0}",
    ".tbo-mus-aviso{margin:0;max-width:52ch;font:500 14px/1.55 Montserrat,sans-serif;color:#A39C94}",
    ".tbo-mus-ctl{display:flex;gap:14px;align-items:center;margin-top:26px}",
    ".tbo-mus-ctl button{width:54px;height:54px;flex:none;border-radius:50%;border:0;padding:0;display:grid;place-items:center;background:rgba(243,238,231,.07);box-shadow:inset 0 0 0 1px rgba(243,238,231,.24);color:#F3EEE7;cursor:pointer;transition:transform .15s}",
    ".tbo-mus-ctl button.tbo-mus-pp{width:74px;height:74px;background:#F3EEE7;color:#0B0A09;box-shadow:none}.tbo-mus-ctl button:active{transform:scale(.94)}",
    ".tbo-mus-ctl svg{width:22px;height:22px;fill:currentColor;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.tbo-mus-ctl .tbo-mus-pp svg{width:26px;height:26px}",
    ".tbo-mus-msg{min-height:1.4em;margin-top:12px;font:500 12.5px Montserrat,sans-serif;color:#E9826A}",
    ".tbo-mus-ult{margin-top:22px;border-top:1px solid rgba(243,238,231,.14);padding-top:12px}",
    ".tbo-mus-ult ol{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}.tbo-mus-ult li{display:flex;gap:10px;align-items:baseline;min-width:0;font:500 15px/1.32 var(--letra-alma,Montserrat,sans-serif)}",
    ".tbo-mus-ult li span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tbo-mus-ult li small{flex:none;font:500 11.5px Montserrat,sans-serif;color:#A39C94}",
    ".tbo-mus-ult li i{flex:none;font:400 13px var(--letra-alma,Montserrat,sans-serif);font-style:normal;color:#E3A65C}",
    ".tbo-mus-sec{display:flex;align-items:center;gap:14px}.tbo-mus-sec::after{content:'';flex:1;height:1px;background:rgba(243,238,231,.18)}",
    ".tbo-mus-ents{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.9fr);align-items:stretch;margin-top:-12px}",
    ".tbo-mus-ent{position:relative;min-height:200px;border:0;background:none;color:inherit;text-align:left;cursor:pointer;padding:20px 22px 22px 0;margin-right:22px;display:flex;flex-direction:column;gap:8px;border-bottom:1px solid rgba(243,238,231,.12);transition:transform .15s}",
    ".tbo-mus-ent:active{transform:scale(.98)}.tbo-mus-ent:focus-visible{outline:2px solid #E9826A;outline-offset:4px}",
    ".tbo-mus-ent i{font:400 14px var(--letra-alma,Montserrat,sans-serif);font-style:normal;color:#E3A65C}",
    ".tbo-mus-ent b{font:500 clamp(23px,2.8cqi,32px)/1.08 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}",
    ".tbo-mus-ent small{font:500 13px/1.5 Montserrat,sans-serif;color:#A39C94;max-width:30ch}",
    ".tbo-mus-ent em{margin-top:auto;padding-top:10px;font:700 10px var(--letra-rotulo,Montserrat,sans-serif);font-style:normal;letter-spacing:.18em;text-transform:uppercase;color:#E9826A}",
    /* Aprender · Afinar · Jam Studio: en la computadora una fila con Jam Studio más ancho; en el iPad y el teléfono Aprender
       y Afinar lado a lado y Jam Studio a todo el ancho debajo (el mismo orden de lectura) */
    "@container (max-width:900px){.tbo-mus-ents{grid-template-columns:repeat(2,minmax(0,1fr))}.tbo-mus-ent{min-height:170px}}",
    "@container (max-width:620px){.tbo-mus-ent{min-height:120px}}",
    /* ── Jam Studio, la tarjeta holográfica (Juan, 14-dic-2026: «con los efectos holográficos que le aplicamos al Island Bar.
       Muy llamativo; tiene que verse diferente»): el efecto C · Tarjeta holo del banco de la isla. La lámina: rayos arcoíris
       (repeating-conic-gradient) con su centro y su ángulo en la inclinación (--hx, --hy, de -1 a 1, los pone holoPaso), un
       brillo de cromo que la cruza y puntitos de grabado; el velo oscuro deja leer; el aro es un hilo de cromo arcoíris.
       Sin backdrop-filter: solo fondos y un transform. ── */
    ".tbo-jam{--hx:.35;--hy:-.2;--sx:calc(50% + var(--hx) * 42%);--sy:calc(38% + var(--hy) * 30%);--ang:calc(210deg + var(--hx) * 120deg + var(--hy) * 40deg);position:relative;isolation:isolate;overflow:hidden;min-height:clamp(250px,30cqi,340px);margin:12px 0 0;padding:clamp(22px,3cqi,34px);border:0;border-radius:26px;background:#121213;color:#F5F2EE;text-align:left;cursor:pointer;display:flex;flex-direction:column;justify-content:flex-end;box-shadow:0 46px 90px -44px rgba(182,162,255,.55),0 30px 60px -36px rgba(255,154,213,.45);transform:perspective(1100px) rotateY(calc(var(--hx) * 4deg)) rotateX(calc(var(--hy) * -3deg));-webkit-tap-highlight-color:transparent}",
    ".tbo-jam:active{transform:perspective(1100px) rotateY(calc(var(--hx) * 4deg)) rotateX(calc(var(--hy) * -3deg)) scale(.985)}.tbo-jam:focus-visible{outline:2px solid #8fe3ff;outline-offset:4px}",
    ".tbo-jam>span{position:absolute;inset:0;border-radius:inherit;pointer-events:none}",
    ".tbo-jam-lam{z-index:-2;background:linear-gradient(115deg,transparent calc(var(--sx) - 22%),rgba(255,255,255,.6) var(--sx),transparent calc(var(--sx) + 22%)),repeating-radial-gradient(circle at var(--sx) var(--sy),rgba(255,255,255,.18) 0 1px,transparent 1px 7px),repeating-conic-gradient(from var(--ang) at var(--sx) var(--sy),#ff9ad5 0deg,#ffe27a 5deg,#a6ffb8 10deg,#8fe3ff 15deg,#b6a2ff 20deg,#ff9ad5 25deg),#c9ccd3}",
    ".tbo-jam-velo{z-index:-1;background:linear-gradient(90deg,rgba(8,8,10,.94) 0%,rgba(8,8,10,.86) 34%,rgba(8,8,10,.34) 62%,rgba(8,8,10,.04) 86%)}",
    ".tbo-jam-aro{padding:1.6px;background:conic-gradient(from calc(var(--hx) * 150deg + 30deg),#d9dde3,#ff9ad5 40deg,#ffe27a 75deg,#fff 95deg,#a6ffb8 120deg,#8fe3ff 170deg,#c7ccd4 200deg,#b6a2ff 250deg,#fff 280deg,#ff9ad5 320deg,#d9dde3);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}",
    ".tbo-jam-chip{display:inline-flex;align-items:center;gap:7px;align-self:flex-start;padding:5px 11px;border-radius:999px;background:rgba(0,0,0,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);font:700 10px Montserrat,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#fff}",
    ".tbo-jam-chip{font-family:var(--letra-rotulo,Montserrat,sans-serif)}",
    ".tbo-jam-chip i{width:7px;height:7px;border-radius:50%;background:#FF6B5E;box-shadow:0 0 8px #FF6B5E}",
    ".tbo-jam b{margin-top:16px;font:500 clamp(39px,5.6cqi,69px)/1.14 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.025em;background:linear-gradient(100deg,#fff 0%,#fff 38%,#ffe27a 52%,#8fe3ff 66%,#ff9ad5 80%,#fff 96%);background-size:220% 100%;background-position:calc(50% - var(--hx) * 50%) 0;-webkit-background-clip:text;background-clip:text;color:transparent}",
    ".tbo-jam-inv{margin-top:10px;font:400 clamp(17px,2.1cqi,23px)/1.32 var(--letra-alma,Montserrat,sans-serif);color:#F5F2EE}",
    ".tbo-jam small{margin-top:6px;max-width:36ch;font:500 13px/1.5 Montserrat,sans-serif;color:rgba(245,242,238,.72)}",
    ".tbo-jam em{align-self:flex-start;margin-top:18px;padding:12px 22px;border-radius:999px;background:#F5F2EE;color:#0B0A09;font:700 11px var(--letra-rotulo,Montserrat,sans-serif);font-style:normal;letter-spacing:.16em;text-transform:uppercase;box-shadow:0 10px 26px -10px rgba(143,227,255,.7)}",
    "@container (max-width:900px){.tbo-jam{grid-column:1 / -1;margin-top:22px;min-height:250px}}",
    "@container (max-width:620px){.tbo-jam{min-height:300px;padding:22px}.tbo-jam-velo{background:linear-gradient(180deg,rgba(8,8,10,.06) 0%,rgba(8,8,10,.5) 34%,rgba(8,8,10,.88) 62%,rgba(8,8,10,.95) 100%)}.tbo-jam small{font-size:12.5px}}",
    /* en la computadora (Juan: «sobre todo en desktop») todo cabe en una pantalla: la portada un poco más chica */
    "@container (min-width:901px){.tbo-mus-son{grid-template-columns:minmax(0,clamp(220px,26cqi,320px)) minmax(0,1fr)}.tbo-jam{min-height:clamp(250px,24cqi,300px);margin-top:0;padding:28px 30px}.tbo-jam b{margin-top:12px;font-size:clamp(39px,4.8cqi,60px)}.tbo-jam em{margin-top:14px}}",
    /* «Sugerida» (nada suena): la portada es de colores cálidos con el disco, y «Ponerla» la pone en Spotify */
    ".tbo-mus-sugP{background:radial-gradient(circle at 70% 30%,#F0A445,transparent 45%),radial-gradient(circle at 25% 80%,#3E4A66,transparent 55%),linear-gradient(135deg,#B3553E,#2A1B2E)}.tbo-mus-sugP svg{stroke:rgba(243,238,231,.55)}",
    ".tbo-mus-ctl .tbo-mus-poner,.tbo-mus-ctl .tbo-mus-otra{width:auto;height:54px;padding:0 24px;border-radius:999px;gap:10px;display:inline-flex;font:700 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase}",
    ".tbo-mus-ctl .tbo-mus-poner{background:#F3EEE7;color:#0B0A09;box-shadow:none}.tbo-mus-ctl .tbo-mus-poner svg{width:16px;height:16px}.tbo-mus-ctl button[disabled]{opacity:.55;cursor:default}",
    "@container (max-width:620px){.tbo-mus-son{grid-template-columns:1fr;align-items:start}.tbo-mus-por{width:min(100%,340px)}.tbo-mus-tit{-webkit-line-clamp:4}.tbo-mus-ent{margin-right:14px;padding-right:6px;min-height:156px}.tbo-mus-ent small{font-size:12.5px}.tbo-mus-cab span{font-size:9.5px}}",
    /* ── Lectura (Juan, 12-dic-2026: «sí» a su pantalla en el Tablero): la Lectura de la semana del Kindle, como revista, en el
       mismo estilo de Música (oscura, editorial, a pantalla completa, Alma abajo a la izquierda): la pieza destacada grande,
       luego cada tema con sus piezas; al tocar una, la pieza con «‹ Volver» y «Leer completo». Usa las piezas de Música
       (.tbo-mus, .tbo-mus-in, .tbo-mus-cab, .tbo-mus-sec, .tbo-mus-k) y el fondo negro (.tbo-musFondo, sin la portada). ── */
    ".tbo[data-pantalla=lectura] .tbo-musFondo i{opacity:0}",
    ".tbo-lec-in{padding-bottom:calc(120px + env(safe-area-inset-bottom,0px))}",
    ".tbo-lec-des{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(22px,4cqi,56px);align-items:end;border:0;background:none;color:inherit;text-align:left;padding:0;cursor:pointer}",
    ".tbo-lec-des.tbo-sin{grid-template-columns:1fr}",
    ".tbo-lec-foto{position:relative;aspect-ratio:4/3;border-radius:4px;overflow:hidden;background:linear-gradient(150deg,#2B221B,#0B0A09);box-shadow:0 34px 70px -34px #000}",
    ".tbo-lec-foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(.85) contrast(.95)}",
    ".tbo-lec-des h2,.tbo-lec-art h2{margin:12px 0 12px;font:500 clamp(28px,4.6cqi,60px)/1.08 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.018em;overflow-wrap:anywhere;text-wrap:balance}",
    ".tbo-lec-baj{margin:0;font:400 clamp(14px,1.8cqi,20px)/1.38 var(--letra-alma,Montserrat,sans-serif);color:#D4CBC0;max-width:48ch}",
    ".tbo-lec-mas{display:inline-block;margin-top:18px;font:700 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.18em;text-transform:uppercase;color:#E9826A}",
    ".tbo-lec-tema{display:grid;gap:0;margin-top:-12px}",
    ".tbo-lec-lista{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}",
    ".tbo-lec-p{border:0;background:none;color:inherit;text-align:left;cursor:pointer;padding:20px 22px 22px 0;margin-right:22px;display:flex;flex-direction:column;gap:8px;border-bottom:1px solid rgba(243,238,231,.12);min-width:0;transition:transform .15s}",
    ".tbo-lec-p:active,.tbo-lec-des:active{transform:scale(.985)}.tbo-lec-p:focus-visible,.tbo-lec-des:focus-visible,.tbo-lec-volver:focus-visible,.tbo-lec-leer:focus-visible{outline:2px solid #E9826A;outline-offset:4px}",
    ".tbo-lec-p .tbo-lec-foto{aspect-ratio:16/10;box-shadow:none;margin-bottom:4px}",
    ".tbo-lec-p b{font:500 clamp(18px,2.1cqi,24px)/1.25 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}",
    ".tbo-lec-p small{font:500 13px/1.5 Montserrat,sans-serif;color:#A39C94;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}",
    ".tbo-lec-de{font:600 10px/1.3 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:#A39C94}",
    ".tbo-lec-art{max-width:760px;width:100%;margin:0 auto;display:grid;gap:18px}",
    ".tbo-lec-volver{justify-self:start;height:44px;border:0;border-radius:999px;padding:0 18px 0 14px;display:inline-flex;align-items:center;gap:6px;font:600 12px Montserrat,sans-serif;color:#F3EEE7;background:rgba(243,238,231,.08);box-shadow:inset 0 0 0 1px rgba(243,238,231,.22);cursor:pointer}",
    ".tbo-lec-art .tbo-lec-foto{aspect-ratio:16/10}",
    ".tbo-lec-txt{display:grid;gap:14px}.tbo-lec-txt p{margin:0;font:400 clamp(16px,1.7cqi,17px)/1.65 var(--letra-alma,Montserrat,sans-serif);color:#E9E2D9}",
    ".tbo-lec-txt p.tbo-lec-res{font-size:clamp(18px,2.1cqi,21px);color:#F3EEE7}",
    ".tbo-lec-leer{justify-self:start;height:48px;border:0;border-radius:999px;padding:0 22px;font:700 10.5px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.18em;text-transform:uppercase;background:#F3EEE7;color:#0B0A09;cursor:pointer}",
    ".tbo-lec-leer[disabled]{opacity:.55;cursor:default}",
    ".tbo-lec-nota{margin:0;font:500 13px/1.55 Montserrat,sans-serif;color:#A39C94}",
    "@container (max-width:900px){.tbo-lec-lista{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    "@container (max-width:620px){.tbo-lec-des{grid-template-columns:1fr;align-items:start}.tbo-lec-lista{grid-template-columns:1fr}.tbo-lec-p{margin-right:0;padding-right:0}}",
    "@media (prefers-reduced-motion:reduce){.tbo *,.tbo *::before,.tbo *::after{animation-duration:.01ms!important;animation-delay:0ms!important;transition-duration:.01ms!important}}",
    /* la Cámara del menú del inicio: al mantenerla crece de a poco (la carga de Moments) y al abrir se hunde un poco (biMoments).
       Con la propiedad scale: el transform del botón es de SAMenu. */
    "#tb-apps>.sa-menu-op[data-app=camara]{transition:color .3s ease,scale .18s ease}#tb-apps>.sa-menu-op.ini-cam-carga{scale:1.14;transition:color .3s ease,scale .5s cubic-bezier(.2,.8,.2,1)}",
    "#tb-apps>.sa-menu-op.ini-cam-va{scale:.9;transition:color .3s ease,scale .12s ease}@media (prefers-reduced-motion:reduce){#tb-apps>.sa-menu-op[data-app=camara]{transition:color .3s ease!important}}"
  ].join("\n");

  /* ── Armar la capa (una vez, al abrir por primera vez) ── */
  function svg(path, extra) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (extra || "") + ">" + path + "</svg>"; }
  /* La hoja de estilo, una vez: al abrir el Tablero o al armar la Tarjeta de la hora (sus paletas y sus colores --tbo-*) */
  function hoja() { if (!d.getElementById("tbo-css") && d.head) { var st = d.createElement("style"); st.id = "tbo-css"; st.textContent = CSS; d.head.appendChild(st); } }
  function armar() {
    if (T.el) return T.el;
    hoja();
    var r = d.createElement("div"); r.className = "tbo"; r.setAttribute("role", "region"); r.setAttribute("aria-label", "Tablero");
    var rail = '<nav class="tbo-rail" aria-label="Menú del Tablero"><button type="button" class="tbo-volver" aria-label="Volver con Alma">' +
      svg('<path d="M15 5l-7 7 7 7"/>') + "Alma</button>" +
      '<div class="tbo-tira"></div>' +
      '<i class="tbo-hueco" aria-hidden="true"></i></nav>';
    var blq = BLOQUES.map(function (k, i) { return '<div class="tbo-c tbo-' + k + (k === "valencia" ? " tbo-val" : k === "guate" ? " tbo-gua" : k === "imagen" ? " tbo-imagen" : k === "familia" ? " tbo-fam" : "") + '" data-k="' + k + '" style="--i:' + i + '"></div>'; }).join("");
    r.innerHTML = '<div class="tbo-velo"></div><div class="tbo-fondoDia"></div><div class="tbo-musFondo" aria-hidden="true"><i></i><b></b></div>' + rail +
      '<div class="tbo-pantallas">' +
        '<section class="tbo-pantalla tbo-ini tbo-on" data-p="inicio" aria-label="Inicio"><div class="tbo-pista">' + blq +
          '<div class="tbo-pieDia" aria-hidden="true">Imagen del día · <b>Spacio AM</b></div><i class="tbo-relleno" aria-hidden="true"></i></div>' +
          '<div class="tbo-puntos" role="tablist" aria-label="Páginas del Tablero"><button type="button" data-pg="0" aria-label="Página 1"></button><button type="button" data-pg="1" aria-label="Página 2"></button></div></section>' +
        '<section class="tbo-pantalla" data-p="ajustes" aria-label="Ajustes del Tablero"><div class="tbo-pan"><div class="tbo-c"><span class="tbo-t">Ajustes del Tablero</span><h2>Acomodo</h2>' +
          '<div class="tbo-s">Cómo se reparten los bloques del Inicio. Se guarda en este aparato.</div><div class="tbo-aco">' +
          '<button type="button" data-aco="a"><b>A · Mezcla</b><small>Valencia arriba con Guatemala y el clima; todo en una rejilla.</small></button>' +
          '<button type="button" data-aco="b"><b>B · Dos pisos</b><small>Arriba los del Kindle, abajo los de antes; la Imagen del día de fondo.</small></button>' +
          '<button type="button" data-aco="c"><b>C · Páginas</b><small>Página 1 la del Kindle, página 2 la de antes; se pasan de lado.</small></button>' +
          "</div></div></div></section>" +
        '<section class="tbo-pantalla" data-p="casa" aria-label="Casa"><div class="tbo-pan"><div class="tbo-c tbo-casaP">' +
          '<div class="tbo-fila2"><span class="tbo-t">Casa</span><a class="tbo-cAj" href="casa.html">Ajustes de Casa</a></div><h2>Tu casa</h2>' +
          '<div class="tbo-cSalas"></div><div class="tbo-cRes" role="status" aria-live="polite"></div></div></div></section>' +
        '<section class="tbo-pantalla tbo-mus" data-p="musica" aria-label="Música"><div class="tbo-mus-in">' +
          '<header class="tbo-mus-cab"><h1>Música</h1><span class="tbo-mus-fecha"></span></header>' +
          '<article class="tbo-mus-son" aria-live="polite"></article>' +
          '<div class="tbo-mus-sec">Hacer música</div><div class="tbo-mus-ents">' +
          MUS_ENT.map(function (x, i) { return x[0] === "estudio" ? musJam(x) : '<button type="button" class="tbo-mus-ent" data-ent="' + x[0] + '"><i>0' + (i + 1) + '</i><b>' + x[1] + "</b><small>" + x[2] + "</small><em>" + x[3] + " ›</em></button>"; }).join("") +
          "</div></div></section>" +
        '<section class="tbo-pantalla tbo-mus tbo-lec" data-p="lectura" aria-label="Lectura"><div class="tbo-mus-in tbo-lec-in" aria-live="polite"></div></section>' +
        '<section class="tbo-pantalla tbo-mus tbo-ent" data-p="entretenimiento" aria-label="Entretenimiento"><div class="tbo-mus-in">' +
          '<header class="tbo-mus-cab"><h1>Entretenimiento</h1><span>Dile a Alma o toca uno</span></header>' + entBuscador() +
          '<div class="tbo-ent-est"><div class="tbo-ent-esq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>' +
          '<section class="tbo-ent-abrir" aria-label="Abrir"><h2 class="tbo-ent-h2">Abrir</h2><div class="tbo-ent-b">' + ENT.map(entCuadro).join("") + entListas() + "</div></section></div></section>" +
        '<section class="tbo-pantalla" data-p="notas" aria-label="Notas"></section>' +
        '<section class="tbo-pantalla" data-p="otra"><div class="tbo-pan"><div class="tbo-c tbo-otra"><b></b><span></span></div></div></section>' +
      "</div>";
    T.el = r;
    BLOQUES.forEach(function (k) { T.cards[k] = $('.tbo-c[data-k="' + k + '"]'); });
    /* Valencia y Guatemala: las paletas se arman una vez y solo giran */
    T.cards.valencia.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Valencia</span><span class="tbo-fecha"></span></div><div class="tbo-flip"></div>';
    T.cards.guate.innerHTML = '<span class="tbo-t">Guatemala</span><div class="tbo-fila2"><div class="tbo-flip tbo-chico"></div><span class="tbo-s tbo-mom"></span></div><div class="tbo-climaL"></div>';
    T.digV = paletas($(".tbo-flip", T.cards.valencia)); T.digG = paletas($(".tbo-flip", T.cards.guate));
    var img = T.cfg.imagen != null ? T.cfg.imagen : src ? src.replace(/js\/alma-tablero\.js.*$/, "assets/hub-hoy-v2.jpg") : "";
    T.img = /^(https?:|\.\.\/|\/)[^\s"'()<>]+$/.test(img) ? img : "";
    if (T.img) $(".tbo-fondoDia").style.backgroundImage = "url(" + T.img + ")";
    /* toques */
    $(".tbo-volver").addEventListener("click", function () { cerrar(); });
    /* el Menú único (SAMenu): los botones de la tabla del menú (menuBotones, los mismos del inicio y en el mismo orden), la
       misma píldora de vidrio a la misma escala; primero el menú (su píldora), después lo que abre cada opción (abrirApp) */
    menuBotones(true).forEach(function (b) { $(".tbo-tira").appendChild(b); });
    if (w.SAMenu) T.menu = SAMenu.crear($(".tbo-tira"), { eje: "x", sel: 0, vidrio: true, escala: biEscala(), abreAlRecorrer: function () { return abreAlRecorrer(T.lado); } });
    $$(".tbo-tira [data-app]").forEach(function (b) { b.addEventListener("click", function () { abrirApp(b.getAttribute("data-app"), true); }); });
    $$(".tbo-aco button").forEach(function (b) { b.addEventListener("click", function () { acomodo(b.getAttribute("data-aco")); ir("inicio"); }); });
    $$(".tbo-puntos button").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); pagina(+b.getAttribute("data-pg")); }); });
    $$(".tbo-mus-ent,.tbo-jam").forEach(function (b) { b.addEventListener("click", function () { musEntrar(b.getAttribute("data-ent")); }); });
    holoArma();
    $(".tbo-lec-in").addEventListener("click", lecToque);
    $$(".tbo-ent-t").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); entAbrir(b.getAttribute("data-ent")); }); });
    $$(".tbo-ent-l,.tbo-ent-mas").forEach(function (c) { c.addEventListener("click", entToca); });
    $$(".tbo-ent-mas").forEach(function (f) { f.addEventListener("submit", entAgrega); f.addEventListener("keydown", function (e) { e.stopPropagation(); }); });
    $$(".tbo-ent-bus").forEach(function (f) { f.addEventListener("submit", function (e) { e.preventDefault(); entBuscar(f); }); f.addEventListener("click", function (e) { e.stopPropagation(); if (e.target.closest && e.target.closest("[data-oir]")) entOir(f); }); });
    $$(".tbo-ent-roca").forEach(function (b) { if (w.SANav && SANav.roca) { try { SANav.roca(b, { tam: "bandeja" }); } catch (e) {} } });   // la roca de siempre, del tamaño de la bandeja
    $$(".tbo-ent-mic").forEach(function (b) { if (w.SARecord) SARecord.vestir(b, "mediano"); });   // el botón Record de siempre (js/sa-record.js)
    /* tocar un bloque abre su opción del menú, si sale en el menú (abrirApp); las que no tienen pantalla, nada */
    var LLEVA = { sonando: "musica", casa: "casa", spacio: "spacio" };
    BLOQUES.forEach(function (k) {
      T.cards[k].addEventListener("click", function (e) {
        if (e.target.closest("button") || T.deslizo) return;
        if (k === "guate" && e.target.closest(".tbo-dentro") !== T.cards.guate && T.cards.guate.classList.contains("tbo-dentro")) return;
        e.stopPropagation();
        if (k === "necesita") return pendientes("");
        if (k === "avisos") return pendientes("noti");
        if (k === "areas") return T.cfg.abrir ? T.cfg.abrir("areas") : null;
        if (LLEVA[k]) abrirApp(LLEVA[k]);
      });
    });
    /* C · Páginas: deslizar de lado pasa la página */
    var ini = $(".tbo-ini"), x0 = null;
    ini.addEventListener("pointerdown", function (e) { x0 = { x: e.clientX, y: e.clientY }; T.deslizo = false; });
    ini.addEventListener("pointerup", function (e) {
      var p = x0; x0 = null; if (!p || T.aco !== "c") return;
      var dx = e.clientX - p.x; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - p.y) * 1.5) { T.deslizo = true; pagina(dx < 0 ? 1 : 0); setTimeout(function () { T.deslizo = false; }, 60); }
    });
    return r;
  }
  function raiz() {
    var r = T.cfg.raiz ? (typeof T.cfg.raiz === "function" ? T.cfg.raiz() : T.cfg.raiz) : ov();
    if (!r) return null;
    armar();
    if (T.el.parentNode !== r) { var bg = r.querySelector(".san-ov-bg"); r.insertBefore(T.el, bg ? bg.nextSibling : r.firstChild); }
    return r;
  }
  function pendientes(tab) { try { if (w.SANav && SANav.pendientes) SANav.pendientes(tab || ""); else if (T.cfg.abrir) T.cfg.abrir(tab === "noti" ? "noti" : "pend"); } catch (e) {} }

  /* ── El reloj de paletas (prototipo v9) ── */
  /* vivo(): fuera del Tablero (la Tarjeta de la hora), si la paleta está a la vista y puede girar */
  function Digito(cont, vivo) {
    var el = d.createElement("div"); el.className = "tbo-dig"; var v = "0";
    el.innerHTML = '<div class="tbo-mitad tbo-arr"><span>0</span></div><div class="tbo-mitad tbo-aba"><span>0</span></div>'; cont.appendChild(el);
    var arr = el.querySelector(".tbo-arr span"), aba = el.querySelector(".tbo-aba span");
    return {
      forzar: function (n) { v = n; arr.textContent = aba.textContent = n; },
      poner: function (n) {
        if (n === v) return; var viejo = v; v = n;
        if (RM || !(T.abierto || (vivo && vivo()))) { arr.textContent = aba.textContent = n; return; }
        var fa = d.createElement("div"); fa.className = "tbo-mitad tbo-arr tbo-gira-a"; fa.innerHTML = "<span>" + viejo + "</span>";
        var fb = d.createElement("div"); fb.className = "tbo-mitad tbo-aba tbo-gira-b"; fb.innerHTML = "<span>" + n + "</span>";
        arr.textContent = n; el.appendChild(fa); el.appendChild(fb);
        setTimeout(function () { aba.textContent = n; fa.remove(); fb.remove(); }, 680);
      }
    };
  }
  function paletas(c, vivo) { var ds = []; for (var i = 0; i < 4; i++) { if (i === 2) { var s = d.createElement("span"); s.className = "tbo-dos"; s.textContent = ":"; c.appendChild(s); } ds.push(Digito(c, vivo)); } return ds; }
  function relojes(forzar) {
    var H = hora(), ahora = Date.now(), v = H.reloj(ahora, ZV), g = H.reloj(ahora, ZG), fV = fecha(ZV);
    /* el inicio (antes de abrir): la Tarjeta de la hora, arriba al centro (más abajo, «La Tarjeta de la hora») */
    if (v && g) thPintar(ahora, v, g, forzar);
    if (!T.el || !v || !g) return;
    var dv = v.hhmm.replace(":", ""), dg = g.hhmm.replace(":", "");
    dv.split("").forEach(function (c, i) { if (forzar) T.digV[i].forzar(c); else setTimeout(function () { T.digV[i].poner(c); }, i * 110); });
    dg.split("").forEach(function (c, i) { if (forzar) T.digG[i].forzar(c); else T.digG[i].poner(c); });
    var fe = $(".tbo-fecha", T.cards.valencia), txt = fV + " · " + v.momento; if (fe.textContent !== txt) fe.textContent = txt;
    var mo = $(".tbo-mom", T.cards.guate); if (mo.textContent !== g.momento) mo.textContent = g.momento;
  }

  /* ── La Tarjeta de la hora (Juan, 11-dic-2026, banco «Tarjeta de la hora»: «la versión día durante el día y durante la
     noche la versión noche… todo lo demás como B, una fila, píldora delgada con todo. Todo lo que está ahí debería ser
     cliqueable y cuando se seleccione alguno, nos muestre información sobre el clima o la hora»). Arriba al centro del
     inicio (#tb-hora), la misma en el teléfono, el iPad y la computadora: solo cambia la escala (--ini-k, Decisión 030).
     · Una fila de cuatro botones: la hora de Valencia en paletas, el día y la fecha, la hora de Guatemala y el clima.
       Tocar uno abre su detalle debajo (thDetalle): Horas del mundo (Valencia, Guatemala y la del aparato si es otra),
       Hoy (la fecha, la semana y, con el clima, el amanecer y el anochecer) o el Pronóstico (lo que trae la acción
       «tablero»: el cielo, la máxima y la mínima, las próximas horas y la lluvia). Tocar el mismo, fuera
       o Esc lo cierra. Sin clima, el botón del clima no está (nunca un dato de ejemplo).
     · Día y noche: el estilo Automático del Tablero (estiloAhora, que sale del Vidrio del momento → html[data-tbo-estilo];
       sus tokens --tbo-*, con su fundido lento), nunca el ancho de la pantalla. El CSS vive en alma/inicio.html (#tb-hora).
     · Liviana: sin bucles; las paletas giran al cambiar el minuto (un temporizador hasta el próximo minuto, además del
       latido) y solo con la tarjeta a la vista. Lo revisa .github/tarjeta-hora.js. ── */
  var TH = { el: null, digV: [], abierto: "", tMin: 0 };
  /* ¿se ve la tarjeta? (con el saludo, Alma despierta, el Tablero o la app escondida, no: ahí las paletas no giran) */
  function thVisible() { var e = TH.el; if (!e || d.hidden) return false; try { return +getComputedStyle(e).opacity > .5; } catch (x) { return false; } }
  function thArmar() {
    var ar = d.getElementById("tb-hora"); if (!ar) return null;
    if (TH.el === ar) return ar;
    hoja();
    ar.innerHTML = '<div class="th-caja"><div class="th" role="group" aria-label="La hora y el clima">' +
      '<button type="button" class="th-p th-val" data-th="valencia" aria-expanded="false" aria-controls="th-det"><span class="th-sr"></span><span class="th-v" aria-hidden="true"><span class="tbo-flip"></span><span class="th-am"></span></span></button>' +
      '<button type="button" class="th-p th-pila" data-th="fecha" aria-expanded="false" aria-controls="th-det"><span class="th-s th-dia"></span><b class="th-fe"></b></button><i class="th-raya" aria-hidden="true"></i>' +
      '<button type="button" class="th-p th-pila" data-th="guate" aria-expanded="false" aria-controls="th-det"><span class="th-t">Guatemala</span><b class="th-gt"></b></button><i class="th-raya th-rc" aria-hidden="true" hidden></i>' +
      '<button type="button" class="th-p th-clima" data-th="clima" aria-expanded="false" aria-controls="th-det" hidden></button>' +
      '</div><div class="th-det" id="th-det" role="region" aria-live="polite" hidden></div></div>';
    var fl = ar.querySelector && ar.querySelector(".tbo-flip"); if (!fl) return null;
    ar.removeAttribute("aria-hidden"); TH.el = ar;
    TH.digV = paletas(fl, thVisible);
    [].forEach.call(ar.querySelectorAll("[data-th]"), function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation(); var k = b.getAttribute("data-th");
        /* la barra de arriba compacta (el teléfono de pie, T8): el primer toque la hace crecer y muestra Guatemala y el clima */
        if (thCompacta() && !thCrece() && (k === "valencia" || k === "fecha")) { thCrecer(true); return; }
        thAbrir(TH.abierto === k ? "" : k);
      });
    });
    /* tocar fuera (o Esc) cierra el detalle y vuelve a achicar la barra */
    d.addEventListener("pointerdown", function (e) { if ((TH.abierto || thCrece()) && !ar.contains(e.target)) { thAbrir(""); thCrecer(false); } }, true);
    d.addEventListener("keydown", function (e) { if ((TH.abierto || thCrece()) && e.key === "Escape") { thAbrir(""); thCrecer(false); } });
    thClima();
    return ar;
  }
  /* La barra de arriba (alma/inicio.html, .ini-arriba): compacta o en una línea (html[data-arriba], de arribaForma) */
  function thCompacta() { return d.documentElement.getAttribute("data-arriba") === "compacta"; }
  function thCrece() { return d.documentElement.classList.contains("arriba-crece"); }
  /* Sonidos de Alma (Hub specs/2026-12-18-sonidos-de-alma): la barra de arriba abierta = TH.abierto o arriba-crece; al pasar
     de cerrada a abierta suena la gota que sube y al revés la que baja, por la única puerta (SANav.sonido).
     Decisión 158 (docs/decisiones/158-sonidos-de-alma.md) */
  function thAbiertaYa() { return !!TH.abierto || thCrece(); }
  function thSonar(antes) { var ahora = thAbiertaYa(); if (ahora === antes) return; try { if (w.SANav && SANav.sonido) SANav.sonido(ahora ? "arriba-crece" : "arriba-encoge"); } catch (e) {} }
  function thCrecer(si) { var antes = thAbiertaYa(); d.documentElement.classList.toggle("arriba-crece", !!si); thSonar(antes); var v = TH.el && TH.el.querySelector('[data-th="valencia"]'); if (v) v.setAttribute("aria-expanded", String(!!si || TH.abierto === "valencia")); }
  function thPintar(ahora, v, g, forzar) {
    var ar = thArmar(); if (!ar) return;
    var H = hora(), q = function (s) { return ar.querySelector(s); }, pon = function (el, t) { if (el && el.textContent !== t) el.textContent = t; };
    var anima = !forzar && thVisible();
    v.hhmm.replace(":", "").split("").forEach(function (c, i) { if (!anima) TH.digV[i].forzar(c); else setTimeout(function () { TH.digV[i].poner(c); }, i * 110); });
    pon(q(".th-sr"), "Valencia, " + H.texto(ahora, ZV)); pon(q(".th-am"), v.ampm);
    var dia = String(H.fecha(ahora, ZV, { weekday: "long" }) || ""), fe = String(H.fecha(ahora, ZV, { day: "numeric", month: "short" }) || "").replace(".", "");
    pon(q(".th-dia"), dia.charAt(0).toUpperCase() + dia.slice(1)); pon(q(".th-fe"), fe);
    /* la hora de Guatemala rueda como un odómetro al cambiar el minuto (ds/movimiento.md, regla 12; Juan, 28-dic-2026):
       solo los dígitos que cambiaron y solo con la tarjeta a la vista; las paletas de Valencia siguen siendo paletas */
    if (anima && w.SAMov && SAMov.odometro) SAMov.odometro(q(".th-gt"), H.texto(ahora, ZG)); else pon(q(".th-gt"), H.texto(ahora, ZG));
    q('[data-th="valencia"]').setAttribute("aria-label", "Hora de Valencia: " + H.texto(ahora, ZV) + ". Toca para ver las horas del mundo");
    q('[data-th="fecha"]').setAttribute("aria-label", fecha(ZV) + ". Toca para ver el día");
    q('[data-th="guate"]').setAttribute("aria-label", "Hora de Guatemala: " + H.texto(ahora, ZG) + ". Toca para ver las horas del mundo");
    if (TH.abierto && TH.abierto !== "clima") thDetalle();
    if ((TH.abierto || thCrece()) && d.documentElement.classList.contains("san-ocupada")) { thAbrir(""); thCrecer(false); }
    /* un temporizador hasta el próximo minuto (las paletas cambian a tiempo; el latido de 15 s queda de respaldo) */
    clearTimeout(TH.tMin); TH.tMin = setTimeout(function () { relojes(false); }, 60000 - (Date.now() % 60000) + 60);
  }
  function thClima() {
    var ar = TH.el; if (!ar) return;
    var c = T.clima, b = ar.querySelector('[data-th="clima"]'), r = ar.querySelector(".th-rc");
    b.hidden = r.hidden = !c;
    if (!c) { if (TH.abierto === "clima") thAbrir(""); return; }
    var html = '<svg viewBox="0 0 52 52" aria-hidden="true">' + cieloDe(c) + '</svg><span class="th-g">' + Math.round(c.temp) + "°</span>";
    if (b._h !== html) { b._h = html; b.innerHTML = html; }
    b.setAttribute("aria-label", "Clima en " + (c.ciudad || "tu ciudad") + ": " + Math.round(c.temp) + " grados" + (c.cielo ? ", " + c.cielo.toLowerCase() : "") + ". Toca para ver el pronóstico");
    if (TH.abierto === "clima") thDetalle();
  }
  function cieloDe(c) { return CIELO[c.icono === "sol" && c.dia === 0 ? "luna" : c.icono] || CIELO.nube; }
  function thAbrir(k) {
    var ar = TH.el; if (!ar) return;
    var antes = thAbiertaYa(); if (TH.abierto) TH.de = TH.abierto; TH.abierto = k || ""; thSonar(antes);
    [].forEach.call(ar.querySelectorAll("[data-th]"), function (b) { var a = b.getAttribute("data-th"); b.setAttribute("aria-expanded", String(!!k && a === k)); });
    ar.classList.toggle("th-abierta", !!k);
    thDetalle();
  }
  /* «7 h menos que Valencia» */
  function difZona(ms, z) {
    var H = hora(), a = H.partes(ms, ZV), b = H.partes(ms, z); if (!a || !b) return "";
    var h = Math.round((Date.UTC(b.anio, b.mes - 1, b.dia, b.h, b.m) - Date.UTC(a.anio, a.mes - 1, a.dia, a.h, a.m)) / 6e4) / 60;
    var n = Math.abs(h), t = (n % 1 ? String(n).replace(".", ",") : n) + " h";
    return !h ? "la misma hora que Valencia" : t + (h < 0 ? " menos" : " más") + " que Valencia";
  }
  function ciudadDe(z) { var n = String(z || "").split("/").pop().replace(/_/g, " "); return n || "Aquí"; }
  function thDetalle() {
    var ar = TH.el; if (!ar) return;
    var det = ar.querySelector(".th-det"), k = TH.abierto, H = hora(), ms = Date.now(), html = "";
    /* al cerrar, al detalle se lo traga la pieza que lo abrió (ds/movimiento.md, regla 13; Juan, 28-dic-2026): vuelve a ella
       en arco y ahí se esconde. Con «reducir movimiento» (o sin la pieza), se esconde en el acto, como antes. */
    var esconde = function () { TH.traga = null; det.hidden = true; det.classList.remove("th-on"); det._h = ""; };
    if (!k) {
      if (det.hidden || TH.traga) return;
      var pz0 = TH.de && ar.querySelector('[data-th="' + TH.de + '"]'), M = w.SAMov;
      if (!pz0 || !M || !M.traga) { esconde(); return; }
      /* la barra compacta se achica en este mismo toque (thCrecer(false) viene después): se guarda dónde se veía el
         detalle y el viaje arranca cuando la barra ya tiene su forma (una microtarea: antes de que se pinte), hacia donde
         quedó su pieza. Si la pieza ya no está (Guatemala y el clima se guardan con la barra chica), se lo traga la tarjeta. */
      var r0 = det.getBoundingClientRect(), vivo = true;
      TH.traga = { fin: function () { vivo = false; esconde(); } };
      Promise.resolve().then(function () {
        if (!vivo) return;
        var tg = M.traga(det, pz0.getClientRects().length ? pz0 : ar.querySelector(".th"), esconde, { desde: r0 });
        if (!det.hidden) TH.traga = tg;
      });
      return;
    }
    if (TH.traga) TH.traga.fin();   /* se volvió a abrir a medio camino: termina ya (esconde) y se pinta el nuevo */
    /* el detalle es otra píldora delgada, debajo (nunca llega a la roca): piezas de dos renglones, como las de la tarjeta */
    var pz = function (t, b, sel) { return '<div class="th-dp' + (sel ? " th-sel" : "") + '"><span class="th-s">' + esc(t) + "</span><b>" + b + "</b></div>"; };
    var raya = '<i class="th-raya" aria-hidden="true"></i>';
    var diaCorto = function (z) { var f = String(H.fecha(ms, z, { weekday: "short", day: "numeric", month: "short" }) || "").replace(",", "").replace(/\./g, ""); return f.charAt(0).toUpperCase() + f.slice(1); };
    if (k === "valencia" || k === "guate") {
      var aqui = ""; try { aqui = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
      var rv = H.reloj(ms, ZV), rg = H.reloj(ms, ZG), otroDia = diaCorto(ZG) !== diaCorto(ZV);
      html = pz("Valencia", horaHtml(H.texto(ms, ZV)) + " · " + esc(rv.momento), k === "valencia") + raya +
        pz("Guatemala", horaHtml(H.texto(ms, ZG)) + " · " + esc(rg.momento) + (otroDia ? " · " + esc(diaCorto(ZG)) : ""), k === "guate") + raya +
        pz("Diferencia", esc(difZona(ms, ZG).replace(" que Valencia", ""))) +
        (aqui && aqui !== ZV && aqui !== ZG && !/^(UTC|Etc\/)/.test(aqui) ? raya + pz("Aquí · " + ciudadDe(aqui), horaHtml(H.texto(ms, aqui))) : "");
    } else if (k === "fecha") {
      var p = H.partes(ms, ZV), d0 = Date.UTC(p.anio, p.mes - 1, p.dia), dDia = Math.round((d0 - Date.UTC(p.anio, 0, 1)) / 864e5) + 1;
      var jue = new Date(d0 + (4 - p.dow) * 864e5), sem = Math.ceil(((jue - Date.UTC(jue.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
      /* el amanecer y el anochecer, los de la acción «tablero» (minutos del día en la ciudad del clima); el día y la noche
         de la tarjeta no salen de aquí sino de estiloAhora (Decisión 033) */
      var c0 = T.clima || {}, hm = function (m) { return typeof m === "number" && m >= 0 && m < 1440 ? H.deHm(Math.floor(m / 60), m % 60) : ""; };
      var am = hm(c0.amanece), pu = hm(c0.anochece);
      html = pz("Hoy", esc(fecha(ZV)), true) + raya + pz("Semana " + sem, "día " + dDia) +
        (am ? raya + pz("Amanecer", horaHtml(am)) : "") + (pu ? raya + pz("Anochecer", horaHtml(pu)) : "");
    } else if (k === "clima") {
      var c = T.clima; if (!c) { thAbrir(""); return; }
      var horas = (c.horas || []).filter(function (x) { return x && isFinite(x[0]) && isFinite(x[1]); }).slice(0, 3);
      var mm = typeof c.max === "number" && typeof c.min === "number" ? "máx. " + c.max + "° · mín. " + c.min + "°" : "";
      html = '<div class="th-dcl"><svg viewBox="0 0 52 52" aria-hidden="true">' + cieloDe(c) + "</svg><b>" + Math.round(c.temp) + "°</b></div>" +
        pz(c.cielo || c.ciudad || "Ahora", esc(mm || c.ciudad || "")) +
        horas.map(function (x) { return raya + pz(H.deHm(x[0], 0).replace(":00", ""), Math.round(x[1]) + "°"); }).join("") +
        (typeof c.lluvia === "number" ? raya + pz("Lluvia", c.lluvia + " %") : "");
    }
    if (det._h !== html) {
      det._h = html; det.innerHTML = '<div class="th-dl">' + html + "</div>";
      /* si no cabe todo, el borde derecho se desvanece (hay más al deslizar) */
      var dl = det.firstChild, mas = function () { var m = dl.scrollWidth - dl.clientWidth; dl.classList.toggle("th-mas", m > 2 && dl.scrollLeft < m - 2); };
      dl.addEventListener("scroll", mas, { passive: true }); TH.mas = mas;
    }
    det.setAttribute("aria-label", k === "clima" ? "Pronóstico" + (T.clima && T.clima.ciudad ? " en " + T.clima.ciudad : "") : k === "fecha" ? "Hoy" : "Horas del mundo");
    if (det.hidden) { det.hidden = false; void det.offsetWidth; }
    det.classList.add("th-on"); if (TH.mas) TH.mas();
  }


  /* ── Los datos: lo que ya trae «inicio» (SANav.datos y las áreas) ── */
  function datosHoy() {
    if (T.cfg.datos) { try { return T.cfg.datos() || {}; } catch (e) { return {}; } }
    var s = null; try { s = w.SANav && SANav.datos ? SANav.datos() : null; } catch (e) {}
    return { pend: s && s.pend, noti: s && s.noti, areas: T.areas };
  }
  var COLOR_AREA = {};
  function colorArea(k) {
    if (COLOR_AREA[k]) return COLOR_AREA[k];
    var c = ""; try { var i = d.createElement("i"); i.className = "esf " + k; i.style.display = "none"; d.body.appendChild(i); c = getComputedStyle(i).getPropertyValue("--c").trim(); i.remove(); } catch (e) {}
    return (COLOR_AREA[k] = /^#[0-9a-f]{3,8}$|^rgb/i.test(c) ? c : "#9DB2D6");
  }
  function falta(t) { return '<div class="tbo-falta">' + esc(t) + "</div>"; }
  function cuenta(n) { return '<b data-cuenta="' + n + '">' + n + "</b>"; }
  /* ¿Se contesta con un «Sí» sin más? Solo si se puede responder y no trae opciones (esas se eligen en Pendientes). */
  function siSimple(p) { var ops = p && p.tarjeta && p.tarjeta.tipo === "pregunta" ? (p.tarjeta.opciones || []) : []; return !!(p && p.responder && p.id && !p.ui && ops.length < 2 && w.ALMA && ALMA.pendienteResponder); }
  /* «en 45 min» si lo próximo es hoy y falta poco (la hora llega en la zona de Juan, la de Valencia) */
  function enCuanto(e) {
    if (e.dia === "mañana") return "mañana"; var x = /(\d{1,2}):(\d{2})\s*([ap])?/i.exec(String(e.h || "")); if (!x) return "hoy";
    var h = +x[1], m = +x[2]; if (x[3]) { if (/p/i.test(x[3]) && h < 12) h += 12; if (/a/i.test(x[3]) && h === 12) h = 0; }
    var p = hora().partes(Date.now(), ZV), dif = h * 60 + m - (p.h * 60 + p.m);
    return dif > 0 && dif < 60 ? "en " + dif + " min" : dif >= 60 && dif < 180 ? "en " + Math.floor(dif / 60) + " h" + (dif % 60 ? " " + dif % 60 + " min" : "") : "hoy";
  }
  function pintar() {
    if (!T.el) return;
    var x = datosHoy(), C = T.cards, H = hora(), area = {};
    ((x.areas && x.areas.areas) || []).forEach(function (a) { area[a.k] = a.n; });
    var vida = (x.areas && x.areas.vida) || null;
    /* Necesita tu sí */
    var at = x.pend ? [].concat(x.pend.atencion || []) : null;
    C.necesita.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Necesita tu sí</span>' + (at ? '<span class="tbo-pill tbo-nsCnt" style="background:var(--tbo-c3)"></span>' : "") + "</div>" +
      (!at ? falta("El Centro de mando todavía no llega.") : !at.length ? falta("Nada espera tu sí.") :
        '<ul class="tbo-ns">' + at.slice(0, 4).map(function (p, i) { return '<li data-i="' + i + '"><span><em>' + esc(p.titulo || p.resumen || "Sin título") + "</em><small>" + esc(area[p.area] || "") + "</small></span>" +
          (siSimple(p) ? '<button type="button" class="tbo-si">Sí</button>' : "") + '<button type="button" class="tbo-ver">Ver</button></li>'; }).join("") + "</ul>");
    nsContar();
    if (at) $$(".tbo-ns li", C.necesita).forEach(function (li) {
      var p = at[+li.getAttribute("data-i")], si = li.querySelector(".tbo-si");
      li.querySelector(".tbo-ver").addEventListener("click", function (e) { e.stopPropagation(); pendientes(""); });
      if (si) si.addEventListener("click", function (e) {
        e.stopPropagation(); li.classList.add("tbo-hecho"); nsContar();
        Promise.resolve(ALMA.pendienteResponder(p.id, "Sí")).then(function (r) { if (!r || r.ok === false) { li.classList.remove("tbo-hecho"); nsContar(); } }, function () { li.classList.remove("tbo-hecho"); nsContar(); });
      });
    });
    /* Avisos */
    var it = x.noti ? [].concat(x.noti.items || x.noti.lista || []) : null, nb = d.querySelector('#sa-nav-root [data-a="noti"] .san-badge'), nuevos = nb ? parseInt(nb.textContent, 10) || 0 : 0;
    C.avisos.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Avisos</span>' + (nuevos ? '<span class="tbo-pill" style="background:var(--tbo-c4)">' + nuevos + (nuevos === 1 ? " nuevo" : " nuevos") + "</span>" : "") + "</div>" +
      (!it ? falta("Los avisos todavía no llegan.") : !it.length ? falta("Sin avisos nuevos.") :
        '<ul class="tbo-lv tbo-av">' + it.slice(0, 3).map(function (n) { var h = n.ts ? H.texto(typeof n.ts === "number" || /^\d+$/.test(n.ts) ? +n.ts : n.ts) : ""; return "<li>" + (h ? "<b>" + horaHtml(h) + "</b>" : "") + "<span>" + esc(n.titulo || n.texto || "") + "</span></li>"; }).join("") + "</ul>");
    /* Tus áreas */
    var ars = x.areas && x.areas.areas;
    C.areas.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Tus áreas</span><span class="tbo-s">proyectos</span></div>' +
      (!ars || !ars.length ? falta("Tus áreas todavía no llegan.") :
        '<ul class="tbo-ar">' + ars.slice(0, 6).map(function (a) { var n = Array.isArray(a.proyectos) ? a.proyectos.length : +a.proyectos || 0; return '<li style="--e:' + colorArea(a.k) + '"><i></i><span>' + esc(a.n || a.k) + "</span>" + cuenta(n) + "</li>"; }).join("") + "</ul>");
    /* Agenda: lo próximo en grande y lo que sigue hoy */
    var ag = vida && vida.agenda && vida.agenda.eventos, ahora = Date.now();
    var ev = ag ? ag.filter(function (e) { var f = Date.parse(e.fin || ""); return !f || f > ahora; }) : null;
    C.agenda.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Agenda</span><span class="tbo-s">lo que sigue hoy</span></div>' +
      (!ev ? falta("La agenda todavía no llega.") : !ev.length ? falta("Hoy y mañana no tienes nada en tu agenda.") :
        '<div class="tbo-prox"><b>' + horaHtml(ev[0].h ? H.deTexto(ev[0].h) : "") + "</b><span><em>" + esc(ev[0].t || "") + "</em><small>" + esc(enCuanto(ev[0])) + "</small></span></div>" +
        '<ul class="tbo-lv tbo-agl">' + ev.slice(1, 4).map(function (e) { return "<li><b>" + (e.dia === "mañana" ? "mañana " : "") + horaHtml(e.h ? H.deTexto(e.h) : "") + "</b><span>" + esc(e.t || "") + "</span></li>"; }).join("") + "</ul>");
    /* Familia: el día de The Gentle Stoic Parent y la frase del día (Nuestro ritmo llega en T4) */
    var fa = vida && vida.familia;
    C.familia.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Familia</span><span class="tbo-s">hoy</span></div>' +
      (!fa || !(fa.lleva || fa.casa || fa.frase || fa.finde) ? falta("El día de la familia todavía no llega.") :
        '<div style="margin-top:8px">' + (fa.lleva ? '<div class="tbo-ev"><b>Lleva</b><span>' + esc(fa.lleva) + "</span></div>" : "") +
        (fa.casa ? '<div class="tbo-ev"><b>En casa</b><span>' + esc(fa.casa) + "</span></div>" : "") +
        (fa.finde ? '<div class="tbo-ev"><b>Finde</b><span>' + esc(fa.finde) + "</span></div>" : "") + "</div>" +
        (fa.frase ? '<q class="tbo-frase">' + esc(fa.frase) + "</q>" : ""));
    /* Sonando, Casa y Hoy en Spacio: lo que trae la acción «tablero» (pintarTablero, más abajo) */
    pintarTablero();
    /* La Imagen del día: la de la marca con la fecha (la obra del día llega en T9) */
    C.imagen.innerHTML = '<div class="tbo-foto"' + (T.img ? ' style="background-image:url(' + T.img + ')"' : "") + '></div><div class="tbo-pieFoto"><span>Imagen del día</span><b>' + esc(fecha(ZV)) + "</b><small>Spacio AM</small></div>";
    pintarClima();
  }
  function nsContar() {
    var c = T.el && $(".tbo-nsCnt"); if (!c) return;
    var n = $$(".tbo-ns li:not(.tbo-hecho)", T.cards.necesita).length; c.textContent = n ? n + (n === 1 ? " espera" : " esperan") : "todo al día";
  }
  /* ── T2 · El clima (acción «tablero»): el del lugar de Juan, con el nombre de la ciudad ── */
  var CIELO = {
    sol: '<g stroke="#EBC97C" stroke-width="3" stroke-linecap="round"><path d="M26 3v6M26 43v6M3 26h6M43 26h6M9.7 9.7l4.2 4.2M38.1 38.1l4.2 4.2M9.7 42.3l4.2-4.2M38.1 13.9l4.2-4.2"/></g><circle cx="26" cy="26" r="10" fill="#EBC97C"/>',
    solnube: '<circle cx="20" cy="20" r="9" fill="#EBC97C"/><path d="M16 40h22a8 8 0 0 0 0-16 11 11 0 0 0-21 3 7 7 0 0 0-1 13z" fill="#C9D3E3"/>',
    nube: '<path d="M12 40h26a9 9 0 0 0 0-18 12 12 0 0 0-23 3 8 8 0 0 0-3 15z" fill="#C9D3E3"/>',
    lluvia: '<path d="M12 32h26a9 9 0 0 0 0-18 12 12 0 0 0-23 3 8 8 0 0 0-3 15z" fill="#C9D3E3"/><path d="M18 38l-2 6M26 38l-2 6M34 38l-2 6" stroke="#9DB2D6" stroke-width="3" stroke-linecap="round"/>',
    luna: '<path d="M32 8a18 18 0 1 0 12 30A15 15 0 0 1 32 8z" fill="#E8E1D6"/>'
  };
  function pintarClima() {
    if (!T.el) return;
    var c = T.clima, l = $(".tbo-climaL", T.cards.guate);
    var html = !c ? falta("Sin clima por ahora.") :
      '<div class="tbo-clima"><svg class="tbo-sol" viewBox="0 0 52 52" aria-hidden="true">' + (CIELO[c.icono === "sol" && c.dia === 0 ? "luna" : c.icono] || CIELO.nube) + "</svg>" +
      '<span class="tbo-g">' + cuenta(Math.round(c.temp)) + "°</span>" +
      '<span class="tbo-s">' + esc(c.cielo || "") + (c.ciudad ? " · " + esc(c.ciudad) : "") + (typeof c.max === "number" && typeof c.min === "number" ? "<br>" + c.max + "° / " + c.min + "°" : "") + "</span></div>";
    if (l._h !== html) { l._h = html; l.innerHTML = html; }
  }
  /* ── Sonando, Casa y Hoy en Spacio: la acción «tablero» (apps-script/tableroalma.js). T.tb.llego: ya contestó una vez.
     Lo que no llega dice en una línea qué falta (nunca un dato de ejemplo). ── */
  var MUSICA_BOT = { previous: ['<path d="M7 6v12"/><path d="M18 6l-8 6 8 6z"/>', "Anterior"], play: ['<path d="M8 5l11 7-11 7z"/>', "Seguir"],
    pause: ['<path d="M8 5v14M16 5v14"/>', "Pausa"], next: ['<path d="M17 6v12"/><path d="M6 6l8 6-8 6z"/>', "Siguiente"] };
  function botonMusica(c) { return '<button type="button" class="tbo-mb" data-control="' + c + '" aria-label="' + MUSICA_BOT[c][1] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + MUSICA_BOT[c][0] + "</svg></button>"; }
  function horaGt(h) { var x = /^(\d\d):(\d\d)$/.exec(h || ""); return x ? +x[1] * 60 + +x[2] : -1; }
  function pintarTablero() {
    if (!T.el) return;
    var C = T.cards, tb = T.tb, H = hora(), m = tb.musica, ca = tb.casa, sp = tb.spacio;
    /* Sonando: la canción, el artista, dónde y ⏮ ⏯ ⏭ que actúan ahí mismo (musica_control, solo el principal) */
    C.sonando.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Sonando</span>' + (m && m.hay ? '<span class="tbo-s">' + (m.suena ? "suena" : "en pausa") + "</span>" : "") + "</div>" + (!tb.llego ? falta("Todavía no llega lo que suena.") : !m ? falta(tb.principal ? "Spotify no contestó esta vez." : "Lo que suena solo lo ve el administrador principal.") : m.error ? falta(m.aviso || "Spotify no está listo.") :
      (m.hay ? '<div class="tbo-son"><svg class="tbo-disco" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19"/><circle cx="20" cy="20" r="6"/><circle cx="20" cy="20" r="1.6"/></svg><span><em>' + esc(m.titulo || "Sin título") + "</em><small>" + esc([m.artista, m.donde].filter(Boolean).join(" · ")) + "</small></span></div>"
        : falta("Nada suena ahora." + (m.ultimo ? " Lo último fue en " + m.ultimo + "." : ""))) +
      '<div class="tbo-mbs">' + botonMusica("previous") + botonMusica(m.suena ? "pause" : "play") + botonMusica("next") + "</div>");
    $$(".tbo-mb", C.sonando).forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); musica(b.getAttribute("data-control")); }); });
    /* Casa: cuántas cosas prendidas y cada aparato con su estado recordado (kmCasa_, como el Kindle) */
    var lc = ca && ca.lista || [];
    C.casa.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Casa</span>' + (ca && ca.total ? '<span class="tbo-pill" style="background:var(--tbo-c2)">' + ca.prendidos + (ca.prendidos === 1 ? " prendido" : " prendidos") + "</span>" : "") + "</div>" + (!tb.llego ? falta("Todavía no llega lo de Casa.") : !ca ? falta(tb.principal ? "Casa no contestó esta vez." : "Casa solo la ve el administrador principal.") : !ca.total ? falta("No hay aparatos en Casa: agrégalos en Ajustes → Casa.") :
      '<ul class="tbo-lv tbo-casa">' + lc.slice(0, 4).map(function (x) { return '<li class="' + (x.on === true ? "tbo-on" : x.on === false ? "tbo-off" : "tbo-nose") + '"><i></i><span>' + esc(x.etiqueta) + (x.sala ? " <small>" + esc(x.sala) + "</small>" : "") + "</span><b>" + (x.on === true ? "Prendido" : x.on === false ? "Apagado" : "Sin saber") + "</b></li>"; }).join("") + "</ul>" +
      (ca.aviso ? '<div class="tbo-falta tbo-aviso">' + esc(ca.aviso) + "</div>" : ""));
    /* Hoy en Spacio: llegadas, salidas y limpiezas de hoy en Guatemala (números que cuentan) y lo que sigue */
    var ahoraG = H.partes(Date.now(), ZG), mg = ahoraG.h * 60 + ahoraG.m, TIPO = { llegada: "Llegada", salida: "Salida", limpieza: "Limpieza", mantenimiento: "Mantenimiento" };
    var sig = sp ? (sp.filas || []).filter(function (f) { return horaGt(f.hora) >= mg; }).slice(0, 3) : [];
    var num = function (n, t) { return '<div><b' + (n == null ? ">–" : ' data-cuenta="' + n + '">' + n) + "</b><small>" + t + "</small></div>"; };
    C.spacio.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Hoy en Spacio</span><span class="tbo-s">Guatemala ›</span></div>' + (!tb.llego ? falta("Todavía no llegan las llegadas, salidas y limpiezas.") : !sp ? falta("No pude leer las reservas ni las limpiezas de hoy.") :
      '<div class="tbo-nums">' + num(sp.llegadas, "llegan") + num(sp.salidas, "salen") + num(sp.limpiezas, "limpiezas") + "</div>" +
      (sig.length ? '<ul class="tbo-lv tbo-spl">' + sig.map(function (f) { return "<li><b>" + horaHtml(H.deTexto(f.hora)) + "</b><span>" + esc(TIPO[f.tipo] || "") + (f.apto ? " · " + esc(f.apto) : "") + (f.tecnico ? " · " + esc(f.tecnico) : "") + "</span></li>"; }).join("") + "</ul>"
        : (sp.filas || []).length ? '<div class="tbo-falta tbo-spf">Lo de hoy ya pasó.</div>' : ""));
    pintarMusica();
    musIsla();
  }
  /* La música en la isla con la app cerrada (Actividades en vivo, js/alma-actividad.js): lo que Alma pone a sonar en otro
     aparato (el Kindle, la compu, un parlante) sale en la isla con el disco y el ecualizador; al pararse, se quita. Si suena
     en este iPhone o iPad, iOS ya muestra el control de Spotify en la isla y no se duplica (ActividadReglas.musicaPropia). */
  function musIsla() {
    var AA = w.AlmaActividad, m = T.tb.musica;
    if (!AA || !T.tb.llego || !m || m.error) return;   // sin saber qué suena (todavía no llega, Spotify no contestó), la isla queda como está
    var suena = !!(m.hay && m.suena), aqui = /\b(iphone|ipad)\b/i.test(m.donde || "");
    if (!suena || aqui) { AA.quitar("musica"); return; }
    AA.poner("musica", { titulo: "Música", linea: [m.titulo || "Sonando con Alma", m.artista].filter(Boolean).join(" · "), fuente: "alma", nivel: 1, pagina: "/alma/inicio.html?tablero=musica" });
  }
  /* La pantalla Música: la portada grande (o un disco si Spotify no la da), si suena y dónde, el título, el artista, ⏮ ⏯ ⏭ y
     lo último que sonó. Solo repinta si algo cambió (los botones no parpadean). */
  function musBoton(c, cls) { return '<button type="button" class="' + (cls || "") + '" data-control="' + c + '" aria-label="' + MUSICA_BOT[c][1] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + MUSICA_BOT[c][0] + "</svg></button>"; }
  /* ── La pantalla Lectura: la Lectura de la semana del Kindle (acción «tablero_lectura», apps-script/tableroalma.js), nunca
     otra fuente. T.lec: { v (la versión que ya está), d (la edición), t0 (cuándo se pidió), trae, msg, abierta: [tema, pieza]
     o null, textos: { "t.p": texto completo } }. Se pide al entrar a Lectura y como mucho cada 10 min. ── */
  function lecCargar() {
    var L = T.lec = T.lec || { v: "", d: null, t0: 0, trae: false, msg: "", abierta: null, textos: {} };
    if (L.trae || (L.t0 && Date.now() - L.t0 < 600000)) return;
    L.trae = true;
    hub("tablero_lectura", { v: L.v }).then(function (r) {
      L.trae = false; L.t0 = Date.now();
      if (!r || !r.ok) { L.msg = (r && r.error) || "La Lectura no contestó esta vez."; pintarLectura(); return; }
      L.msg = "";
      if (r.principal === false) { L.d = null; L.msg = "La Lectura de la semana es del administrador principal."; }
      else if (r.vacia) { L.d = null; L.msg = "Todavía no hay Lectura de esta semana: se arma el sábado por la mañana."; }
      else if (!r.igual) { if (L.v && L.v !== r.version) { L.abierta = null; L.textos = {}; } L.v = r.version; L.d = r; }
      pintarLectura();
    }, function () { L.trae = false; L.msg = "La Lectura no contestó esta vez."; pintarLectura(); });
  }
  function lecFecha(ts) { ts = Number(ts); return ts > 0 ? String(hora().fecha(ts, ZV, { day: "numeric", month: "short" }) || "").replace(".", "") : ""; }
  function lecFoto(u, cls) { return /^https:\/\/[^\s"'<>]+$/.test(u || "") ? '<div class="tbo-lec-foto' + (cls || "") + '"><img src="' + esc(u) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>' : ""; }
  function lecDe(q, tema) { return [tema, q.fuente, lecFecha(q.fecha)].filter(Boolean).map(esc).join(" · "); }
  function pintarLectura() {
    var el = T.el && $(".tbo-lec-in"); if (!el) return;
    var L = T.lec || {}, d = L.d, html;
    var cab = '<header class="tbo-mus-cab"><h1>Lectura</h1><span>' + (d ? "Edición " + esc(d.n) + " · " + esc(d.rango || "") : "La Lectura de la semana") + "</span></header>";
    if (!d) html = cab + '<div><span class="tbo-mus-k">' + (L.msg ? "Lectura" : "Un momento") + '</span><p class="tbo-lec-nota" style="margin-top:12px">' + esc(L.msg || "Abriendo la Lectura de la semana…") + "</p></div>";
    else if (L.abierta && d.temas[L.abierta[0]] && d.temas[L.abierta[0]].piezas[L.abierta[1]]) {
      var tm = d.temas[L.abierta[0]], q = tm.piezas[L.abierta[1]], k = q.t + "." + q.p, tx = L.textos[k];
      html = '<article class="tbo-lec-art"><button type="button" class="tbo-lec-volver" data-lec="volver"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Volver</button>' +
        '<div><span class="tbo-lec-de">' + lecDe(q, tm.nombre) + "</span><h2>" + esc(q.titulo) + "</h2>" + (q.bajada ? '<p class="tbo-lec-baj">' + esc(q.bajada) + "</p>" : "") + "</div>" +
        lecFoto(q.foto) +
        '<div class="tbo-lec-txt">' + (q.resumen ? '<p class="tbo-lec-res">' + esc(q.resumen) + "</p>" : "") +
        (typeof tx === "string" ? (tx ? tx.split("\n\n").map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") : '<p class="tbo-lec-nota">No pude traer el artículo completo.</p>') : "") + "</div>" +
        (q.completo && typeof tx !== "string" ? '<button type="button" class="tbo-lec-leer" data-lec="leer"' + (L.leyendo ? " disabled" : "") + ">" + (L.leyendo ? "Abriendo…" : "Leer completo") + "</button>" : "") +
        "</article>";
    } else {
      var des = null;
      d.temas.forEach(function (t, i) { t.piezas.forEach(function (q, j) { if (!des && q.foto) des = [i, j]; }); });
      if (!des) des = [0, 0];
      var dt = d.temas[des[0]], dq = dt.piezas[des[1]], fd = lecFoto(dq.foto);
      html = cab +
        '<button type="button" class="tbo-lec-des' + (fd ? "" : " tbo-sin") + '" data-t="' + des[0] + '" data-pz="' + des[1] + '">' + fd +
          '<div><span class="tbo-mus-k">' + esc(dt.nombre) + "</span><h2>" + esc(dq.titulo) + "</h2>" + (dq.bajada ? '<p class="tbo-lec-baj">' + esc(dq.bajada) + "</p>" : "") +
          '<span class="tbo-lec-mas">Leer ›</span></div></button>' +
        d.temas.map(function (t, i) {
          return '<div class="tbo-mus-sec">' + esc(t.nombre) + '</div><div class="tbo-lec-tema"><div class="tbo-lec-lista">' + t.piezas.map(function (q, j) {
            return '<button type="button" class="tbo-lec-p" data-t="' + i + '" data-pz="' + j + '">' + lecFoto(q.foto) + '<span class="tbo-lec-de">' + lecDe(q, "") + "</span><b>" + esc(q.titulo) + "</b>" + (q.bajada ? "<small>" + esc(q.bajada) + "</small>" : "") + "</button>";
          }).join("") + "</div></div>";
        }).join("");
    }
    if (el._h === html) return;
    el._h = html; el.innerHTML = html;
  }
  function lecToque(e) {
    var L = T.lec; if (!L || !L.d) return;
    var b = e.target.closest("[data-pz],[data-lec]"); if (!b) return;
    var pan = $(".tbo-lec");
    if (b.getAttribute("data-lec") === "volver") { var y = L.y || 0; L.abierta = null; pintarLectura(); if (pan) pan.scrollTop = y; return; }
    if (b.getAttribute("data-lec") === "leer") { lecTexto(); return; }
    L.y = pan ? pan.scrollTop : 0; L.abierta = [+b.getAttribute("data-t"), +b.getAttribute("data-pz")]; pintarLectura(); if (pan) pan.scrollTop = 0;
  }
  /* «Leer completo»: el artículo entero de esa pieza, una vez (queda en T.lec.textos) */
  function lecTexto() {
    var L = T.lec, a = L && L.abierta, q = a && L.d && L.d.temas[a[0]] && L.d.temas[a[0]].piezas[a[1]];
    if (!q || L.leyendo) return;
    var k = q.t + "." + q.p; L.leyendo = true; pintarLectura();
    hub("tablero_lectura", { v: L.v, t: q.t, p: q.p }).then(function (r) {
      L.leyendo = false; L.textos[k] = r && r.ok && typeof r.texto === "string" ? r.texto : ""; pintarLectura();
    }, function () { L.leyendo = false; L.textos[k] = ""; pintarLectura(); });
  }
  function pintarMusica() {
    if (!T.el) return;
    holoVa(); entHoloVa();   // la lámina de Jam Studio o la de Entretenimiento, si están a la vista (no hace nada si ya corre)
    var el = $(".tbo-mus-son"), fe = $(".tbo-mus-fecha"), tb = T.tb, m = tb.musica, html;
    if (fe) { var ft = fecha(ZV); if (fe.textContent !== ft) fe.textContent = ft; }
    var disco = '<div class="tbo-mus-por"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19"/><circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="6"/><circle cx="20" cy="20" r="1.4"/></svg></div>';
    var portada = function (u) { return MUS_PORTADA.test(u || "") ? '<div class="tbo-mus-por"><img src="' + esc(u) + '" alt="" decoding="async"></div>' : disco; };
    var ctl = function (suena) { return '<div class="tbo-mus-ctl">' + musBoton("previous") + musBoton(suena ? "pause" : "play", "tbo-mus-pp") + musBoton("next") + '</div><div class="tbo-mus-msg" role="status"></div>'; };
    var ult = function () {
      var l = (m.recientes || []).filter(function (x) { return x && x.titulo && x.titulo !== m.titulo; }).slice(0, 3);
      return l.length ? '<div class="tbo-mus-ult"><span class="tbo-mus-k" style="color:#A39C94">Lo último que sonó</span><ol>' + l.map(function (x, i) { return "<li><i>" + (i + 1) + "</i><span>" + esc(x.titulo) + "</span>" + (x.artista ? "<small>" + esc(x.artista) + "</small>" : "") + "</li>"; }).join("") + "</ol></div>" : "";
    };
    var txt = function (k, t, sub) { return disco + '<div><span class="tbo-mus-k">' + esc(k) + '</span><h2 class="tbo-mus-tit">' + esc(t) + '</h2><p class="tbo-mus-aviso">' + esc(sub) + "</p></div>"; };
    if (!tb.llego) html = txt("Un momento", "Escuchando…", "Todavía no llega lo que suena.");
    else if (!m) html = txt("Spotify", tb.principal ? "Sin respuesta" : "Solo el principal", tb.principal ? "Spotify no contestó esta vez. Vuelvo a preguntar en un momento." : "Lo que suena solo lo ve el administrador principal: la cuenta de Spotify es la suya.");
    else if (m.error) html = txt("Spotify", "Spotify no está listo", m.aviso || "Spotify no está listo.");
    else if (!m.hay && (m.sugeridas || []).length) html = musSugerida(m, ult());
    else if (!m.hay) html = disco + '<div><span class="tbo-mus-k">Ahora</span><h2 class="tbo-mus-tit">Silencio</h2><p class="tbo-mus-art">Nada suena ahora' + (m.ultimo ? ". Lo último fue en " + esc(m.ultimo) : "") + ".</p>" + ctl(false) + ult() + "</div>";
    else html = portada(m.portada) + '<div><span class="tbo-mus-k">' + (m.suena ? "Sonando ahora" : "En pausa") + (m.donde ? " · en " + esc(m.donde) : "") + '</span><h2 class="tbo-mus-tit">' + esc(m.titulo || "Sin título") + '</h2><p class="tbo-mus-art">' + esc(m.artista || "") + "</p>" + ctl(m.suena) + ult() + "</div>";
    musFondo(m && !m.error && m.hay ? m.portada : "");
    if (!el || el._h === html) return;
    el._h = html; el.innerHTML = html;
    $$("[data-control]", el).forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); musica(b.getAttribute("data-control")); }); });
    $$("[data-sug]", el).forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); musPoner(b); }); });
    $$("[data-otra]", el).forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); T.musSug = (+b.getAttribute("data-otra") || 0) + 1; pintarMusica(); }); });
  }
  /* «Sugerida» (Juan, 14-dic-2026: «debería verse la música que está sonando o música sugerida»): cuando nada suena, una de
     la lista cerrada del Hub (MUSICA_SUGERIDAS_, kindlemusica.js: funk, soul y jazz instrumental al estilo de James Brown,
     como guía Alma), una distinta cada día; «Otra» pasa a la siguiente y «Ponerla» la pone (musica_control «sugerida», solo
     su número) */
  function musSugerida(m, ult) {
    var L = m.sugeridas, n = L.length, i = (((T.musSug == null ? Math.floor(Date.now() / 864e5) : T.musSug) % n) + n) % n, x = L[i];
    return '<div class="tbo-mus-por tbo-mus-sugP"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19"/><circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="6"/><circle cx="20" cy="20" r="1.4"/></svg></div>' +
      '<div><span class="tbo-mus-k">Sugerida · funk, soul y jazz instrumental</span><h2 class="tbo-mus-tit">' + esc(x.titulo) + '</h2><p class="tbo-mus-art">' + esc(x.artista) + "</p>" +
      '<p class="tbo-mus-aviso" style="margin-top:12px">Nada suena ahora' + (m.ultimo ? " (lo último fue en " + esc(m.ultimo) + ")" : "") + ". Para seguir con ritmo, al estilo de James Brown.</p>" +
      '<div class="tbo-mus-ctl"><button type="button" class="tbo-mus-poner" data-sug="' + i + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + MUSICA_BOT.play[0] + "</svg>Ponerla</button>" +
      '<button type="button" class="tbo-mus-otra" data-otra="' + i + '">Otra</button></div><div class="tbo-mus-msg" role="status"></div>' + ult + "</div>";
  }
  function musPoner(b) {
    var mm = $(".tbo-mus-msg"); b.disabled = true; if (mm) { mm.style.color = "#A39C94"; mm.textContent = "Poniéndola en Spotify…"; }
    Promise.resolve(hub("musica_control", { control: "sugerida", sugerida: +b.getAttribute("data-sug") })).then(function (r) {
      b.disabled = false;
      if (!r || r.ok === false) { if (mm) { mm.style.color = ""; mm.textContent = (r && r.error) || "Spotify no contestó esta vez."; } return; }
      if (mm) mm.textContent = r.hecho || "Sonando la sugerida.";
      clearTimeout(T.tMus); T.tMus = setTimeout(function () { T.climaT = 0; T.climaV = ""; traer(); }, 1200);
    }, function () { b.disabled = false; if (mm) { mm.style.color = ""; mm.textContent = "Spotify no contestó esta vez."; } });
  }
  /* el fondo de Música: la portada muy difuminada detrás (una capa chica que se agranda: barata de pintar) */
  function musFondo(u) {
    var i = $(".tbo-musFondo i"); if (!i) return;
    var ok = MUS_PORTADA.test(u || ""), v = ok ? 'url("' + u + '")' : "";
    if (i._u !== v) { i._u = v; if (ok) i.style.backgroundImage = v; }
    i.classList.toggle("tbo-on", ok);
  }
  /* Las entradas de «Hacer música»: Jam Studio (alma/musica-estudio.html) y Aprender (alma/musica-aprender.html) son páginas; lo demás, su prueba directa */
  function musEntrar(k) {
    if (k === "estudio") { location.href = hubUrl("alma/musica-estudio.html"); return; }
    if (k === "aprender") { location.href = hubUrl("alma/musica-aprender.html"); return; }   // Decisión 229 (docs/decisiones/229-aprender-piano.md)
    var id = MUS_PRUEBA[k]; if (!id) return;
    var ok = false; try { ok = !!(w.SANav && SANav.prueba && SANav.prueba(id)); } catch (e) {}
    if (!ok) location.href = hubUrl("alma/prueba.html?id=" + encodeURIComponent(id).replace(/%3A/gi, ":"));   // la prueba, directo (alma/prueba.html)
  }
  /* ── Jam Studio, la tarjeta holográfica (Juan, 14-dic-2026: «Jam Studio debería estar highlighted, llamar la atención y
     hacer una invitación con los efectos holográficos que le aplicamos al Island Bar. Muy llamativo; tiene que verse
     diferente»). El efecto C · Tarjeta holo del banco de la isla: la lámina (rayos arcoíris, brillo de cromo, aro) sigue la
     inclinación: el sensor del aparato (devicemotion, con el permiso que el Tablero ya pidió al abrir), el dedo o el mouse;
     sin nada de eso, se balancea sola. Corre en el único bucle del Tablero (tarea) y solo con Música abierta, la tarjeta a
     la vista (IntersectionObserver) y la página visible; con «reducir movimiento», la lámina queda quieta. ── */
  function musJam(x) {
    return '<button type="button" class="tbo-jam" data-ent="' + x[0] + '" aria-label="' + x[1] + ": " + x[4] + " " + x[3] + '">' +
      '<span class="tbo-jam-lam" aria-hidden="true"></span><span class="tbo-jam-velo" aria-hidden="true"></span><span class="tbo-jam-aro" aria-hidden="true"></span>' +
      '<i class="tbo-jam-chip"><i></i>En vivo</i><b>' + x[1] + '</b><i class="tbo-jam-inv">' + x[4] + "</i><small>" + x[2] + "</small><em>" + x[3] + " ›</em></button>";
  }
  var HO = { el: null, tx: .35, ty: -.2, dedo: null, sen: null, tSen: 0, base: null, vis: false, corre: false, t0: 0 };
  function holoArma() {
    var el = HO.el = $(".tbo-jam"), pan = $(".tbo-mus"); if (!el || RM) return;
    if (w.IntersectionObserver) new IntersectionObserver(function (es) { HO.vis = es[es.length - 1].isIntersecting; holoVa(); }).observe(el);
    else HO.vis = true;
    var cl = function (v) { return Math.max(-1, Math.min(1, v)); };
    var sigue = function (e) { var r = el.getBoundingClientRect(); if (!r.width) return; HO.dedo = [cl((e.clientX - r.left) / r.width * 2 - 1), cl((e.clientY - r.top) / r.height * 2 - 1)]; holoVa(); };
    /* el mouse en toda la pantalla Música (en la computadora la lámina responde desde lejos); el dedo sobre la tarjeta */
    pan.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.target.closest(".tbo-jam")) sigue(e); }, { passive: true });
    el.addEventListener("pointerdown", sigue, { passive: true });
    ["pointerleave", "pointercancel"].forEach(function (n) { pan.addEventListener(n, function () { HO.dedo = null; }, { passive: true }); });
    el.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") HO.dedo = null; }, { passive: true });
    w.addEventListener("devicemotion", function (e) {
      var g = e && e.accelerationIncludingGravity; if (!g || g.x == null || !T.abierto || (T.p !== "musica" && T.p !== "entretenimiento")) return;
      if (!HO.base) HO.base = [g.x, g.y];
      HO.base[0] += (g.x - HO.base[0]) * .01; HO.base[1] += (g.y - HO.base[1]) * .01;   // el «derecho» se acomoda despacio a cómo lo sostiene
      HO.sen = [cl((g.x - HO.base[0]) / 3), cl((g.y - HO.base[1]) / 3)]; HO.tSen = w.performance ? performance.now() : Date.now(); holoVa(); entHoloVa();
    }, { passive: true });
    d.addEventListener("visibilitychange", holoVa);
  }
  function holoVa() { if (!RM && HO.el && !HO.corre && HO.vis && T.abierto && T.p === "musica" && !d.hidden) { HO.corre = true; HO.t0 = 0; tarea(holoPaso); } }
  function holoPaso(now) {
    if (!HO.el || !HO.vis || !T.abierto || T.p !== "musica" || d.hidden) { HO.corre = false; return false; }
    var dt = HO.t0 ? Math.min(.05, (now - HO.t0) / 1000) : 0, t = now / 1000, g; HO.t0 = now;
    if (HO.dedo) g = HO.dedo; else if (HO.sen && now - HO.tSen < 1500) g = HO.sen; else g = [Math.sin(t * .7) * .8, Math.sin(t * .43 + 1) * .55];
    var k = Math.min(1, dt * 5); HO.tx += (g[0] - HO.tx) * k; HO.ty += (g[1] - HO.ty) * k;
    HO.el.style.setProperty("--hx", HO.tx.toFixed(3)); HO.el.style.setProperty("--hy", HO.ty.toFixed(3));
    return true;
  }
  /* ⏮ ⏯ ⏭: actúa ahí mismo; ⏯ cambia al instante y lo de verdad llega con el Tablero de nuevo (un momento después) */
  function musica(control) {
    var m = T.tb.musica; if (!m || m.error) return;
    if (control === "play" || control === "pause") { m.suena = control === "play"; pintarTablero(); }
    Promise.resolve(hub("musica_control", { control: control })).then(function (r) {
      if (r && r.ok === false && r.error) { var s = $(".tbo-son small", T.cards.sonando) || $(".tbo-falta", T.cards.sonando); if (s) s.textContent = r.error; var mm = $(".tbo-mus-msg"); if (mm) mm.textContent = r.error; }
      clearTimeout(T.tMus); T.tMus = setTimeout(function () { T.climaT = 0; T.climaV = ""; traer(); }, 1200);
    }, function () {});
  }
  /* ── Casa (Juan, 12-dic-2026: «Casa, para controlar la casa, que ahorita en el iPad no está funcionando»): la pantalla
     completa del Tablero con los botones de Ajustes → Casa (apps-script/casa.js, «casaLista»), por sala. Tocar uno manda su
     comando por el puente de la casa («casaComando»: el Hub vuelve a revisar que sea el administrador principal y saca la
     frase de la hoja, nunca de aquí) y dice lo que contestó el Asistente. Configurar los botones sigue en alma/casa.html. ── */
  function casaCargar() {
    if (!T.el || T.casaPide) return;
    var C = $(".tbo-cSalas"); if (!T.casa) C.innerHTML = falta("Trayendo los botones de Casa…");
    T.casaPide = true;
    Promise.resolve(hub("casaLista")).then(function (r) { T.casaPide = false; casaPintar(r); }, function () { T.casaPide = false; casaPintar(null); });
  }
  function casaPintar(r) {
    var C = $(".tbo-cSalas"); if (!C) return;
    if (!r || !r.ok) { if (!T.casa) C.innerHTML = falta((r && r.error) || "Casa no contestó esta vez. Vuelve a tocar Casa en un momento."); return; }
    T.casa = r.comandos || [];
    if (!T.casa.length) { C.innerHTML = falta("Todavía no hay botones. Agrégalos en Ajustes de Casa."); return; }
    var salas = [], por = {};
    T.casa.forEach(function (x) { var s = x.sala || "Casa"; if (!por[s]) { por[s] = []; salas.push(s); } por[s].push(x); });
    C.innerHTML = (r.puente && r.puente.listo === false ? falta(r.puente.falta || "El puente de la casa todavía no está listo: revísalo en Ajustes de Casa.") : "") +
      salas.map(function (s) {
        return '<div class="tbo-cSala"><h3>' + esc(s) + '</h3><div class="tbo-cBtns">' + por[s].map(function (x) {
          return '<button type="button" class="tbo-cBtn" data-id="' + esc(x.comando_id) + '">' + esc(x.etiqueta) + "</button>"; }).join("") + "</div></div>";
      }).join("");
    $$(".tbo-cBtn", C).forEach(function (b) { b.addEventListener("click", function () { casaMandar(b); }); });
  }
  function casaMandar(b) {
    var res = $(".tbo-cRes"), id = b.getAttribute("data-id"); if (!id || b.disabled) return;
    b.disabled = true; b.classList.add("tbo-manda"); res.className = "tbo-cRes"; res.textContent = "Mandando «" + b.textContent + "»…";
    Promise.resolve(hub("casaComando", { comando_id: id })).then(function (r) {
      b.disabled = false; b.classList.remove("tbo-manda");
      if (!r || !r.ok) { res.textContent = (r && r.error) || "No se pudo. Intenta de nuevo."; res.className = "tbo-cRes tbo-mal"; return; }
      res.textContent = (r.texto || "Listo.") + (r.respuesta ? " · «" + r.respuesta + "»" : "");
      res.className = "tbo-cRes" + (r.resultado === "no_cumplido" ? " tbo-mal" : "");
      T.climaT = 0; traer();   // el estado de Casa del Tablero, al día
    }, function () { b.disabled = false; b.classList.remove("tbo-manda"); res.textContent = "No pude conectar con el Hub."; res.className = "tbo-cRes tbo-mal"; });
  }
  function hub(action, body) {
    if (T.cfg.hub) return Promise.resolve(T.cfg.hub(action, body));
    var dst = w.ALMA && ALMA.destino ? ALMA.destino() : null, ses = w.SAAuth && SAAuth.session ? SAAuth.session() : null;
    if (!dst || !dst.url || !ses) return Promise.resolve(null);
    return fetch(dst.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: action, token: dst.token, session: ses }, body || {})) }).then(function (r) { return r.json(); });
  }
  /* una sola llamada al abrir (y como mucho cada 10 min mientras está abierto); con la huella, si nada cambió, nada viaja.
     Con el Tablero cerrado, la Tarjeta de la hora del inicio también necesita el clima: una llamada al llegar y como mucho
     cada 30 min. Si el Hub contestó que no (no es administrador), no vuelve a preguntar hasta la próxima vuelta. */
  var MUS_CADA = 20000;   // con Música a la vista, lo que suena se pregunta cada 20 s (la caché del Hub es de 8 s)
  function traer() {
    if (T.trae || Date.now() - T.climaT < (T.abierto ? (T.p === "musica" ? MUS_CADA : 600000) : 1800000)) return;
    T.trae = true;
    hub("tablero", { v: T.climaV }).then(function (r) {
      T.trae = false; if (r) T.climaT = Date.now(); if (!r || !r.ok) return;
      var antes = T.tb.llego; T.tb.llego = true;
      if (r.igual) { if (!antes) pintarTablero(); else musIsla(); return; }   // lo mismo: la isla solo mueve su ecualizador
      T.climaV = r.v || ""; T.clima = r.clima || null; pintarClima(); thClima(); contar(T.cards.guate);
      T.tb.musica = r.musica || null; T.tb.casa = r.casa || null; T.tb.spacio = r.spacio || null; T.tb.principal = !!r.principal;
      var sp0 = T.tb.sp0, sp1 = JSON.stringify(T.tb.spacio && [T.tb.spacio.llegadas, T.tb.spacio.salidas, T.tb.spacio.limpiezas]); T.tb.sp0 = sp1;
      pintarTablero(); if (sp0 !== sp1) contar(T.cards.spacio);
    }, function () { T.trae = false; });
  }

  /* ── Acomodar los bloques ── */
  /* Dónde va cada bloque en un Inicio del tablero de W × H (sin tocar la página: también lo usan las pruebas) */
  function plano(W, H, tel) {
    var a = ACOMODOS[T.aco], hs = {}, alto = 0, piso2 = 0;
    if (tel) a.grupos.forEach(function (g, i) { var y0 = a.pisoTel && i ? alto + a.pisoTel : 0, e = empacarTel(i, W, y0); if (i) piso2 = y0; alto = Math.max(alto, y0 + e._alto); for (var k in e) if (k !== "_alto") hs[k] = e[k]; });
    else a.grupos.forEach(function (g, i) { var e = empacar(i, W, H); for (var k in e) hs[k] = e[k]; });
    return { hs: hs, alto: alto, piso2: piso2, gua: a.gua || "" };
  }
  function colocar() {
    if (!T.el) return;
    var ini = $(".tbo-ini"), W = ini.clientWidth, H = ini.clientHeight; if (!W || !H) return;
    if (T.tel) W = $(".tbo-pista").clientWidth || W;
    var a = ACOMODOS[T.aco], P = plano(W, H, T.tel), hs = P.hs, alto = P.alto, piso2 = P.piso2;
    T.el.setAttribute("data-acomodo", T.aco);
    var V = T.cards.valencia, G = T.cards.guate, dentro = a.gua === "dentro", pista = $(".tbo-pista");
    if (dentro && G.parentNode !== V) V.appendChild(G);
    if (!dentro && G.parentNode === V) pista.insertBefore(G, V.nextSibling);
    G.classList.toggle("tbo-dentro", dentro); V.classList.toggle("tbo-conGua", dentro);
    BLOQUES.forEach(function (k) {
      var el = T.cards[k], h = hs[k];
      if (k === "guate" && dentro) { el.removeAttribute("style"); el.style.setProperty("--i", "1"); el.classList.remove("tbo-sin", "tbo-fuera"); return; }
      el.classList.toggle("tbo-sin", !h);   // B no lleva el bloque de la imagen: va de fondo
      if (!h) return;
      el.style.left = h.x + "px"; el.style.top = h.y + "px"; el.style.width = h.w + "px"; el.style.height = h.h + "px";
      if (el.getAttribute("data-tam") !== h.tam) el.setAttribute("data-tam", h.tam);
      el._g = h.g;
    });
    if (a.piso) $(".tbo-pieDia").style.top = (T.tel ? piso2 - a.pisoTel / 2 - 12 : (H - a.piso) / 2 + (a.piso - 22) / 2) + "px";
    $(".tbo-relleno").style.top = T.tel ? (alto + 24) + "px" : "0";
    /* en el iPad la pista se desliza entera; en el teléfono cada bloque ya trae su página en x (empacarTel) */
    pista.style.transform = !T.tel && a.paginas && T.pag ? "translateX(" + (-T.pag * (W + 40)) + "px)" : "";
    paginaVisible();
  }
  /* En C, la página que no se ve no se pinta (después de deslizarse) */
  function paginaVisible() {
    clearTimeout(T.pv); var a = ACOMODOS[T.aco];
    BLOQUES.forEach(function (k) { var el = T.cards[k]; if (!a.paginas || el._g === T.pag) el.classList.remove("tbo-fuera"); });
    if (a.paginas) T.pv = setTimeout(function () { BLOQUES.forEach(function (k) { var el = T.cards[k]; if (el._g !== T.pag && !el.classList.contains("tbo-dentro")) el.classList.add("tbo-fuera"); }); }, 650);
    $$(".tbo-puntos button").forEach(function (b, i) { b.setAttribute("aria-selected", i === T.pag ? "true" : "false"); });
  }
  function pagina(n) { if (T.aco !== "c") return; n = n ? 1 : 0; if (n === T.pag) return; T.pag = n; colocar(); }
  function acomodo(k) {
    if (!ACOMODOS[k]) return T.aco;
    var cambia = k !== T.aco; T.aco = k; T.pag = 0;
    try { localStorage.setItem("alma_tablero_acomodo", k); } catch (e) {}
    if (T.el) { $$(".tbo-aco button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-aco") === k ? "true" : "false"); }); colocar(); if (cambia && T.abierto) entrar(); }
    return k;
  }
  /* ── Motion Insignia (Juan, 10-dic-2026): en el iPad, la píldora de la opción elegida viaja como gota por el menú de la
     izquierda; en el teléfono lo hace la Gota del Tablero (más abajo). Decisión 029 (docs/decisiones/029-motion-insignia.md).
     La píldora y la entrada de pantalla salen de ds/movimiento.js (SAMov.insignia y SAMov.pantalla): aquí solo se dice a
     dónde van. ── */
  function botonDe(p) { return $('.tbo-tira [data-p="' + p + '"]'); }
  /* la elegida del menú en su lugar, sin animar (al abrir y al cambiar de tamaño o de forma) */
  function seleccion() { if (T.el && T.menu) T.menu.elegir(idxDe(T.p || "inicio"), { animar: false }); }
  function ir(p, desdeBarra) {
    if (!T.el) return;
    if (p === "cocina") { location.href = "/alma/cocina.html"; return; }   // la Cocina es su página (el Libro de la Cocina), no una pantalla del Tablero
    var id = HECHAS[p] ? p : "otra", antes = T.p, vieja = $(".tbo-pantalla.tbo-on"); T.p = p;
    if (id === "otra") { var nm = APPS[p]; $(".tbo-otra b").textContent = nm ? nm.nombre : p; $(".tbo-otra span").textContent = (FALTA_P[p] || (nm && nm.falta) || "") + " Llega pronto al Tablero."; }
    if (id === "casa") casaCargar();
    entVa(id === "entretenimiento");
    T.el.setAttribute("data-pantalla", id);
    if (id === "musica") { pintarMusica(); traer(); holoVa(); }
    if (id === "lectura") { pintarLectura(); lecCargar(); }
    $$(".tbo-rail [data-p]").forEach(function (b) { var on = b.getAttribute("data-p") === p; b.classList.toggle("tbo-on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (id === "notas" && w.AlmaNotas) AlmaNotas.montar($('.tbo-pantalla[data-p="notas"]'));   // js/alma-notas.js
    /* el menú sigue a lo elegido también desde el API, las tarjetas y Ajustes (con su movimiento al azar si está abierto) */
    if (T.menu && !desdeBarra) T.menu.elegir(idxDe(p), { animar: T.abierto });
    $$(".tbo-pantalla").forEach(function (s) { s.classList.toggle("tbo-on", s.getAttribute("data-p") === id); });
    var nueva = $(".tbo-pantalla.tbo-on"), b = botonDe(p);
    var cambio = T.abierto && antes !== p;
    if (cambio) {
      if (w.SAMov && SAMov.pantalla) SAMov.pantalla(vieja !== nueva ? vieja : null, nueva, idxDe(p) < idxDe(antes) ? -1 : 1);
      sube(nueva);
      if (id === "inicio") contar($(".tbo-ini"));
    } else if (id === "inicio" && T.abierto) entrar();
  }
  /* El efecto A del menú (Decisión 033): el icono elegido brinca y los bloques de la pantalla nueva suben uno tras otro */
  /* La clase se quita cuando terminan de verdad sus animaciones (las del elemento y las de adentro), nunca con un reloj */
  function repite(el, cls) {
    if (!el || RM) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    var k = el.__tboRep = (el.__tboRep || 0) + 1;
    var an = el.getAnimations ? el.getAnimations({ subtree: true }) : [];
    Promise.all(an.map(function (a) { return a.finished.catch(function () {}); })).then(function () { if (el.__tboRep === k) el.classList.remove(cls); });
  }
  function sube(pant) { if (!pant) return; var ini = $(".tbo-ini"); if (ini) ini.classList.remove("tbo-entra"); repite(pant, "tbo-sube"); }
  /* La entrada: los bloques caen en su lugar uno tras otro y los números cuentan */
  function entrar() {
    var ini = $(".tbo-ini"); if (RM) return;
    ini.classList.remove("tbo-entra"); void ini.offsetWidth; ini.classList.add("tbo-entra");
    clearTimeout(T.te); T.te = setTimeout(function () { ini.classList.remove("tbo-entra"); }, 2600);
    contar(ini);
  }
  function contar(cont) {
    if (RM || !cont) return;
    var els = $$("[data-cuenta]", cont); if (!els.length) return;
    var t0 = null, dur = 1300, esp = 450;
    els.forEach(function (el) { el.textContent = "0"; });
    tarea(function (t) {
      if (t0 === null) t0 = t; var k = Math.min(1, Math.max(0, (t - t0 - esp) / dur)), e = 1 - Math.pow(1 - k, 3);
      els.forEach(function (el) { el.textContent = String(Math.round(+el.getAttribute("data-cuenta") * e)); });
      return k < 1;
    });
  }

  /* el lugar de la pantalla p en el menú del Tablero (Ajustes no está en el menú: queda elegido el Tablero) */
  function idxDe(p) { var L = T.menu ? T.menu.botones() : []; for (var i = 0; i < L.length; i++) if (L[i].getAttribute("data-p") === p) return i; return 0; }
  /* al abrir o al cambiar de forma: el menú se mide y se acomoda (fila abajo, columna de lado; en el teléfono de lado crece
     hacia arriba, desde la roca), sin animación */
  function barraTel() {
    if (!T.el || !T.menu) return;
    /* la misma escala que el menú del inicio (--ini-k) y, acostado, la columna crece desde abajo, como en el inicio */
    T.menu.escala(biEscala()).eje(T.lado ? "y" : "x", T.lado);
  }


  function mezcla(a, b, t) { return a + (b - a) * t; }
  function rect(el) { var b = el && el.getBoundingClientRect(); return b && b.width ? { x: b.left, y: b.top, w: b.width, h: b.height } : null; }
  function boton() { return d.getElementById("tb-b-tablero"); }
  /* El botón crece hasta llenar la pantalla con el Motion Insignia (SAMov.crece, Juan 10-dic-2026, #1514) y el menú aparece
     dentro y asienta; al cerrar, la pantalla se encoge de vuelta al botón. La gota va en la capa de la roca, encima del
     Tablero y debajo de la roca. */
  function llegaRail() { var rail = $(".tbo-rail"); if (!rail) return; rail.classList.remove("tbo-llega"); void rail.offsetWidth; rail.classList.add("tbo-llega"); setTimeout(function () { rail.classList.remove("tbo-llega"); }, 1100); }
  function morf(abre, listo) {
    if (T.morf) T.morf.fin();
    var html = d.documentElement, b = boton(), capa = T.el && T.el.parentNode;
    var suelta = function () { html.classList.remove("tbo-morf"); };
    if (RM || !w.SAMov || !SAMov.crece || !rect(b) || !capa) { T.morf = null; suelta(); if (abre) llegaRail(); if (listo) listo(); return; }
    html.classList.add("tbo-morf");
    var color = String(getComputedStyle(html).getPropertyValue("--tbo-crece") || "").trim() || "#EFE9E4";
    T.morf = SAMov.crece(b, capa, { abre: abre, color: color, despues: T.el, nombre: "Tablero",
      contenido: abre ? [$(".tbo-pantallas"), $(".tbo-rail")] : null,
      llega: function () { suelta(); llegaRail(); },
      listo: function () { T.morf = null; suelta(); if (listo) listo(); } });
  }
  /* ── La roca: se achica en su lugar y baja a su lugar abajo del menú (SANav.escena, que nunca la cambia de tamaño mientras
     viaja); al cerrar, vuelve a su lugar de siempre. Sigue siendo la roca: tocarla es hablar con Alma. ── */
  function rocaAbajo(giro) {
    if (T.cfg.roca && T.cfg.roca.bajar) return T.cfg.roca.bajar(rect($(".tbo-hueco")));
    if (!w.SANav || !SANav.escena) return;
    var h = rect($(".tbo-hueco")), W = d.documentElement.clientWidth || w.innerWidth, H = (w.visualViewport && w.visualViewport.height) || w.innerHeight;
    if (!h) return;
    /* el Giro: la roca va con un movimiento de la siesta (js/sa-nav.js: piedraGiro), desde donde quedó de verdad */
    if (giro) return SANav.escena({ x: (h.x + h.w / 2) / W, y: (h.y + h.h / 2) / H, s: T.tel ? 46 : 74, giro: true, desde: giro.desde, espera: giro.espera, llega: giro.llega, vuelta: giro.vuelta });
    SANav.escena({ x: (h.x + h.w / 2) / W, y: (h.y + h.h / 2) / H, s: T.tel ? 46 : 74 });   // ds/tokens/roca.json: «bandeja» 46 · «boton» 74
  }
  function rocaVuelve() {
    if (T.cfg.roca && T.cfg.roca.volver) return T.cfg.roca.volver();
    if (w.SANav && SANav.escena && !d.body.classList.contains("orbita-on")) SANav.escena(null);
  }

  /* ── EL GIRO (Juan, 11-dic-2026: «la roca guarda el menú, se lo lleva… y ahí lo redespliega: hacia arriba en horizontal,
     hacia la derecha al volver a vertical»; eligió la A, Acordeón, del banco «Giro: la roca se lleva el menú», y pidió que el
     viaje sea, al azar, uno de los movimientos de la siesta). Decisión 034 (docs/decisiones/034-giro-del-menu.md)
     · disposicion(W, H): de pie (más alto que ancho) la barra va abajo; acostado, una columna a la izquierda con la roca
       abajo. Igual en el teléfono, el iPad y la ventana de la computadora: en pantalla grande solo cambia la escala (el menú
       del iPad, con nombres y la roca de 74). Una sola función.
     · Al cambiar con el Tablero abierto (giro): 1) el menú se guarda en la roca, que queda donde estaba de verdad al girar
       el aparato (fotoMenu: la foto del menú de antes; girarFoto: girada como giró el aparato); 2) la roca viaja a su nueva
       esquina con un movimiento de la siesta al azar, nunca el mismo dos veces seguidas (SANav.escena con giro: js/sa-nav.js,
       rocaGiroCamino y rocaSiestaCamino); 3) ahí lo despliega. El guardado y el despliegue son SAMov.acordeon
       (ds/movimiento.js): aquí solo se dice dónde va cada botón. Mientras, el menú de verdad no se ve (html.tbo-girando) y lo
       dibuja un títere liviano (.tbo-tt: copias quietas de los botones y un solo vidrio) en el único bucle (tarea).
     · Con «reducir movimiento» o con Alma ocupada (SANav.libre) no hay viaje: el menú y la roca cambian de lugar y listo. ── */
  function disposicion(W, H) { return W > H ? "lado" : "abajo"; }
  function medidas() { return { W: d.documentElement.clientWidth || w.innerWidth, H: (w.visualViewport && w.visualViewport.height) || w.innerHeight }; }
  var GI = { foto: null, corre: null, camino: "" };
  function angulo() { if (typeof w.orientation === "number") return +w.orientation; var o = w.screen && w.screen.orientation; return o ? (o.angle === 270 ? -90 : +o.angle || 0) : 0; }
  /* una copia quieta de un botón con su aspecto de ahora (no depende de dónde esté): lo que el títere mueve */
  function calco(el, r, x) {
    x = x || {}; var cs = getComputedStyle(el), c = d.createElement("div"), st = c.style;
    c.className = "tbo-tt-i" + (x.gota ? " tbo-tt-gota" : ""); c.innerHTML = el.innerHTML;
    st.width = r.w + "px"; st.height = r.h + "px"; st.color = cs.color; st.font = cs.font; st.background = x.fondo || cs.backgroundColor;
    if (!x.gota) { st.borderRadius = cs.borderRadius; st.gridAutoFlow = cs.gridAutoFlow; } if (x.sombra) st.boxShadow = x.sombra;
    var sv = el.querySelectorAll("svg"), cv = c.querySelectorAll("svg"), sp = el.querySelectorAll("span"), cp = c.querySelectorAll("span");
    var op = el.classList.contains("sa-menu-op");   // un botón de SAMenu: el icono y el nombre van sueltos (sin sus lugares del menú)
    if (op) { st.gridAutoFlow = x.fila ? "column" : "row"; st.gap = x.fila ? "7px" : "2px"; st.alignItems = "center"; st.justifyContent = "center"; }
    for (var i = 0; i < cv.length; i++) { var q = sv[i].getBoundingClientRect(); if (op) cv[i].style.cssText = ""; cv[i].style.width = q.width + "px"; cv[i].style.height = q.height + "px"; cv[i].style.color = getComputedStyle(sv[i]).color; }
    for (var k = 0; k < cp.length; k++) { var qs = getComputedStyle(sp[k]); if (op) cp[k].style.cssText = ""; cp[k].className = ""; cp[k].style.display = op && +qs.opacity < .05 ? "none" : qs.display; cp[k].style.fontSize = qs.fontSize; cp[k].style.opacity = qs.opacity; if (op) cp[k].style.whiteSpace = "nowrap"; }
    return c;
  }
  /* La foto del menú: dónde está la roca (c), hacia dónde crece (d) y su lado (n), el vidrio (de u0 a u1 a lo largo y de v0 a
     v1 a lo ancho, desde la roca) y cada botón que se ve (u, v, su tamaño y su copia), del más cercano a la roca al más lejano. */
  function fotoMenu() {
    if (!T.el || !T.abierto) return null;
    /* el vidrio es el del menú (.tbo-tira, la píldora de SAMenu): el riel ya no tiene vidrio propio (Decisión 047) */
    var rail = $(".tbo-tira"), hu = rect($(".tbo-hueco")), rr = rect(rail), tr = rr, m = medidas(); if (!hu || !rr || !tr) return null;
    var c = { x: hu.x + hu.w / 2, y: hu.y + hu.h / 2 }, dd = T.lado ? { x: 0, y: -1 } : { x: 1, y: 0 }, nn = { x: -dd.y, y: dd.x };
    var U = function (x, y) { return (x - c.x) * dd.x + (y - c.y) * dd.y; }, V = function (x, y) { return (x - c.x) * nn.x + (y - c.y) * nn.y; };
    var us = [U(rr.x, rr.y), U(rr.x + rr.w, rr.y + rr.h)], vs = [V(rr.x, rr.y), V(rr.x + rr.w, rr.y + rr.h)];
    var cr = getComputedStyle(rail), ins = $(".tbo-tira .sa-menu-pil"), ci = ins && getComputedStyle(ins), it = [];
    var pon = function (el, r, x) { if (!el || !r) return; var px = r.x + r.w / 2, py = r.y + r.h / 2; it.push({ u: U(px, py), v: V(px, py), w: r.w, h: r.h, op: x && x.op != null ? x.op : 1, el: calco(el, r, x) }); };
    $$(".tbo-tira>button").forEach(function (b) {
      var r = rect(b), o = +getComputedStyle(b).opacity, px = r && r.x + r.w / 2, py = r && r.y + r.h / 2;
      if (!r || !(o > .05) || px < tr.x || px > tr.x + tr.w || py < tr.y || py > tr.y + tr.h) return;   // lo que la tira corta, no se ve
      var on = !!ci && b.getAttribute("aria-selected") === "true";
      pon(b, r, { op: o, fondo: on ? ci.backgroundColor : "", sombra: on ? ci.boxShadow : "" });
    });
    pon($(".tbo-volver"), rect($(".tbo-volver")));
    it.sort(function (a, b) { return a.u - b.u; });
    return { W: m.W, H: m.H, ang: angulo(), c: c, d: dd, n: nn, u0: Math.min(us[0], us[1]), u1: Math.max(us[0], us[1]), v0: Math.min(vs[0], vs[1]), v1: Math.max(vs[0], vs[1]),
      s: T.tel ? 46 : 74, vidrio: { fondo: cr.backgroundColor, filtro: cr.backdropFilter || cr.webkitBackdropFilter || "", sombra: cr.boxShadow }, it: it };
  }
  /* La foto de antes, puesta en la pantalla de ahora como giró el aparato (dir: −1 contra el reloj, +1 con el reloj, 0 la
     ventana que cambió de forma): la roca queda donde estaba de verdad y el menú sigue pegado a su orilla; los botones, derechos. */
  function girarFoto(f, dir, m) {
    var rv = function (p) { return dir > 0 ? { x: -p.y, y: p.x } : dir < 0 ? { x: p.y, y: -p.x } : { x: p.x, y: p.y }; };
    var q = rv({ x: f.c.x - f.W / 2, y: f.c.y - f.H / 2 }), c = dir ? { x: q.x + m.W / 2, y: q.y + m.H / 2 } : { x: f.c.x / f.W * m.W, y: f.c.y / f.H * m.H };
    var g = {}; for (var k in f) g[k] = f[k];
    g.W = m.W; g.H = m.H; g.c = { x: Math.max(0, Math.min(m.W, c.x)), y: Math.max(0, Math.min(m.H, c.y)) }; g.d = rv(f.d); g.n = rv(f.n); if (f.bd) g.bd = rv(f.bd);
    return g;
  }
  function titere(f) {
    var tt = d.createElement("div"), b = d.createElement("i"), bs = b.style; tt.className = "tbo-tt"; tt.setAttribute("aria-hidden", "true"); b.className = "tbo-tt-barra";
    bs.background = f.vidrio.fondo; bs.boxShadow = f.vidrio.sombra; if (f.vidrio.filtro && f.vidrio.filtro !== "none") bs.backdropFilter = bs.webkitBackdropFilter = f.vidrio.filtro;
    tt.appendChild(b); f.it.forEach(function (x) { tt.appendChild(x.el); }); if (f.ancla) tt.appendChild(f.ancla); (f.capa || T.el).appendChild(tt);
    return { el: tt, barra: b, f: f, ac: SAMov.acordeon(f.it.length) };
  }
  function cl1(x) { return Math.max(0, Math.min(1, x)); }
  /* El títere en un momento: modo «guarda» o «despliega», ms desde que empezó, la roca en roca { x, y } (de la página).
     El botón más lejano manda el largo del vidrio; recogido es del tamaño de la roca y no se ve. → { listo } */
  function titerePinta(P, modo, ms, roca) {
    var f = P.f, st = P.ac.en(modo, ms), o = rect(P.el) || { x: 0, y: 0 }, lead = 0, rl = 0, nada = true, mx = 0, r0 = f.R ? f.R * .25 : 18, rw = f.R ? f.R * .5 : 24;
    f.it.forEach(function (x, k) {
      var p = st.p[k], r = Math.max(0, x.u) * p, q = cl1(p), sc = .55 + .45 * cl1(x.u > 0 ? r / x.u : 1), op = x.op * cl1(((f.bc ? Math.hypot(x.u, x.v) * q : r) - r0) / rw), e = x.el.style;
      mx = Math.max(mx, q);
      if (x.u >= lead) { lead = x.u; rl = r; }
      if (op <= .01) { e.visibility = "hidden"; return; } nada = false;
      var px = roca.x + f.d.x * r + f.n.x * x.v * q - o.x, py = roca.y + f.d.y * r + f.n.y * x.v * q - o.y;
      e.visibility = "visible"; e.opacity = op < .999 ? op.toFixed(3) : ""; e.transform = "translate(" + (px - x.w / 2).toFixed(1) + "px," + (py - x.h / 2).toFixed(1) + "px)" + (sc < .999 ? " scale(" + sc.toFixed(3) + ")" : "");
    });
    if (f.bc) return titereVidrio(P, roca, mx, o, modo, st, nada);
    var L = f.u1 - f.u0, G = f.v1 - f.v0, s = f.s, vis = s + (L - s) * cl1(lead ? rl / lead : 1), hh = s + (G - s) * cl1((vis - s) / 40), k2 = cl1((hh - s) / Math.max(1, G - s)), b = P.barra.style;
    var cerrada = vis <= s + 1.5;
    if (cerrada) b.visibility = "hidden";
    else {
      var nu = -hh / 2 + (f.u0 + G / 2) * k2, nv = ((f.v0 + f.v1) / 2) * k2, X = roca.x + f.d.x * nu + f.n.x * nv - o.x, Y = roca.y + f.d.y * nu + f.n.y * nv - o.y;
      b.visibility = "visible"; b.width = vis.toFixed(1) + "px"; b.height = hh.toFixed(1) + "px"; b.borderRadius = (hh / 2).toFixed(1) + "px";
      b.transform = "translate(" + X.toFixed(1) + "px," + (Y - hh / 2).toFixed(1) + "px) rotate(" + Math.atan2(f.d.y, f.d.x).toFixed(4) + "rad)";
    }
    if (f.ancla) titereAncla(P, roca);
    return { listo: modo === "guarda" ? nada && cerrada : st.fin >= P.ac.asienta };
  }
  /* el vidrio del menú del inicio en el títere: en su lugar (girado con la foto), se encoge hacia Alma y se apaga con el
     botón que va más afuera (mx) */
  function titereVidrio(P, roca, mx, o, modo, st, nada) {
    var f = P.f, b = P.barra.style, k = mx * mx * (3 - 2 * mx), on = k > .02;
    if (!on) b.visibility = "hidden";
    else {
      var g = .5 + .5 * k, cx = roca.x + (f.d.x * f.bc.u + f.n.x * f.bc.v) * g - o.x, cy = roca.y + (f.d.y * f.bc.u + f.n.y * f.bc.v) * g - o.y;
      var lg = Math.max(f.bw, f.bh), gr = Math.min(f.bw, f.bh), sc = .35 + .65 * k;
      b.visibility = "visible"; b.opacity = k.toFixed(3); b.width = lg.toFixed(1) + "px"; b.height = gr.toFixed(1) + "px"; b.borderRadius = (gr / 2).toFixed(1) + "px"; b.transformOrigin = "50% 50%";
      b.transform = "translate(" + (cx - lg / 2).toFixed(1) + "px," + (cy - gr / 2).toFixed(1) + "px) rotate(" + Math.atan2(f.bd.y, f.bd.x).toFixed(4) + "rad) scale(" + sc.toFixed(3) + ")";
    }
    return { listo: modo === "guarda" ? nada && !on : st.fin >= P.ac.asienta };
  }
  /* el ancla del títere (el botón Tablero de la barra del inicio): donde se guarda el menú y lo que viaja con él */
  function titereAncla(P, p, sx, sy) {
    var a = P.f.ancla, o = rect(P.el) || { x: 0, y: 0 }; if (!a || !p) return;
    var e = a.style, w0 = parseFloat(e.width) || 0, h0 = parseFloat(e.height) || 0, kx = +sx || 1, ky = +sy || 1;
    e.visibility = "visible"; e.transform = "translate(" + (p.x - o.x - w0 / 2).toFixed(1) + "px," + (p.y - o.y - h0 / 2).toFixed(1) + "px)" + (kx !== 1 || ky !== 1 ? " scale(" + kx.toFixed(3) + "," + ky.toFixed(3) + ")" : "");
  }
  function giroFin() {
    var yo = GI.corre; if (!yo) return; GI.corre = null;
    [yo.P, yo.P1].forEach(function (P) { if (P && P.el.parentNode) P.el.parentNode.removeChild(P.el); });
    menuGuardar("tbo-girando", false);
    var rail = $(".tbo-rail"); if (rail) { rail.classList.remove("tbo-gira-fin"); void rail.offsetWidth; rail.classList.add("tbo-gira-fin"); }
  }
  function giro() {
    var sigue = !!GI.corre, f0 = sigue ? null : GI.foto, m = medidas(), ya = inclinaSuelta(FU_TAB);   // otro giro encima del que iba: el menú ya está guardado; ya: lo que la inclinación ya guardó (ms)
    giroFin(); xQuita(); modo(); colocar(); barraTel(); seleccion();   // la X de Alma vuelve a contar después (xEspera)
    var libreYa = !w.SANav || !SANav.libre || SANav.libre();
    if (RM || !libreYa || !w.SAMov || !SAMov.acordeon || !w.SANav || !SANav.escena || T.cfg.roca) { rocaAbajo(); GI.foto = fotoMenu(); return; }   // sin viaje
    var da = f0 ? vuelta(f0.ang) : 0, dir = dirDe(da);
    var g0 = f0 && girarFoto(f0, dir, m), P = g0 && g0.it.length ? titere(g0) : null, yo = { P: P, P1: null, fase: P ? "guarda" : "viaje", t0: performance.now() - ya, llego: false, tope: 0 };
    GI.corre = yo; menuGuardar("tbo-girando", true);
    if (P) titerePinta(P, "guarda", ya, g0.c);   // en el mismo cuadro del giro: nada salta (sigue desde donde la inclinación lo dejó)
    /* la roca espera ahí mismo mientras guarda el menú (suelta) y viaja; si el viaje se cortó (alguien la tomó), el menú no se
       queda guardado: a la cuarta parte más de lo que puede tardar, se despliega igual */
    var res = rocaAbajo({ desde: g0 ? { x: g0.c.x / m.W, y: g0.c.y / m.H } : null, espera: !!P, llega: function () { yo.llego = true; }, vuelta: !T.lado }) || {};   // vuelta a vertical: el mismo movimiento de la ida
    var suelta = function (now) { yo.fase = "viaje"; yo.tInicio = now; yo.tope = (+res.tope_ms || 0) * 1.25; if (res.suelta) res.suelta(); return true; };
    GI.camino = res.camino || ""; if (!P) suelta(yo.t0);
    var despliega = function (now) {
      if (yo.P && yo.P.el.parentNode) yo.P.el.parentNode.removeChild(yo.P.el);
      var f1 = fotoMenu(); if (!f1 || !f1.it.length) { giroFin(); return false; }
      yo.P1 = titere(f1); yo.fase = "despliega"; yo.t0 = now; titerePinta(yo.P1, "despliega", 0, f1.c); return true;
    };
    tarea(function (now) {
      if (GI.corre !== yo) return false;
      var e = now - yo.t0;
      if (yo.fase === "guarda") return titerePinta(yo.P, "guarda", e, yo.P.f.c).listo ? suelta(now) : true;
      if (yo.fase === "viaje") return yo.llego || now - yo.tInicio > yo.tope ? despliega(now) : true;
      if (titerePinta(yo.P1, "despliega", e, yo.P1.f.c).listo) { giroFin(); GI.foto = fotoMenu(); return false; }
      return true;
    });
  }

  /* ── El margen de inclinación del Giro (Juan, 11-dic-2026: «el giro no empieza apenas se mueve el aparato… pasado cierto
     ángulo, el menú empieza a girar y acompaña la inclinación hasta asentarse del otro lado»; Decisión 034). Con el sensor de
     movimiento (devicemotion; en iOS pide permiso con el toque que abre el Tablero): cuánto se aparta el aparato de su
     posición de ahora (inclinacion, sin signo: vale igual en iOS y Android). Hasta ROCA.giro.inclina.desde_grados no pasa
     nada; de ahí a hasta_grados el menú se va guardando en la roca al paso de la inclinación (el títere, como en el Giro) y,
     si el aparato vuelve, se abre otra vez. Cuando la pantalla gira de verdad, giro() sigue desde ahí (inclinaSuelta). Sin
     sensor, sin permiso, con «reducir movimiento» o con Alma ocupada: el Giro completo al girar la pantalla. ── */
  var IN = { on: false, pide: false, p: 0, ms: 0, obj: 0, P: null, t: 0, corre: false, fu: null, oido: 0, desde: 0, cuadro: 0, abre: 0, bloq: false };
  function inclinacion(x, y, acostada, plano) {   // grados que se aparta de su «abajo» de ahora (0 = derecho; 90 = ya del otro lado)
    x = Math.abs(+x || 0); y = Math.abs(+y || 0); if (Math.sqrt(x * x + y * y) < plano) return 0;
    return Math.atan2(acostada ? y : x, acostada ? x : y) * 180 / Math.PI;
  }
  function inclinaTok() { var G = w.SANav && SANav.giro && SANav.giro(); return G && G.inclina; }
  function inclinaPide() {   // iOS: el permiso del sensor solo se pide con un toque (el que abre el Tablero)
    if (IN.pide || RM) return; IN.pide = true;
    var DM = w.DeviceMotionEvent, oir = function () { if (!IN.on) { IN.on = true; w.addEventListener("devicemotion", inclinaOye); } };
    if (!DM) return;
    if (typeof DM.requestPermission === "function") { try { DM.requestPermission().then(function (r) { if (r === "granted") oir(); }, function () {}); } catch (e) {} }
    else oir();
  }
  function inclinaOye(e) {
    IN.oido = performance.now();   // el sensor habla (MV: si se calla, el menú vuelve)
    var g = e && e.accelerationIncludingGravity, K = inclinaTok(), fu = T.abierto ? FU_TAB : biInclinable() ? FU_INI : null;   // el menú del Tablero o la barra del inicio en casa
    if (!g || !K || !fu || GI.corre || BI.gi.corre || RM || (w.SANav && SANav.libre && !SANav.libre())) { IN.obj = 0; return; }
    if (IN.P && IN.fu !== fu) inclinaSuelta();
    var a = angulo(), th = inclinacion(g.x, g.y, a === 90 || a === -90, K.plano_ms2);
    IN.p = Math.max(0, Math.min(1, (th - K.desde_grados) / (K.hasta_grados - K.desde_grados)));
    /* la salida segura ya lo devolvió (menuVuelve): no se vuelve a guardar hasta que el aparato esté derecho otra vez */
    if (IN.bloq) { if (IN.p > 0) { IN.obj = 0; return; } IN.bloq = false; }
    if (!IN.P && IN.p > 0) { var f = fu.foto(); if (!f || !f.it.length) return; fu.gi.foto = f; IN.P = titere(f); IN.fu = fu; IN.desde = IN.cuadro = IN.oido; IN.abre = 0; menuGuardar(fu.inclina, true); contenidosFoto(); }
    if (!IN.P) return;
    IN.obj = IN.p * inclinaLargo(IN.P);
    if (!IN.corre) { IN.corre = true; IN.t = 0; tarea(inclinaPaso); }
  }
  function inclinaLargo(P) { return (P.f.it.length - 1) * P.ac.escalon + P.ac.asienta / 2; }   // lo que tarda en guardarse del todo (ms)
  function inclinaPaso(now) {
    var K = inclinaTok(); if (!IN.P || GI.corre || BI.gi.corre || !K) { inclinaSuelta(); IN.corre = false; return false; }   // nunca se va dejando el menú guardado
    IN.cuadro = now;
    var dt = IN.t ? Math.min(.1, (now - IN.t) / 1000) : 0; IN.t = now;
    IN.ms += (IN.obj - IN.ms) * Math.min(1, dt * K.sigue);   // acompaña la inclinación, suave
    titerePinta(IN.P, "guarda", IN.ms, IN.P.f.c);
    if (IN.obj <= 0 && IN.ms < 1) { inclinaSuelta(); IN.corre = false; return false; }   // volvió derecho: el menú de verdad otra vez
    return true;
  }
  /* quita el títere de la inclinación; devuelve cuánto había guardado (ms) si era de ese menú (fu), para que el Giro siga desde ahí */
  function inclinaSuelta(fu) {
    var ms = IN.P && (!fu || IN.fu === fu) ? IN.ms : 0;
    if (IN.P && IN.P.el.parentNode) IN.P.el.parentNode.removeChild(IN.P.el);
    IN.P = null; IN.fu = null; IN.ms = IN.obj = IN.p = 0; IN.abre = 0; menuGuardar("tbo-inclina", false); menuGuardar("ini-inclina", false);
    return ms;
  }

  /* ── EL MENÚ SIEMPRE VUELVE (Juan, 16-dic-2026, en el iPhone: «los iconos del menú se empiezan a ir para el centro como en
     un hoyo negro y después regresaron, y después toda la barra se fue y se borró, y ya no volvió a aparecer»). La causa: la
     inclinación guardaba el menú en la roca contando con que la pantalla iba a girar y solo lo devolvía si el sensor decía
     «derecho otra vez». Con el bloqueo de rotación del iPhone (la pantalla no gira) el menú se quedaba guardado mientras el
     aparato siguiera inclinado, y si el sensor dejaba de hablar (la app al fondo y de vuelta, la página recargada) se quedaba
     guardado para siempre; un error en la tarea del títere o del Giro también lo dejaba escondido. Ahora:
     · Esconder el menú de verdad mientras el títere lo dibuja (ini-inclina, ini-girando, tbo-inclina, tbo-girando) pasa SOLO
       por menuGuardar(clase, on), y mientras haya una puesta corre la guardia (guardiaMenu, con su propio reloj: no depende
       del bucle del títere).
     · menuVuelve decide (pura; la prueba .github/menu-siempre-vuelve.js le pasa casos): si la pantalla no giró en
       MV.espera_ms o el sensor se calló MV.silencio_ms, el menú se vuelve a abrir con el mismo acordeón al revés y no se vuelve
       a guardar hasta que el aparato esté derecho (IN.bloq); si la tarea del títere dejó de correr, o pasó MV.abre_ms y no se
       abrió, o la página se fue al fondo, se suelta de una vez. Un Giro que no terminó en MV.giro_tope_ms se cierra.
     · Al irse la página al fondo (visibilitychange, pagehide) la inclinación se suelta; al volver (pageshow), la guardia mira.
     Decisión 068 (docs/decisiones/068-el-menu-siempre-vuelve.md) ── */
  var MV = { silencio_ms: 1000, espera_ms: 2500, abre_ms: 1500, giro_tope_ms: 6000, mira_ms: 400 };
  var MG = { on: {}, t: 0 };   // clase → desde cuándo está puesta
  function menuGuardar(clase, on) {
    var h = d.documentElement;
    if (on) { if (!MG.on[clase]) MG.on[clase] = performance.now(); h.classList.add(clase); if (!MG.t) MG.t = setTimeout(guardiaMenu, MV.mira_ms); }
    else { delete MG.on[clase]; h.classList.remove(clase); }
  }
  /* la inclinación: x = { titere, clase, oculta, corre, cuadro, oido, desde, abre } → "" (sigue) · "abre" (que se abra solo) · "suelta" (de una vez) */
  function menuVuelve(ahora, x, K) {
    if (!x.titere) return x.clase ? "suelta" : "";   // la clase sin títere: nadie dibuja el menú
    if (x.oculta) return "suelta";
    if (x.corre && ahora - x.cuadro > K.silencio_ms) return "suelta";   // su tarea dejó de correr (un error la cortó)
    if (x.abre && ahora - x.abre > K.abre_ms) return "suelta";   // se le pidió abrirse y no se abrió
    if (!x.abre && (ahora - x.oido > K.silencio_ms || ahora - x.desde > K.espera_ms)) return "abre";   // el sensor se calló o la pantalla no giró
    return "";
  }
  function guardiaMenu() {
    MG.t = 0; var ahora = performance.now(), oculta = !!d.hidden;
    var r = menuVuelve(ahora, { titere: !!IN.P, clase: !!(MG.on["ini-inclina"] || MG.on["tbo-inclina"]), oculta: oculta, corre: IN.corre, cuadro: IN.cuadro, oido: IN.oido, desde: IN.desde, abre: IN.abre }, MV);
    if (r === "suelta") { inclinaSuelta(); IN.corre = false; }
    else if (r === "abre") { IN.abre = ahora; IN.bloq = true; IN.obj = 0; if (!IN.corre) { IN.corre = true; IN.t = 0; IN.cuadro = ahora; tarea(inclinaPaso); } }
    if (MG.on["ini-girando"] && (!BI.gi.corre || (!oculta && ahora - MG.on["ini-girando"] > MV.giro_tope_ms))) { biGiroFin(); menuGuardar("ini-girando", false); biLugar(); biFoto(); }
    if (MG.on["tbo-girando"] && (!GI.corre || (!oculta && ahora - MG.on["tbo-girando"] > MV.giro_tope_ms))) { giroFin(); menuGuardar("tbo-girando", false); }
    if (Object.keys(MG.on).length && !MG.t) MG.t = setTimeout(guardiaMenu, MV.mira_ms);
  }
  function guardiaYa() { clearTimeout(MG.t); MG.t = 0; if (Object.keys(MG.on).length) guardiaMenu(); }
  d.addEventListener("visibilitychange", function () { if (d.hidden) { inclinaSuelta(); IN.corre = false; } else guardiaYa(); });
  w.addEventListener("pagehide", function () { inclinaSuelta(); IN.corre = false; });
  w.addEventListener("pageshow", guardiaYa);

  /* ── EL GIRO SIN CORTES (Juan, 11-dic-2026, con un video del Tablero del teléfono: «hay un corte en la animación… lo que
     se ve en pantalla se quita y se corta y hay un gran flash… tiene que fluir. La roca se tiene que mover, los contenidos se
     tienen que mover con físicas»). Decisión 037 (docs/decisiones/037-giro-sin-cortes.md)
     · En la app, iOS ya no anima el giro (giraba una foto de la pantalla con el fondo lila detrás y la página aparecía de
       golpe): antes de cambiar, la app avisa a la página (SAGiro.app({ vuelta, W, H }): la foto de lo que se ve, y la vuelta
       de verdad del aparato), tapa el cambio con una cubierta quieta y la quita cuando la página ya pintó su primer cuadro
       (giroListo → { accion: "giro", que: "listo" }). En el navegador, igual pero sin cubierta.
     · Los contenidos (los bloques del Tablero abierto; en el inicio, la barra de arriba, el Centro de mando y lo de Alma)
       viajan a su lugar nuevo desde donde estaban de verdad en el vidrio (la misma cuenta de girarFoto), girando con el
       aparato, con el resorte del acordeón (SAMov.flip, ds/movimiento.js), en el mismo cuadro del cambio (tarea, después de
       que cada uno acomodó lo suyo): nada desaparece ni aparece de golpe. La roca y el menú siguen con el Giro de siempre.
     · El cielo: la app pinta su fondo con el color del cielo de la fase (SAGiro.cielo, de AlmaFondo.cielo): nunca lila ni
       blanco detrás de lo que todavía no se pintó. ── */
  var GC = { foto: null, W: 0, H: 0, ang: 0, tab: false, app: null, espera: false, hasta: 0, tf: 0, cielo: "" };
  function nativa(m) { try { w.webkit.messageHandlers.alma.postMessage(m); } catch (e) {} }
  /* la vuelta del aparato desde la foto (0, 90, 180 o 270): la que dijo la app hace un momento; si no, la de la pantalla */
  function vuelta(ang0) { if (GC.app && performance.now() - GC.app.t < 1500) return GC.app.vuelta; return (((angulo() - ang0) % 360) + 360) % 360; }
  function dirDe(da) { return da === 90 ? -1 : da === 270 ? 1 : 0; }
  function contenidos() {
    if (T.abierto && T.el) return BLOQUES.map(function (k) { return T.cards[k]; }).filter(function (el) { return el && !/(^|\s)tbo-(sin|fuera|dentro)(\s|$)/.test(el.className); });
    return ["ini-arriba", "tb-hora", "tb-b-pend", "b-ajustes", "b-conf", "b-mudo", "b-calle"].map(function (id) { return d.getElementById(id); })
      .concat([d.querySelector("#sa-nav-root .san-ov-ui")]).filter(function (el) { return el && !el.hidden && getComputedStyle(el).visibility !== "hidden"; });
  }
  function contenidosFoto(ya) {
    var now = performance.now(); if (!w.SAMov || !SAMov.foto) return;
    if (!ya && now < GC.hasta) { clearTimeout(GC.tf); GC.tf = setTimeout(function () { contenidosFoto(); }, GC.hasta - now + 20); return; }   // mientras viajan, la foto espera
    var m = medidas(); GC.foto = SAMov.foto(contenidos()); GC.W = m.W; GC.H = m.H; GC.ang = angulo(); GC.tab = T.abierto;
  }
  function contenidosGiro() {
    var f = GC.foto, m = medidas(); GC.foto = null; if (!f || !f.length || RM || GC.tab !== T.abierto || !w.SAMov || !SAMov.flip) return;
    var dir = dirDe(vuelta(GC.ang)), W0 = GC.W, H0 = GC.H, A = biAlma(m);
    var mapa = function (p) {   // donde estaba su centro en el vidrio, en la pantalla de ahora (como girarFoto)
      var x = p.x - W0 / 2, y = p.y - H0 / 2;
      return dir > 0 ? { x: -y + m.W / 2, y: x + m.H / 2 } : dir < 0 ? { x: y + m.W / 2, y: -x + m.H / 2 } : { x: p.x / W0 * m.W, y: p.y / H0 * m.H };
    };
    var n = SAMov.flip(f, { mapa: mapa, gira: dir * 90, orden: function (a, b) { return Math.hypot(a.x - A.x, a.y - A.y) - Math.hypot(b.x - A.x, b.y - A.y); } });
    if (n) { GC.hasta = performance.now() + (SAMov.acordeon(1).asienta || 0) + n * 48; contenidosFoto(); }
  }
  /* la página ya pintó su primer cuadro del giro: la app quita la cubierta (dos cuadros después, en el único bucle) */
  function giroListo() { if (!GC.espera) return; GC.espera = false; clearTimeout(GC.tl); var k = 0; tarea(function () { if (++k < 2) return true; nativa({ accion: "giro", que: "listo" }); return false; }); }
  w.SAGiro = {
    /* la app, antes de que iOS cambie la pantalla: { vuelta: 90 | 270 | 0 | 180, W, H } */
    app: function (o) {
      o = o || {}; GC.app = { vuelta: ((+o.vuelta || 0) % 360 + 360) % 360, t: performance.now() }; GC.espera = true;
      contenidosFoto(true); biFoto(); if (T.abierto && !GI.corre) GI.foto = fotoMenu();
      clearTimeout(GC.tl); GC.tl = setTimeout(giroListo, 900);   // si el tamaño no llega a cambiar, la cubierta se va igual
      return true;
    },
    /* el color del cielo de la fase (AlmaFondo.cielo): la app pinta con él su fondo y el de la vista web */
    cielo: function (c) { if (!/^#[0-9A-Fa-f]{6}$/.test(c || "") || c === GC.cielo) return; GC.cielo = c; nativa({ accion: "giro", que: "cielo", color: c }); },
    estado: function () { return { foto: GC.foto ? GC.foto.length : 0, espera: GC.espera, cielo: GC.cielo, vuelta: GC.app ? GC.app.vuelta : null }; }
  };

  /* ── EL MENÚ DEL INICIO (Juan, 11-dic-2026, banco «Menú único y cielo por hora», T6 y T7 de specs/2026-12-11-menu-unico:
     «la roca guarda el menú, se lo lleva a su nueva esquina con un movimiento de la siesta y lo despliega. En el inicio la roca
     es Alma grande: el menú se guarda en ella, ella gira con el aparato y lo vuelve a sacar»). El mismo en el teléfono, el
     iPad y la computadora (Decisión 030). Decisión 034 (docs/decisiones/034-giro-del-menu.md)
     · El menú es SAMenu (js/sa-nav.js), el mismo del Tablero y del Centro de mando: el Tablero primero y luego las apps
       (#tb-apps). De pie, una fila abajo; acostado (disposicion(W, H), la misma del Giro: data-ini-lado en <html>), una
       columna a la izquierda que crece desde la esquina de abajo. El Centro de mando (#tb-b-pend) queda fijo en su esquina.
     · Al girar el aparato, el Giro: 1) el menú se guarda en Alma, donde estaba de verdad (fotoBarra: la foto de antes,
       girada como giró el aparato con girarFoto); 2) Alma viaja a su lugar nuevo con un movimiento de la siesta al azar
       (SANav.escena con giro: rocaGiroCamino y rocaSiestaCamino de js/sa-nav.js; nunca el mismo dos idas seguidas y la
       vuelta a vertical repite el de la ida); 3) ahí lo vuelve a sacar. El guardado y el despliegue son SAMov.acordeon
       (ds/movimiento.js) en el títere (copias quietas de los botones y un solo vidrio), en el único bucle (tarea). El margen
       de inclinación es el mismo del Tablero (FU_INI). Con «reducir movimiento», con Alma ocupada, el Tablero abierto o las
       esferas: cambia de lugar y listo. ── */
  /* ── ABRIR CON UN TOQUE (Juan, 17-dic-2026: «en la pantalla de inicio, en el modo vertical, al navegar por el menú de
     navegación, solo mostramos la pantalla elegida una vez que la persona haya hecho tap en el botón… No deberíamos de abrir en
     la versión vertical mientras navegamos»; y acostado «se va mostrando lo que la pantalla»). Una sola regla para los dos
     menús (el del inicio y el del Tablero), según cómo está el aparato en el momento de soltar el dedo:
     · De pie (vertical): recorrer el menú con el dedo solo mueve la píldora; la pantalla se abre con un toque en el botón (o
       Enter con el teclado, que es su click).
     · Acostado (horizontal): como estaba: al soltar se abre la que quedó elegida.
     Decisión 082 (docs/decisiones/082-abrir-con-un-toque.md). Lo revisa .github/menu-unico.js (paso 8). ── */
  var ABRE_AL_RECORRER = { vertical: false, horizontal: true };
  function abreAlRecorrer(lado) { return ABRE_AL_RECORRER[lado ? "horizontal" : "vertical"]; }
  var BI = { nav: null, menu: null, lado: false, capa: null, gi: { foto: null, corre: null, camino: "" } };
  /* los dos menús que giran: el del Tablero y el del inicio (su foto, su estado y las clases que esconden al de verdad) */
  var FU_TAB = { gi: GI, foto: function () { return fotoMenu(); }, inclina: "tbo-inclina" };
  var FU_INI = { gi: BI.gi, foto: function () { return fotoBarra(); }, inclina: "ini-inclina" };
  function biEscala() { var k = parseFloat(getComputedStyle(d.documentElement).getPropertyValue("--ini-k")); return k > 0 ? k : 1; }
  function biFoto() { if (BI.menu && !BI.gi.corre) BI.gi.foto = fotoBarra(); }
  /* sin viaje: el menú en su lugar de ahora (fila de pie, columna acostado) */
  function biLugar() {
    var m = medidas(), h = d.documentElement;
    BI.lado = disposicion(m.W, m.H) === "lado"; if (BI.lado) h.setAttribute("data-ini-lado", ""); else h.removeAttribute("data-ini-lado");
    if (BI.menu) BI.menu.escala(biEscala()).eje(BI.lado ? "y" : "x", BI.lado);
  }
  /* ¿puede la inclinación guardar el menú? con Alma en su reposo */
  function biInclinable() {
    return !!BI.menu && !T.abierto && !d.body.classList.contains("orbita-on") && !!d.querySelector("#sa-nav-root .san-ov.on.quieta");
  }
  function biCapa() {
    if (BI.capa && BI.capa.parentNode) return BI.capa;
    var c = d.createElement("div"); c.className = "ini-tt"; c.setAttribute("aria-hidden", "true"); c.style.cssText = "position:fixed;inset:0;z-index:893;pointer-events:none";
    d.body.appendChild(c); return (BI.capa = c);
  }
  /* Alma grande: su centro y su radio (SANav.siesta().roca); sin ella, el centro de la pantalla */
  function biAlma(m) {
    var r = null; try { r = w.SANav && SANav.siesta ? SANav.siesta().roca : null; } catch (e) {}
    return r && isFinite(r.x) && isFinite(r.y) && r.r > 0 ? { x: r.x, y: r.y, r: r.r } : { x: m.W / 2, y: m.H / 2, r: Math.min(m.W, m.H) / 4 };
  }
  /* La foto del menú del inicio (como fotoMenu): el centro (c) es Alma; d apunta de Alma al menú (así cada botón queda
     adelante, u > 0) y n es su lado; cada botón que se ve (con la píldora en el elegido) y el vidrio del menú (bc: su centro;
     bw, bh y bd: su tamaño y su largo). El Centro de mando no entra: se queda en su esquina. */
  function fotoBarra() {
    var fr = BI.menu && BI.menu.el, rf = rect(fr), m = medidas(); if (!rf) return null;
    var A = biAlma(m), c = { x: A.x, y: A.y }, mc = { x: rf.x + rf.w / 2, y: rf.y + rf.h / 2 }, L = Math.hypot(mc.x - c.x, mc.y - c.y) || 1;
    var dd = { x: (mc.x - c.x) / L, y: (mc.y - c.y) / L }, nn = { x: -dd.y, y: dd.x };
    var U = function (x, y) { return (x - c.x) * dd.x + (y - c.y) * dd.y; }, V = function (x, y) { return (x - c.x) * nn.x + (y - c.y) * nn.y; };
    var ins = fr.querySelector(".sa-menu-pil"), ci = ins && getComputedStyle(ins), cr = getComputedStyle(fr), it = [];
    BI.menu.botones().forEach(function (b) {
      var r = rect(b); if (!r || b.hidden) return; var px = r.x + r.w / 2, py = r.y + r.h / 2;
      if (px < rf.x || px > rf.x + rf.w || py < rf.y || py > rf.y + rf.h) return;   // lo que el menú corta (si se desliza), no se ve
      var on = !!ci && b.getAttribute("aria-selected") === "true";
      it.push({ u: Math.max(1, U(px, py)), v: V(px, py), w: r.w, h: r.h, op: 1, el: calco(b, r, { fondo: on ? ci.backgroundColor : "", sombra: on ? ci.boxShadow : "", fila: !BI.lado }) });
    });
    it.sort(function (a, b) { return a.u - b.u; });
    var us = it.map(function (x) { return x.u; });
    return { W: m.W, H: m.H, ang: angulo(), c: c, d: dd, n: nn, u0: Math.min.apply(null, us.concat([0])), u1: Math.max.apply(null, us.concat([0])), v0: 0, v1: 0, s: 2 * A.r, R: A.r,
      bc: { u: U(mc.x, mc.y), v: V(mc.x, mc.y) }, bw: rf.w, bh: rf.h, bd: BI.lado ? { x: 0, y: 1 } : { x: 1, y: 0 },
      vidrio: { fondo: cr.backgroundColor, filtro: cr.backdropFilter || cr.webkitBackdropFilter || "", sombra: cr.boxShadow }, it: it, capa: biCapa() };
  }
  function biGiroFin() {
    var yo = BI.gi.corre; if (!yo) return; BI.gi.corre = null;
    [yo.P, yo.P1].forEach(function (P) { if (P && P.el.parentNode) P.el.parentNode.removeChild(P.el); });
    menuGuardar("ini-girando", false);
  }
  /* El Giro del inicio: 1) el menú se guarda en Alma (la foto de antes, girada como giró el aparato); 2) Alma viaja desde
     donde quedó de verdad a su lugar con un movimiento de la siesta al azar (SANav.escena con giro; espera ahí mientras se
     guarda: suelta()); 3) al llegar (llega) lo vuelve a sacar. Si el viaje se corta (alguien la tomó), a la cuarta parte
     más de lo que puede tardar el menú se despliega igual: nunca se queda guardado. */
  function biGiro() {
    var gi = BI.gi, f0 = gi.corre ? null : gi.foto, m = medidas(), ya = inclinaSuelta(FU_INI);   // ya: lo que la inclinación ya guardó (ms)
    biGiroFin(); biLugar();
    var libreYa = !w.SANav || !SANav.libre || SANav.libre(), quietaYa = !!d.querySelector("#sa-nav-root .san-ov.on.quieta");
    if (RM || !libreYa || !quietaYa || T.abierto || !f0 || d.body.classList.contains("orbita-on") || !w.SAMov || !SAMov.acordeon || !w.SANav || !SANav.escena) { biFoto(); return; }   // sin viaje
    var da = vuelta(f0.ang), dir = dirDe(da);
    var g0 = girarFoto(f0, dir, m); if (!g0.it.length) { biFoto(); return; }
    var P = titere(g0), yo = { P: P, P1: null, fase: "guarda", t0: performance.now() - ya, llego: false, tope: 0, tInicio: 0 };
    gi.corre = yo; menuGuardar("ini-girando", true);
    titerePinta(P, "guarda", ya, g0.c);   // en el mismo cuadro del giro: nada salta
    despierta();
    var res = SANav.escena({ giro: true, desde: { x: g0.c.x / m.W, y: g0.c.y / m.H }, espera: true, llega: function () { yo.llego = true; }, vuelta: !BI.lado }) || {};   // vuelta a vertical: el mismo movimiento de la ida
    gi.camino = res.camino || "";
    tarea(function (now) {
      if (gi.corre !== yo) return false;
      var e = now - yo.t0;
      if (yo.fase === "guarda") {
        if (!titerePinta(P, "guarda", e, g0.c).listo) return true;
        yo.fase = "viaje"; yo.tInicio = now; yo.tope = (+res.tope_ms || 0) * 1.25; if (res.suelta) res.suelta(); return true;
      }
      if (yo.fase === "viaje") {
        if (!yo.llego && now - yo.tInicio <= yo.tope) return true;
        if (P.el.parentNode) P.el.parentNode.removeChild(P.el);
        var f1 = fotoBarra(); if (!f1 || !f1.it.length) { biGiroFin(); biFoto(); return false; }
        yo.P1 = titere(f1); yo.fase = "despliega"; yo.t0 = now; titerePinta(yo.P1, "despliega", 0, f1.c); return true;
      }
      if (titerePinta(yo.P1, "despliega", e, yo.P1.f.c).listo) { biGiroFin(); biFoto(); return false; }
      return true;
    });
  }
  /* ── LA ELEGIDA AL CENTRO Y LA CÁMARA PRIMERO (Juan, 16-dic-2026, T8 de specs/2026-12-16-moments-v3: «En el menú de
     inicio, la opción seleccionada tiene que estar centrada justo en el centro del menú, y al inicio el botón seleccionado en
     el centro es la cámara. Presión fuerte en ese botón abre Moments; swipe para arriba presionando el botón también abre
     Moments, con transición Morph: el botón del menú se convierte en el obturador»).
     · SAMenu con centrada: true (solo aquí; el Tablero y el Centro de mando no). El orden de la tabla no cambia (Decisión 047):
       solo cuál está elegida. Al empezar, la Cámara si la app sabe abrirla; si no, el Tablero. Si la Cámara aparece después
       (la app avisa camara en su estado) y nadie ha tocado el menú, pasa a ser la elegida.
     · Sobre la Cámara: mantener medio segundo sin moverse (la «presión fuerte»: los iPhone de ahora no dan la fuerza del dedo;
       si el aparato la da, apretar fuerte también) o deslizar hacia arriba → la app abre Moments y hace el Morph (el botón se
       vuelve el obturador): nativa({ accion: "camara", tipo: "moments", desde: { x, y, r, w, h } }), el botón en puntos de la
       pantalla (x, y su centro; w, h su tamaño; r el radio de sus esquinas). El golpecito lo da la app al recibirlo. Un toque abre la Cámara como siempre.
     Decisión 064 (docs/decisiones/064-camara-al-centro.md) ── */
  var MOMENTS_MANTENER_MS = 500, MOMENTS_SUBE_PX = 24, MOMENTS_QUIETO_PX = 8, MOMENTS_FUERZA = .6;
  function biSelInicio(fr) { var bs = [].slice.call(fr.querySelectorAll("button")), c = fr.querySelector('button[data-app="camara"]'); return c && !c.hidden ? Math.max(0, bs.indexOf(c)) : 0; }
  function biCamaraPrimero() { var c = BI.menu && !BI.tocado && BI.menu.el.querySelector('button[data-app="camara"]'); if (c && !c.hidden && BI.menu.sel() !== c) BI.menu.elegir(c); }
  function biMoments(b) {
    var p = null;
    /* el dedo se sigue en la ventana (fase de captura): si el menú lo captura para arrastrar la fila, el botón deja de oírlo */
    function suelta() {
      if (!p) return; clearTimeout(p.t); p = null; b.classList.remove("ini-cam-carga");
      w.removeEventListener("pointermove", mueve, true); w.removeEventListener("pointerup", fin, true); w.removeEventListener("pointercancel", fin, true);
    }
    function va() {
      var r = b.getBoundingClientRect(), bw = b.offsetWidth || r.width, bh = b.offsetHeight || r.height, n = function (x) { return Math.round(x * 10) / 10; };   // su tamaño sin la carga (scale)
      suelta(); b._moments = Date.now(); b.classList.add("ini-cam-va"); setTimeout(function () { b.classList.remove("ini-cam-va"); }, 260);
      if (BI.menu) BI.menu.elegir(b);
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
      nativa({ accion: "camara", tipo: "moments", desde: { x: n(r.left + r.width / 2), y: n(r.top + r.height / 2), r: n(Math.min(bw, bh) / 2), w: n(bw), h: n(bh) } });
    }
    function mueve(e) {
      if (!p || p.id !== e.pointerId) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (-dy >= MOMENTS_SUBE_PX && -dy > Math.abs(dx) * 1.2) { va(); return; }   // deslizar hacia arriba sosteniendo
      if (e.pointerType === "touch" && e.pressure >= MOMENTS_FUERZA && e.pressure < 1 && Math.hypot(dx, dy) <= MOMENTS_QUIETO_PX) { va(); return; }   // con fuerza del dedo (3D Touch)
      if (Math.hypot(dx, dy) <= MOMENTS_QUIETO_PX) return;
      if (Math.abs(dx) >= Math.abs(dy) || dy > 0) { suelta(); return; }   // de lado (es del menú: elegir) o hacia abajo: nada de Moments
      clearTimeout(p.t); b.classList.remove("ini-cam-carga");   // va subiendo: ya no es mantener, puede ser deslizar
    }
    function fin(e) { if (p && p.id === e.pointerId) suelta(); }
    b.addEventListener("pointerdown", function (e) {
      if (e.button > 0 || b.hidden) return; suelta();
      p = { id: e.pointerId, x: e.clientX, y: e.clientY, t: setTimeout(function () { if (p) va(); }, MOMENTS_MANTENER_MS) };
      /* la carga (scale) crece desde el centro del botón donde está: SAMenu lo pone con transform (translate), y scale va antes,
         así que su eje tiene que ser ese centro (si no, al mantener el botón se corre de lado y desde.x deja de ser el del obturador) */
      try { var mt = new DOMMatrixReadOnly(getComputedStyle(b).transform); b.style.transformOrigin = (mt.e + b.offsetWidth / 2).toFixed(1) + "px " + (mt.f + b.offsetHeight / 2).toFixed(1) + "px"; } catch (x) {}
      w.addEventListener("pointermove", mueve, true); w.addEventListener("pointerup", fin, true); w.addEventListener("pointercancel", fin, true);
      if (!RM) b.classList.add("ini-cam-carga");
    });
  }
  function biArranca() {
    var nav = d.getElementById("tb-menu"), fr = d.getElementById("tb-apps");
    if (BI.nav || !nav || !fr || !w.SAMenu) return;
    hoja(); BI.nav = nav;
    /* las apps del menú, de la tabla (menuBotones), después del botón del Tablero; tocar (no deslizar) abre cada una (la
       Cámara, si acaba de abrir Moments al mantenerla o deslizarla, no abre otra vez) */
    menuBotones(false).forEach(function (b) { fr.appendChild(b); toque(b, function () { var k = b.getAttribute("data-app"); if (k === "camara" && Date.now() - (b._moments || 0) < 900) return; abrirApp(k); });
      if (b.getAttribute("data-app") === "camara") biMoments(b);
    });
    BI.menu = SAMenu.crear(fr, { eje: "x", sel: biSelInicio(fr), vidrio: true, escala: biEscala(), centrada: true, abreAlRecorrer: function () { return abreAlRecorrer(BI.lado); } });
    fr.addEventListener("pointerdown", function () { BI.tocado = true; });   // ya eligió alguien: la Cámara que llega tarde no le cambia la elegida
    nav.addEventListener("pointerup", function () { inclinaPide(); });   // iOS: el permiso del sensor, con el primer toque en el menú
    if (w.MutationObserver) new MutationObserver(function () { if (!BI.gi.corre) { BI.menu.medir(); biCamaraPrimero(); biFoto(); } }).observe(fr, { attributes: true, subtree: true, attributeFilter: ["hidden"] });
    biLugar(); biFoto();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (!BI.gi.corre) { BI.menu.medir(); biFoto(); } contenidosFoto(); });
    /* la app: esta página hace su propio Giro (Decisión 037); con el color del cielo de la fase */
    nativa({ accion: "giro", que: "sabe", cielo: (w.AlmaFondo && AlmaFondo.cielo && AlmaFondo.cielo()) || "" });
  }
  function biEstado() {
    return BI.menu ? { lado: BI.lado, menu: BI.menu.estado(), elegida: (BI.menu.sel() || { getAttribute: function () { return ""; } }).getAttribute("data-app") || (BI.menu.sel() && BI.menu.sel().id) || "",
      girando: BI.gi.corre ? BI.gi.corre.fase : "", camino: BI.gi.camino || "" } : null;
  }

  /* ── La X de Alma (banco del vidrio, Juan 11-dic-2026: B · después de 8 s sin tocar nada; Decisión 033): con el Tablero
     abierto y quieto, la cara de la roca muestra una X; tocarla vuelve al inicio. Cualquier toque, tecla o desliz la quita y
     vuelve a contar. Va encima de la roca, en su lugar del menú (.tbo-hueco), a su tamaño. ── */
  var X_QUIETO_MS = 8000;
  function xEl() {
    if (T.x) return T.x;
    var b = d.createElement("button"); b.type = "button"; b.className = "tbo-x"; b.setAttribute("aria-label", "Volver al inicio");
    b.innerHTML = svg('<path d="M6 6l12 12M18 6L6 18"/>');
    b.addEventListener("click", function () { xQuita(); cerrar(); });
    /* en la capa de la roca, junto al Tablero (encima de la roca): es parte de ella, así «la roca siempre visible»
       (js/sa-nav.js, tapaCheck) no la toma por algo que la tapa */
    ((T.el && T.el.parentNode) || d.body).appendChild(b); T.x = b; return b;
  }
  function xQuita() { clearTimeout(T.tx); if (T.x) T.x.classList.remove("tbo-on"); }
  function xEspera() { xQuita(); if (T.abierto) T.tx = setTimeout(xMuestra, X_QUIETO_MS); }
  function xMuestra() {
    var o = ov(), h = T.el && rect($(".tbo-hueco"));
    if (!T.abierto || T.morf || T.cfg.raiz || !h || (o && /(^|\s)(pend|noti)(\s|$)/.test(o.className))) return;
    var s = T.tel ? 46 : 74, x = xEl();   // el tamaño de la roca en el menú (rocaAbajo)
    x.style.width = x.style.height = s + "px"; x.style.left = (h.x + h.w / 2 - s / 2) + "px"; x.style.top = (h.y + h.h / 2 - s / 2) + "px";
    x.classList.add("tbo-on");
  }
  function xToque(e) { if (!T.abierto || (T.x && e && e.target && T.x.contains(e.target))) return; xEspera(); }

  /* ── Abrir y cerrar ── */
  /* ¿El inicio está libre (Alma quieta en su reposo)? UNA sola verdad, la de js/sa-nav.js (SANav.libre), la misma que aparta
     la barra del inicio (html.san-ocupada). Antes aquí se miraban otras clases que el CSS de la barra: con la llamada
     minimizada la barra se veía y este botón se negaba en silencio (Juan, 11-dic-2026). No vuelvas a leer las clases de la roca. */
  function quieta() { if (T.cfg.raiz) return true; return w.SANav && SANav.libre ? SANav.libre() : !d.documentElement.classList.contains("san-ocupada"); }
  function abrir() {
    if (T.abierto || !raiz()) return;
    /* Un toque nunca muere en silencio: si Alma ya colgó, SANav.liberar la devuelve a su reposo y abre; si no, lo dice. */
    if (!quieta()) { var bt = rect(boton()); if (!(w.SANav && SANav.liberar && SANav.liberar(bt ? [bt.x + bt.w / 2, bt.y] : null))) return; }
    T.abierto = true; T.cierra = false; modo();
    thAbrir("");   // el detalle de la Tarjeta de la hora se cierra (la tarjeta se aparta con el Tablero abierto)
    var html = d.documentElement;
    estilo(false); acomodo(T.aco); relojes(true); pintar(); menuVer(); ir("inicio", true);
    html.classList.add("tbo-morf", "tbo-on"); T.el.setAttribute("aria-hidden", "false");
    colocar(); barraTel(); seleccion(); entrar(); relojes(false); GI.foto = fotoMenu();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (T.abierto && !GI.corre) { barraTel(); GI.foto = fotoMenu(); } });
    morf(true);
    rocaAbajo(); despierta(); traer(); xEspera(); inclinaPide();
    setTimeout(function () { if (T.abierto) contenidosFoto(); }, 900);   // la foto de los bloques del Giro, ya en su lugar
  }
  /* cerrar(true): otra cosa ya se llevó la roca (las esferas): el Tablero se va sin moverla */
  function cerrar(sinRoca) {
    if (!T.abierto) return;
    inclinaSuelta(); giroFin(); T.abierto = false; xQuita(); var html = d.documentElement;
    html.classList.add("tbo-cierra");
    var fuera = function () { html.classList.remove("tbo-on", "tbo-cierra"); if (T.el) T.el.setAttribute("aria-hidden", "true"); };
    if (sinRoca === true) { if (T.morf) T.morf.fin(); fuera(); return; }
    rocaVuelve(); setTimeout(function () { if (!T.abierto) contenidosFoto(); }, 900);   // la foto del inicio para el Giro (Decisión 037)
    /* la pantalla se encoge de vuelta al botón (SAMov.crece): mientras, los bloques se desvanecen; el botón vuelve al llegar */
    html.classList.add("tbo-morf");
    morf(false, fuera);
  }
  function abierto() { return T.abierto; }
  /* iPad y computadora: el menú a la izquierda; teléfono: la barra abajo */
  function modo() {
    var t = !cabe(), m = medidas(), l = disposicion(m.W, m.H) === "lado", c = t !== T.tel || l !== T.lado; T.tel = t; T.lado = l;
    if (T.el) { T.el.classList.toggle("tbo-tel", t); T.el.classList.toggle("tbo-lado", l); T.el.classList.toggle("tbo-abajo", !l); }
    d.documentElement.classList.toggle("tbo-es-tel", t); return c;
  }

  /* ── Vigilar: la conversación o las esferas lo cierran; un cambio de tamaño lo reacomoda ── */
  function vigilar() {
    var o = ov(); if (!o || !w.MutationObserver) return setTimeout(vigilar, 400);
    new MutationObserver(function () { if (T.abierto && o.classList.contains("on") && !o.classList.contains("quieta") && !/(^|\s)(pend|noti)(\s|$)/.test(o.className)) cerrar(); })
      .observe(o, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(function () { if (T.abierto && d.body.classList.contains("orbita-on")) cerrar(true); })
      .observe(d.body, { attributes: true, attributeFilter: ["class"] });
  }
  w.addEventListener("resize", function () {
    var m0 = medidas(), gira = !!GC.foto && disposicion(m0.W, m0.H) !== disposicion(GC.W, GC.H);
    /* los contenidos viajan en el mismo cuadro, después de que cada uno acomodó lo suyo (los resize de la página van después de
       este y antes de los cuadros: tarea) y la app quita su cubierta cuando ya se pintó (Decisión 037) */
    if (gira || GC.espera) tarea(function () { if (gira) contenidosGiro(); giroListo(); return false; });
    if (BI.menu) { var mb = medidas(); if ((disposicion(mb.W, mb.H) === "lado") !== BI.lado) biGiro(); }   // el menú del inicio: su Giro
    if (T.abierto && T.el) { var m = medidas(); if (disposicion(m.W, m.H) !== (T.lado ? "lado" : "abajo")) giro(); }   // el Giro: en el mismo cuadro, sin esperar
    clearTimeout(T.rs); T.rs = setTimeout(function () {
      if (BI.menu && !BI.gi.corre) { biLugar(); biFoto(); }
      contenidosFoto();
      if (!T.abierto) return;
      modo(); colocar(); barraTel(); seleccion(); xEspera();
      if (!GI.corre) { rocaAbajo(); GI.foto = fotoMenu(); }   // mientras gira, la roca y el menú son del Giro
    }, 160);
  });
  d.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target, ed = t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName || ""));
    if (ed) return;
    if (e.key === "t" || e.key === "T") { e.preventDefault(); if (T.abierto) cerrar(); else abrir(); }
    else if (e.key === "Escape" && T.abierto) cerrar();
  });
  /* Tocar el botón que flota: se abre al soltar el dedo (en el iPhone el click puede no llegar); el click queda para el teclado */
  /* El click fantasma (Juan, 12-dic-2026: «Casa… en el iPad no está funcionando»): el toque abre al soltar el dedo y el
     click que el sistema arma después cae en lo que apareció debajo (el menú del Tablero): Casa abría Spacio y Música abría
     Libros. Después de abrir con un toque, el click que no es del mismo botón no llega a nadie (FANT). */
  var FANT = { t: 0, el: null };
  d.addEventListener("click", function (e) {
    if (!FANT.el || Date.now() - FANT.t > 700) return;
    var el = FANT.el; FANT.el = null; if (el.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  }, true);
  function toque(b, fn) {
    if (!b || b._tbo) return; b._tbo = true;
    var p0 = null, ya = 0;
    b.addEventListener("pointerdown", function (e) { p0 = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    b.addEventListener("pointercancel", function () { p0 = null; });
    b.addEventListener("pointerup", function (e) { var p = p0; p0 = null; if (!p || p.id !== e.pointerId || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 14) return; ya = Date.now(); FANT.t = ya; FANT.el = b; fn(); });
    b.addEventListener("click", function () { if (Date.now() - ya > 700) fn(); });
  }
  function arrancar() {
    toque(boton(), abrir); relojes(true); estilo(false); vigilar(); biArranca();
    ["pointerdown", "keydown", "wheel", "scroll"].forEach(function (n) { d.addEventListener(n, xToque, { capture: true, passive: true }); });
    d.addEventListener("sa-vidrio", function () { estilo(true); });   // el Vidrio del momento cambió (día, noche o básico)
    /* Un solo latido con el inicio de Alma (AlmaLatido, #aligerar-inicio): sin él, un setInterval de siempre. */
    var cada = w.AlmaLatido || function (f, ms) { return setInterval(f, ms); };
    cada(function () { relojes(false); }, 15000);
    cada(function () { estilo(true); if (T.abierto) despierta(); traer(); }, 60000);   // traer() se cuida solo: 10 min abierto, 30 cerrado
    cada(function () { if (T.abierto) despierta(); }, 10000);   // con el Tablero abierto, Alma no se va de siesta
    cada(function () { if (T.abierto && T.p === "musica" && d.visibilityState === "visible") traer(); }, MUS_CADA);   // Música a la vista: lo que suena, al día
    setTimeout(traer, 2500);   // el clima de la Tarjeta de la hora, cuando el inicio ya abrió
    setTimeout(menuVer, 1500); cada(menuVer, 30000);   // quién sale en el menú: el principal se sabe después de entrar
    /* De vuelta de Jam Studio (alma/musica-estudio.html, «‹»): inicio.html#tablero-musica abre el Tablero en Música */
    var lu = w.location || {};
    /* …y el toque en la isla sobre la música (Actividades en vivo) llega con ?tablero=musica: lo mismo */
    var qMus = /([?&])tablero=musica(&|$)/;
    if (lu.hash === "#tablero-musica" || qMus.test(lu.search || "")) {
      try { history.replaceState(null, "", lu.pathname + (lu.search || "").replace(qMus, function (x, a, b) { return b ? a : ""; })); } catch (e) {}
      var veces = 0, va = function () { if (T.abierto) { ir("musica"); return; } if (++veces > 20) return; if (quieta()) { abrir(); setTimeout(function () { if (T.abierto) ir("musica"); else setTimeout(va, 400); }, 120); } else setTimeout(va, 400); };
      setTimeout(va, 1200);
    }
    d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") { relojes(false); estilo(false); } });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", arrancar); else setTimeout(arrancar, 0);

  w.AlmaTablero = {
    oficial: true,
    iniciar: function (o) { T.cfg = Object.assign(T.cfg, o || {}); toque(boton(), abrir); return w.AlmaTablero; },
    abrir: abrir, cerrar: cerrar, abierto: abierto, cabe: cabe, disposicion: disposicion,
    acomodo: function (k) { return k ? acomodo(k) : T.aco; },
    ir: ir, pagina: pagina,
    /* Una pantalla del Tablero que se abre con su propio botón y por eso no va en el menú: Notas (#b-notas, en la Barra de
       arriba). Decisión 148 (docs/decisiones/148-notas.md) */
    pantalla: function (p) { if (!T.abierto) abrir(); if (T.abierto) ir(p); },
    menuVer: menuVer,   // la app avisó qué sabe abrir (camara en su estado): el menú se rehace sin esperar
    datos: function () { if (T.abierto) pintar(); },
    areas: function (r) { if (r && r.ok && r.areas) { T.areas = r; if (T.abierto) pintar(); } },
    hora: { texto: function (v, z) { return hora().texto(v, z); }, reloj: function (v, z) { return hora().reloj(v, z); }, deTexto: function (t) { return hora().deTexto(t); } },
    /* Para las pruebas: dónde iría cada bloque en W × H (tel: el teléfono) con el acomodo k, sin tocar la página */
    plano: function (W, H, tel, k) { var a0 = T.aco, p0 = T.pag; if (ACOMODOS[k]) { T.aco = k; T.pag = 0; } try { return plano(W, H, !!tel); } finally { T.aco = a0; T.pag = p0; } },
    acomodos: function () { return Object.keys(ACOMODOS); },
    /* Para las pruebas: dónde quedó cada bloque y qué dice */
    estado: function () {
      var b = {}; BLOQUES.forEach(function (k) { var el = T.cards[k]; if (!el) return; var r = el.getBoundingClientRect();
        b[k] = { x: r.left, y: r.top, w: r.width, h: r.height, tam: el.getAttribute("data-tam") || "", dentro: el.classList.contains("tbo-dentro"), visible: !!(r.width && getComputedStyle(el).visibility !== "hidden" && !el.classList.contains("tbo-sin")), texto: (el.textContent || "").replace(/\s+/g, " ").trim() }; });
      var ms = T.menu ? T.menu.estado() : null, op = T.menu && T.menu.sel();
      return { barra: { elegida: op ? op.getAttribute("data-p") : "", palabra: op ? (op.querySelector(".sa-menu-nom") || {}).textContent || "" : "", menu: ms },
        abierto: T.abierto, inicio: biEstado(), disposicion: T.lado ? "lado" : "abajo", girando: GI.corre ? GI.corre.fase : "", camino: GI.camino || "", acomodo: T.aco, pagina: T.pag, pantalla: T.p, estilo: d.documentElement.getAttribute("data-tbo-estilo") || "", clima: T.clima, bloques: b };
    }
  };
})(window, document);
