/* EL INICIO EN 3D, con el motor propio (Juan, 29-dic-2026: «el menú de navegación en la parte de abajo, el menú de arriba, y deben estar todos
   esos objetos como flotando en los espacios designados» · las barras y los botones, de gel blando y esmerilado · «solo va a ser una… Alma va
   a seguir comportándose igual… tiene que seguir haciendo los motion, todo igual, solo que ahora es en 3D»).
   Decisión 242 (docs/decisiones/242-inicio-en-3d.md) y Decisión 244 (docs/decisiones/244-motor-propio.md)
   · Un cuarto con la luz de la hora. Las barras son una sola pieza de gel cada una, con sus íconos adentro; llamar, escribir, en silencio,
     conferencia y el Centro de mando, del mismo gel. Se aprietan, se estiran y tiemblan; un toque corto siempre abre.
   · ALMA ES LA DE SIEMPRE: js/sa-nav.js la mueve (ritmo, siesta y sus escenas, viajes, gestos, astro, cara) y aquí nada la mueve. En cada
     cuadro suyo se lee su matriz (laRoca) y se dibuja su cuerpo de alabastro, con su cara de siempre tallada (laCara), justo debajo de su halo
     y su astro, que son los de siempre. Los dedos también son suyos: tocarla, mantenerla o arrastrarla es lo de siempre.
   · Lo que el cuarto no tiene (los botones con los que juega la siesta, los satélites, los invitados) se ve como siempre, encima.
   · Se prende en Ajustes › Tú › «Inicio en 3D» (apagado de fábrica; se guarda en este aparato). Apagado no se baja nada: el motor
     (js/alma-motor-cubo.js y js/alma-motor-sonido.js) llega solo al prenderlo.
   · Cada pieza hace lo mismo que su botón de siempre (HACE; no copia ningún camino). El menú sale de la Tabla del menú (los botones de
     #tb-apps), con sus íconos. Si algo se abre, la capa se aparta y vuelve sola; en la llamada todo es como siempre.
   · La hora y la fecha son las de la Tarjeta de la hora; el cielo, de la fase de Alma (SAVidrio.fase); la altura del sol, de la Habitación
     (AlmaHabitacion.estado). El único sol es el astro que gira alrededor de Alma: la luz llega desde su lado.
   · EL SOLECITO (abajo a la izquierda de Alma): al apretarlo, ese mismo astro va al dedo; bajándolo baja la luz y subiéndolo sube. Al soltar pregunta
     hasta cuándo (1, 2 o 3 horas, o Automático) y, al vencer, vuelve sola. Decisión 246 (docs/decisiones/246-solecito.md)
   · Suena solo si se prende «Sonido del gel» y la puerta de los Sonidos de Alma lo deja (SANav.sonidoMotor).
   · Un solo bucle, al paso del de la roca; se duerme con la pantalla oculta, la capa apartada y, en ahorro o con «reducir movimiento», en
     cuanto todo quedó quieto. Alma, las letras y los íconos van siempre con 2 puntos por punto o más; si el aparato no alcanza, vuelve solo el inicio de siempre. Sin WebGL 2, en Kindle o con ?vidrio=basico queda el
     inicio de siempre; si el aparato pierde el lienzo, también. */
(function (w, d) {
  "use strict";
  if (w.AlmaInicio3D) return;
  var LLAVE = "alma_inicio3d", SON = "alma_inicio3d_son", LUZ = "alma_luz", h = d.documentElement;
  var apagable = function () { return /Kindle|Silk\/|KFAPWI|KFTRWI|KFSUWI/.test(w.navigator.userAgent || "") || /[?&]vidrio=basico/.test(w.location.search || ""); };
  var ahorra = function () { return h.getAttribute("data-ahorro") === "1" || h.getAttribute("data-vidrio") === "basico"; };
  var enApp = function () { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); };
  var guardado = function (k) { try { return w.localStorage.getItem(k || LLAVE) === "1"; } catch (e) { return false; } };
  var guarda = function (on, k) { try { if (on) w.localStorage.setItem(k || LLAVE, "1"); else w.localStorage.removeItem(k || LLAVE); } catch (e) {} };
  var lim = function (a, b, x) { return Math.min(b, Math.max(a, x)); }, G = Math.PI / 180;
  var suave = function (a, b, x) { x = lim(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* ——— Los botones de siempre: cada pieza de gel toca el suyo ——— */
  var $ = function (i) { return d.getElementById(i); };
  var toca = function (id) { var b = $(id); if (b) { b.click(); return true; } return false; };
  var SN = function () { return w.SANav || {}; };
  var HACE = {
    llamar: function () { return SN().alma && SN().alma(); },
    chat: function () { var x = SN().expandida; if (x && x.escribir) { x.escribir(); return true; } return SN().chat && SN().chat({}); },
    silencio: function () { return SN().silencio && SN().silencio(); },
    conf: function () { return toca("b-conf"); },
    mando: function () { return toca("tb-b-pend"); },
    tablero: function () { return toca("tb-b-tablero"); },
    carpeta: function () { return toca("b-arch"); },
    notas: function () { return toca("b-notas"); },
    ajustes: function () { return toca("b-ajustes"); },
    /* la Tarjeta de la hora: abre lo mismo que al tocarla (donde el aparato ya enseña la hora, su fecha) */
    hora: function () { var b = laHora(); if (b) b.click(); return !!b; }
  };
  /* lo que no abre nada encima: la capa se queda */
  var QUEDA = { silencio: 1 };
  var laHora = function () { return d.querySelector('#tb-hora [data-th="' + (h.classList.contains("hora-nativa") ? "fecha" : "valencia") + '"]'); };
  /* La apertura es la de siempre: los botones caen, flotan o se los pelea Alma como hoy, y el cuarto llega cuando ya todos están en su lugar */
  function abriendo() {
    if (h.hasAttribute("data-apertura")) return true; if (V.visto) return false; var a = w.AlmaApertura, A = w.AlmaFisica, ya = w.performance ? w.performance.now() : 0;
    if (a && !a.abierta()) return true; V.abrio = V.abrio || ya || 1;
    if (a && ya - V.abrio < 9000 && (ya - V.abrio < 800 || A && A.donde && A.donde().some(function (q) { return q.lejos > 6; }))) return true; V.visto = true; return false;
  }
  /* el inicio está en reposo: nada abierto encima (paneles, velos, la llamada, el chat o Alma expandida, Tus áreas, la hora, la Habitación) */
  function reposo() {
    if (abriendo()) return false;
    if (d.querySelector(".velo.on, .panel.on, .areas[aria-hidden='false'], #sa-nav-root .san-ov.on:not(.quieta), #sa-nav-root .san-ov.san-exp-on, html.hab-on, html.arriba-crece, #tb-hora.th-abierta")) return false;
    var e = SN().chatEstado && SN().chatEstado(); return !(e && e.llamada);
  }
  /* las apps del menú de siempre (#tb-apps), sin el Tablero ni el Centro de mando: las que se ven, en su orden */
  function appsDelMenu() {
    var r = []; d.querySelectorAll("#tb-apps > button").forEach(function (b) { if (!/^tb-b-(tablero|pend)$/.test(b.id) && !b.hidden && b.querySelector("svg")) r.push(b); }); return r;
  }
  var APPS_MAX = 5;

  /* El ícono de cada cosa es el de su botón de verdad. Los de hablar viven en la escena de la roca, con otro tamaño: van aquí. */
  var DE = { mando: "#tb-b-pend", tablero: "#tb-b-tablero", carpeta: "#b-arch", notas: "#b-notas", ajustes: "#b-ajustes", conf: "#b-conf", llamar: '.san-ob[data-a="start"]', chat: '.san-ob[data-a="chat"]', silencio: '.san-ob[data-a="silencio"]' };
  var deVerdad = function (id) { return DE[id] ? d.querySelector(DE[id]) : null; };
  var IC = {
    llamar: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', chat: '<path d="M20 12a8 8 0 0 1-11.7 7.1L4 20l1-4A8 8 0 1 1 20 12z"/>', silencio: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    sol: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'
  };
  var NOM = { llamar: "Llamar", chat: "Escribir", silencio: "En silencio", conf: "Conferencia", mando: "Centro de mando", tablero: "Tablero", carpeta: "Archivos", notas: "Notas", ajustes: "Ajustes", hora: "La hora", sol: "Luz", h1: "1 h", h2: "2 h", h3: "3 h", auto: "Automático" };
  var DICE = { h1: "Dejar la luz así 1 hora", h2: "Dejar la luz así 2 horas", h3: "Dejar la luz así 3 horas", auto: "Luz automática" };
  var CON_NOMBRE = { llamar: 1, chat: 1, silencio: 1, sol: 1 };
  /* TONO: el color del gel (el último número, cuánto). TINTA: la del ícono; sin ella, oscura o clara según la hora (tinta, en el dibujante). */
  var TONO = { llamar: [.36, .92, .52, .62], mando: [.86, .22, .12, .9], sol: [1, .86, .52, .22] }, TINTA = { llamar: { oscura: [0, .05, .02] }, mando: { oscura: [1.4, 1.37, 1.33], clara: [1.4, 1.37, 1.33] } };
  /* El cielo de cada fase, de arriba abajo (Juan eligió A · Amanecer como luz del mundo, 28-dic-2026: la mañana es cálida). */
  var CIELO = {}; [["noche", "303B68 3A4675 485380 5C6490 787A9E"], ["anochecer", "5C6A87 828BA8 AEAEC4 D0C8D0 D9CAB1"], ["atardecer", "2C3D9E 5659B5 AE7EBD EC9CB0 F8AD89"], ["amanecer", "8FA3C8 B2AEC6 E2B6A6 F1C29C E6A585"], ["dia", "819ABE 97A7C1 B6B2B8 C4A392 958484"]].forEach(function (x) {
    CIELO[x[0]] = new Float32Array([].concat.apply([], x[1].split(" ").map(function (c) { return [0, 2, 4].map(function (i) { return parseInt(c.slice(i, i + 2), 16) / 255; }); })));
  });
  var L_MENU = 1.9, L_HABLA = 2.55;   // a qué distancia del ojo flota cada grupo

  var V = { capa: null, toque: null, cv: null, D: null, son: null, roca: null, P: [], B: [], bots: {}, raf: 0, vivo: false, aparte: true, reloj: 0, cargando: null, dedo: null, vista: { g: 0, a: 0 }, dest: { g: 0, a: 0 },
    sol: .78, solVa: .78, lado: -.78, cie: null, esc: 2, tope: 2, piso: 2, ritmo: [], prueba: null, probado: 0, probo: 0, mira: 0, rinde: 60, imagen: 0, nivel: "alto", niv: {}, sucia: true, an: 0, ms: 16, lento: 0, t: 0, real: 0, oyo: 0, quieto: false, huella: "", sueltos: [] };
  /* La luz que la persona eligió. de: { k (la altura del sol, de 0 a 1), hasta (ms), h (1, 2 o 3) }, lo único que se guarda, y solo en este aparato;
     puesta: ya se la dimos a la Habitación; dedo: mientras se baja el sol; abre: se ve la pregunta. */
  var Z = { de: null, puesta: false, dedo: null, abre: false, reloj: 0, calla: 0 };

  function estilo() {
    if ($("i3d-css")) return; var s = d.createElement("style"); s.id = "i3d-css";
    /* El cuarto va debajo de la escena de la roca (.san-ov, 890) y encima de la página; los botones, a la altura de las barras de siempre (892). */
    var SIEMPRE = ".ini-arriba,#tb-hora,#tb-menu,#b-arch,#b-notas,#b-ajustes,#b-conf,.san-ov-btns,.san-ov-st";
    s.textContent = ".i3d{position:fixed;inset:0;z-index:860;background:#8A7F7C;transition:opacity .28s ease;pointer-events:none;contain:strict}.i3d.fuera,.i3d-t.fuera{opacity:0}.i3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}" +
      ".i3d-t{position:fixed;inset:0;z-index:892;pointer-events:none;transition:opacity .28s ease;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.i3d-t.fuera *{pointer-events:none!important}" +
      ".i3d-g,.i3d-b{position:absolute;left:0;top:0;border:0;padding:0;background:none;border-radius:999px;pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent}.i3d-b{cursor:pointer;color:#fff}" +
      ".i3d-b span{position:absolute;top:calc(100% + 4px);left:50%;transform:translateX(-50%);padding:3px 9px 4px;border-radius:99px;background:rgba(34,28,26,.66);font:600 12px/1.2 Montserrat,-apple-system,system-ui,sans-serif;white-space:nowrap;pointer-events:none}" +
      ".i3d-b i{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;background:#FFFDFB;color:#A9472F;font:700 11px/20px Montserrat,system-ui,sans-serif;font-style:normal;text-align:center;box-shadow:0 2px 6px rgba(40,24,18,.35);pointer-events:none}" +
      ".i3d-via{position:absolute;left:0;top:0;width:3px;margin-left:-1.5px;border-radius:2px;background:linear-gradient(rgba(255,246,224,.95),rgba(255,206,150,.8) 45%,rgba(92,106,150,.75));box-shadow:0 0 0 1px rgba(34,28,26,.28);opacity:0;transition:opacity .2s;pointer-events:none}.i3d-via.va{opacity:1}" +
      ".i3d-di{position:absolute;left:0;top:0;padding:5px 12px 6px;border-radius:99px;background:rgba(34,28,26,.82);color:#fff;font:600 13px/1.2 Montserrat,-apple-system,system-ui,sans-serif;white-space:nowrap;opacity:0;transition:opacity .2s;pointer-events:none}.i3d-di.va{opacity:1}" +
      ".i3d-b>*{transition:opacity .15s}.i3d-b.bajo>*,.i3d-b.mudo>span{opacity:0}.i3d-b.nace>*{transition:none}.i3d-b:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 7px rgba(34,28,26,.6)}@media (prefers-reduced-motion:reduce){.i3d,.i3d-t,.i3d-via,.i3d-di{transition:none}}" +
      /* con el cuarto puesto: las barras y los botones de siempre se guardan (en su lugar: la siesta los sigue encontrando) y vuelve el que ella toma */
      "html.i3d-on :is(" + SIEMPRE + "):not(.i3d-va),html.i3d-on :is(" + SIEMPRE + ") :not(.i3d-va,.i3d-va *){visibility:hidden!important}html.i3d-on .i3d-va{visibility:visible!important;opacity:1!important}" +
      "html.i3d-on .ini-tt{opacity:0!important}html.i3d-on .san-ob{position:relative;left:var(--i3d-x,0);top:var(--i3d-y,0)}" +
      /* y el cuerpo plano de la roca, cuando el de volumen ya está debajo: su cara, su halo, su anillo y su astro siguen siendo los suyos */
      "html.i3d-alma .san-ov>.san-rock{box-shadow:none!important}html.i3d-alma .san-ov>.san-rock>:is(.san-st-body,.san-st-rim),html.i3d-cara .san-ov>.san-rock>.san-st-spark{visibility:hidden!important}";
    d.head.appendChild(s);
  }

  /* ——— Dónde va cada pieza: su espacio de siempre; los de hablar, en la zona del pulgar (abanico A · Del pulgar, mano derecha) ———
     Una pieza: { id, x, y (centro), r, ex, ey (cuánto se alarga), f (cuánto se aplasta), l, cosas }. Una cosa es un botón dentro de ella:
     { id, x, y (desde el centro), m (medio ancho), pil (medio ancho de su píldora), texto, real (su botón de siempre) }. */
  /* Los 4 llevan el centro de la barra: siempre en la app, y en la web de un teléfono parado cuando se ven. La hora les deja su lugar. */
  function centroDeLos4() { return h.classList.contains("arriba-lugar") || h.classList.contains("c4-puntos") && w.innerWidth < 500; }
  function lugares() {
    var W = V.cv.clientWidth, H = V.cv.clientHeight, S = V.seg, k = Math.min(W, H) > 600 ? 1.25 : 1, m = 14, acostado = W > H, L = [], apps = appsDelMenu();
    var iz = Math.max(m, S.iz), de = W - Math.max(m, S.de), sb = Math.max(0, S.ab - 8), M = 28 * k, b = 22 * k, ini = $("ini-arriba"), casa = SN().casaRoca && SN().casaRoca() || { x: W / 2, y: H * .42, s: Math.min(W, H) * .6 };
    var hay = function (id) { var e = deVerdad(id); return !e || !e.hidden || !!CON_NOMBRE[id]; }, r = 26 * k, yT = ini && ini.offsetHeight > 30 ? ini.offsetTop + ini.offsetHeight / 2 : Math.max(m, S.ar) + r;   // la barra de siempre baja si la isla está arriba (--arr-top)
    var pon = function (id, x, y, r, o) { L.push(Object.assign({ id: id, x: x, y: y, r: r * k, ex: 0, ey: 0, f: .74, l: L_MENU, cosas: [{ id: id, x: 0, y: 0, m: Math.max(22, r * k) }] }, o)); };
    /* arriba: archivos, la hora, notas y ajustes; en la app el centro es de Los 4 y la fecha queda a la izquierda (Decisión 231) */
    var junto = centroDeLos4(), an = Math.min(acostado || k > 1 ? 320 * k : 1e4, (de - iz) / 2 - (acostado ? 2 * M + 10 : 0)), ex = an - r, h0 = -ex + r + 12 * k, h1 = ex - 73 * k - 4, hm = Math.min((junto ? 72 : 122) * k, h1 - h0) / 2;
    pon("arriba", (iz + de) / 2, yT, 26, { ex: ex, f: .6, cosas: [{ id: "carpeta", x: -ex + 4 * k, y: 0, m: b }, { id: "hora", x: h0 + hm, y: 0, m: hm }, { id: "notas", x: ex - 50 * k, y: 0, m: b }, { id: "ajustes", x: ex - 4 * k, y: 0, m: b }] });
    var chico = Math.min(W, H) < 350 ? .86 : 1;
    var bu = d.querySelector(".esc-busca"), caja = bu && bu.offsetHeight ? bu.getBoundingClientRect() : null;   // el buscador de la computadora, si está
    var estorba = function (z) { return Math.hypot(z.x - casa.x, z.y - casa.y) < casa.s / 2 + z.r * k + 12 || !!caja && Math.hypot(Math.max(0, caja.left - z.x, z.x - caja.right), Math.max(0, caja.top - z.y, z.y - caja.bottom)) < z.r * k + 8; };
    var habla = function (x, y, R1, g) { var sitios = function () { return [["llamar", g[0], R1, 40], ["chat", g[1], R1, 32], ["silencio", g[2], R1, 28], ["conf", g[3], R1 * .52, 24]].map(function (z) { return { id: z[0], x: x + z[2] * Math.sin(z[1] * G), y: y - z[2] * Math.cos(z[1] * G), r: Math.max(24, z[3] * chico) }; }); }, q = sitios();
      while (R1 > 120 && q.some(estorba)) { R1 -= 4; q = sitios(); }   // el abanico se cierra hasta que ninguno pisa a Alma ni al buscador
      q.forEach(function (z) { if (hay(z.id)) pon(z.id, z.x, z.y, z.r, { l: L_HABLA }); }); };
    if (!acostado) {
      var yB = H - m - M - sb, xm = de - M, cb = xm - M - 9, e = (cb - iz) / 2 - M, ta = 62 * k, x0 = -e - M + 2 * ta + 10 * k, x1 = e + M - 8 * k, n = lim(0, Math.min(APPS_MAX, apps.length), Math.floor((x1 - x0) / (45 * k)));
      pon("menu", (iz + cb) / 2, yB, 28, { ex: e, f: .6, cosas: [{ id: "tablero", x: -e - M + ta + 5 * k, y: 0, m: ta - 2 * k, pil: ta - 22 * k, texto: 1 }].concat(apps.slice(0, n).map(function (a, i) { return { id: "app" + i, real: a, x: x0 + (x1 - x0) * (i + .5) / n, y: 0, m: b, pil: 0 }; })) }); pon("mando", xm, yB, 28);
      var R = Math.min(250 * k, H * .4, W * .72); habla(xm, yB, R, [-40, -67, -13, -40]);
    } else {
      var x = iz + M, y0 = Math.max(m, S.ar) + M, y1 = y0 + M + 10, hu = H - m - sb - y1, na = lim(0, Math.min(APPS_MAX, apps.length), Math.floor((hu - 8) / (50 * k)) - 1), pa = Math.min(62 * k, (hu - 8) / (na + 1)), ey = ((na + 1) * pa + 8) / 2 - M;
      pon("mando", x, y0, 28); pon("menu", x, y1 + M + ey, 28, { ey: ey, f: .6, cosas: [{ id: "tablero" }].concat(apps.slice(0, na).map(function (a, i) { return { id: "app" + i, real: a }; })).map(function (c, i) { return Object.assign(c, { x: 0, y: (i - na / 2) * pa, m: b, pil: 0 }); }) });
      var Ra = Math.min(230 * k, (H - yT - r) * .72); habla(de - 20, H - 34 * k - sb, Ra, [-43, -75, -12, -43]);
    }
    /* el solecito: a la izquierda y debajo de Alma (acostado, abajo, junto al menú), en el primer lugar libre; su pregunta sale de él, hacia la derecha */
    var rs = 23 * k, sx = acostado ? iz + 2 * M + 14 + rs : iz + rs, sy = acostado ? H - (H > 500 ? m + 22 : 6) - sb - rs : casa.y + casa.s / 2 + rs + 50, paso = acostado ? -4 : 4, libre = function (y) {
      return !estorba({ x: sx, y: y, r: 23 }) && !L.some(function (p) { return Math.hypot(Math.max(0, Math.abs(p.x - sx) - p.ex), Math.max(0, Math.abs(p.y - y) - p.ey)) < p.r + rs + (Math.abs(p.x - sx) < 60 * k && y < p.y ? 26 : 8); }); }, y1s = sy;
    for (var i = 0; i < 80 && !libre(y1s); i++) y1s += paso; if (!libre(y1s)) y1s = sy; pon("sol", sx, y1s, 23, { l: L_HABLA });
    if (Z.abre || Z.sale) {
      var x0s = sx + rs + 10, an4 = Math.min(324 * k, de - x0s), au = 104 * k, c3 = Math.max(44, (an4 - au - 12 * k) / 3), to = c3 * 3 + au + 12 * k, xs = Math.max(x0s + to / 2, Math.min(casa.x, de - to / 2)), x4 = -to / 2 + 6 * k;
      pon("tiempo", xs, y1s, 23, { l: 2.2, ex: to / 2 - rs, f: .6, cosas: ["h1", "h2", "h3", "auto"].map(function (id, i) { var w4 = i < 3 ? c3 : au, c = { id: id, x: x4 + w4 / 2, y: 0, m: w4 / 2 - .5, pil: Math.max(0, w4 / 2 - 18 * k), texto: 1 }; x4 += w4; return c; }) });
    }
    return { L: L, k: k };
  }
  function acomoda() {
    var D = V.D, cv = V.cv; if (!cv.clientWidth || !cv.clientHeight) return;
    var gira = cv.clientWidth > cv.clientHeight, giro = V.gira !== undefined && V.gira !== gira; if (giro) { V.P = []; if (V.dedo) { V.dedo = null; solDeja(true); } } V.gira = gira;   // al girar el aparato cada pieza nace en su lugar nuevo: ninguna cruza la pantalla
    var q = getComputedStyle(V.toque), num = function (x) { return parseFloat(x) || 0; }; V.seg = { ar: num(q.paddingTop), ab: num(q.paddingBottom), iz: num(q.paddingLeft), de: num(q.paddingRight) };
    var l = lugares(), B = []; V.k = l.k;
    V.P = l.L.map(function (x, i) {
      var p = V.P.find(function (z) { return z.id === x.id; }) || { id: x.id, p: null, v: [0, 0, 0], luz: 0, toca: 0, incl: [0, 0], fase: i * 1.7, crece: V.quieto ? 1 : .01, nace: V.quieto ? 0 : i * .06, dedo: [0, 0], goma: [0, 0], gv: [0, 0], tira: [0, 0], hueco: 0, hv: 0, aprieta: 0, onda: [0, i], S: [1, 1, 1], s: 0, sv: 0, pildora: [0, 0, 0], pv: 0, esta: 0, hoja: null, lienzo: null, dice: "" };
      var k = D.porPunto(x.l), r = x.r * k, c = x.cosas[0];
      Object.assign(p, { sx: x.x, sy: x.y, l: x.l, px: x.r, pex: x.ex, pey: x.ey, t: [r, r, r], ex: x.ex * k, ey: x.ey * k, f: x.f, k: k, cosas: x.cosas, alcance0: r * (x.ex + x.ey > 1 ? 1.5 : 1.25), tono: TONO[x.id] || [1, 1, 1, 0], tinta: TINTA[x.id] || null });
      p.alcance = p.alcance || p.alcance0; p.ida = x.id === "tiempo" && !Z.abre; p.esta = x.id === "tiempo" ? Z.de ? Z.de.h - 1 : 3 : 0; c = x.cosas[p.esta]; p.pildora = x.id === "menu" || x.id === "tiempo" ? [(x.ey ? -c.y : c.x) * k, (c.pil || 0) * k, 1] : [0, 0, 0];
      x.cosas.forEach(function (c) { c.p = p; c.real = c.real || deVerdad(c.id); c.fuera = V.sueltos.indexOf(c.real) >= 0; B.push(c); }); p.sola = x.cosas.length < 2; return p;
    });
    /* mientras pregunta, la pieza que quedaría debajo le deja su lugar y después vuelve */
    var tp = Z.abre && V.P.find(function (p) { return p.id === "tiempo"; }); if (tp) V.P.forEach(function (p) { if (p !== tp && p.sola && Math.hypot(Math.max(0, Math.abs(p.sx - tp.sx) - tp.pex), Math.max(0, Math.abs(p.sy - tp.sy + 14) - 14)) < p.px + tp.px + 4) p.ida = true; });
    V.B = B; botones(); talla(); alinea(); if (Z.abre && V.di && (giro || V.di.textContent === PREGUNTA)) dice(PREGUNTA); pide();
  }
  /* Los tres de hablar de siempre (guardados) esperan justo detrás de los de gel: si la siesta toma uno, sale de ahí. */
  function alinea() {
    var A = w.AlmaFisica; if (!A || !A.cuerpos) return; var L = A.cuerpos();
    V.P.forEach(function (p) { if (!CON_NOMBRE[p.id] || !p.cosas[0].real) return; var el = p.cosas[0].real, c = L.find(function (x) { return x.el === el; }); if (!c || c.agarrado) return; var x = (el._i3x || 0) + p.sx - c.casa.x, y = (el._i3y || 0) + p.sy - c.casa.y; if (!isFinite(x + y)) return; el._i3x = x; el._i3y = y; el.style.setProperty("--i3d-x", x.toFixed(1) + "px"); el.style.setProperty("--i3d-y", y.toFixed(1) + "px"); });
  }

  /* ——— Lo que va adentro del gel: los íconos de verdad, la hora y la fecha ——— */
  var dibujo = function (svg) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = "data:image/svg+xml," + encodeURIComponent(svg); }); };
  var cache = {}, icono = function (c) {
    var s = IC[c.id] ? null : c.real && c.real.querySelector("svg"), dentro = s ? s.innerHTML : IC[c.id]; if (!dentro) return Promise.resolve(null);
    var k = (s && s.getAttribute("viewBox") || "0 0 24 24") + "|" + dentro;
    return cache[k] || (cache[k] = dibujo('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="' + k.split("|")[0] + '" fill="none" stroke="#fff" color="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + dentro + "</svg>"));
  };
  /* La hora y la fecha, leídas de la Tarjeta de la hora (js/alma-tablero.js): aquí no se calcula otra. Si un aviso (Decisión 144) o el saludo toman su lugar, calla. */
  function laTarjeta() {
    if (h.classList.contains("sad-en-hora") || $("hola") && $("hola").classList.contains("on")) return ["", ""];
    var t = function (s) { var e = d.querySelector("#tb-hora " + s); return e ? (e.textContent || "").trim() : ""; }, hh = t(".th-sr").replace(/^[^,]*,\s*/, ""), dia = t(".th-dia"), fe = t(".th-fe");
    if (h.classList.contains("arriba-lugar")) return h.classList.contains("hora-nativa") || !hh ? [dia, fe] : [hh, fe];
    return [hh, dia && fe ? dia + ", " + fe : dia || fe];
  }
  var turno = 0;
  async function talla() {
    var yo = ++turno, k = V.k, tx = laTarjeta(); V.tarjeta = tx.join("|");
    await Promise.all(["600 20px Montserrat"].map(function (f) { return d.fonts && d.fonts.load ? d.fonts.load(f).catch(function () {}) : 0; }));
    var im = await Promise.all(V.B.map(icono)); if (yo !== turno || !V.D) return;
    V.P.forEach(function (e) {
      var W = 2 * (e.px + e.pex), H = 2 * (e.px + e.pey), dice = [W, H].concat(e.cosas.map(function (c) { return c.fuera && !e.sola ? "" : c.id + (c.id === "hora" ? V.tarjeta : c.real ? c.real.getAttribute("data-app") : ""); })).join(); if (e.dice === dice && e.hoja) return; e.dice = dice;
      var z = Math.min(3.4, 2000 / Math.max(W, H)), c = e.lienzo || (e.lienzo = d.createElement("canvas")); c.width = Math.ceil(W * z); c.height = Math.ceil(H * z);
      var x = c.getContext("2d"), letra = function (tam) { x.font = "600 " + tam * k + "px Montserrat,-apple-system,system-ui,sans-serif"; }; x.scale(z, z); x.translate(W / 2, H / 2); x.fillStyle = "#fff"; x.textBaseline = "middle";
      e.cosas.forEach(function (o) {
        if (o.fuera && !e.sola) return; var i = im[V.B.indexOf(o)], u = e.sola ? (o.id === "llamar" ? .98 : .9) * e.px : 23 * k;
        if (o.id === "hora") { letra(17); x.fillText(tx[0], o.x - o.m, -8 * k, 2 * o.m); letra(12.5); x.fillText(tx[1], o.x - o.m, 10.5 * k, 2 * o.m); }
        else if (o.texto) { letra(14.5); var t = NOM[o.id], g = i ? u + 7 * k : 0, a = o.x - (g + x.measureText(t).width) / 2; if (i) x.drawImage(i, a, o.y - u / 2, u, u); x.fillText(t, a + g, o.y + .5); }
        else if (i) x.drawImage(i, o.x - u / 2, o.y - u / 2, u, u);
      });
      e.hoja = V.D.hoja(c, e.hoja);
    });
    V.lista = true; pide();
  }

  /* ——— Los botones de verdad, encima de cada cosa: con su nombre, su foco y su número ——— */
  var numero = function (id) { var e = d.querySelector(id === "mando" ? "#tb-n" : id === "carpeta" ? "#b-arch .arch-n" : "#nada"); return e && !e.hidden ? (e.textContent || "").trim() : ""; };
  function nombra(c) {
    var b = V.bots[c.id], n = numero(c.id), i = b.querySelector("i"), x = c.id === "hora" ? laHora() : /^app/.test(c.id) ? c.real : null, e = (x && x.getAttribute("aria-label") || DICE[c.id] || NOM[c.id] || "App") + (n ? ", " + n + (c.id === "mando" ? " por ver" : "") : "");
    if (b.getAttribute("aria-label") !== e) b.setAttribute("aria-label", e);
    if (n && !i) { i = d.createElement("i"); i.setAttribute("aria-hidden", "true"); b.appendChild(i); } if (i) { i.style.display = n ? "" : "none"; if (i.textContent !== n) i.textContent = n; }
    if (c.id === "sol") {
      var kz = elSol(), en = { "aria-valuenow": Math.round(kz * 100), "aria-valuetext": laLuz() + (Z.de ? ", hasta " + reloj(Z.de.hasta) : ", automática") }; Object.keys(en).forEach(function (k) { if (b.getAttribute(k) !== String(en[k])) b.setAttribute(k, en[k]); });
    } else if (DICE[c.id]) b.setAttribute("aria-pressed", String(c.p.cosas[c.p.esta] === c));
    if (c.id === "conf" && c.real) { var on = c.real.getAttribute("aria-pressed") === "true"; if (c.p.puesto !== on) { c.p.puesto = on; pide(); } b.setAttribute("aria-pressed", String(on)); }
  }
  function botones() {
    var hay = {}, crea = function (k, tag) { var b = V.bots[k]; if (!b) { b = V.bots[k] = d.createElement(tag); if (tag === "button") b.type = "button"; else b.setAttribute("aria-hidden", "true"); V.toque.appendChild(b); } hay[k] = 1; b.hidden = false; return b; };
    V.P.forEach(function (p) { if (p.sola) return; var g = crea("g-" + p.id, "div"); g.className = "i3d-g"; g.setAttribute("data-a", ""); g.setAttribute("data-gel", p.id); g.style.width = 2 * (p.px + p.pex) + "px"; g.style.height = 2 * (p.px + p.pey) + "px"; });
    V.B.forEach(function (c) {
      var b = crea(c.id, "button"); if (!b.className) { b.className = "i3d-b"; b.setAttribute("data-pieza", c.id); if (CON_NOMBRE[c.id]) { var s = d.createElement("span"); s.textContent = NOM[c.id]; b.appendChild(s); }
        if (c.id === "sol") [["role", "slider"], ["aria-orientation", "vertical"], ["aria-valuemin", 0], ["aria-valuemax", 100]].forEach(function (x) { b.setAttribute(x[0], x[1]); }); }
      c.an = Math.max(22, c.m); c.al = Math.max(22, c.p.sola ? c.m : 22 * V.k); b.style.width = 2 * c.an + "px"; b.style.height = 2 * c.al + "px"; b.style.visibility = c.fuera || c.p.ida ? "hidden" : ""; b._c = c; nombra(c);
    });
    Object.keys(V.bots).forEach(function (k) { if (!hay[k]) V.bots[k].hidden = true; });
    /* en un teléfono chico, el nombre que no cabe se guarda (el botón lo sigue diciendo) */
    var puestos = []; V.P.forEach(function (p) {
      if (!CON_NOMBRE[p.id]) return; var b = V.bots[p.id], m = b.firstChild.offsetWidth / 2 || 40, y = p.sy + p.cosas[0].al + 4, r = { a: p.sx - m, b: p.sx + m, c: y, d: y + 21 };
      var no = r.d > V.cv.clientHeight - 2 || V.P.some(function (o) { if (o === p || o.id === "tiempo") return false; var x = Math.max(r.a - o.sx - o.pex, o.sx - o.pex - r.b, 0), z = Math.max(r.c - o.sy - o.pey, o.sy - o.pey - r.d, 0); return Math.hypot(x, z) < o.px + 2; }) || puestos.some(function (q) { return r.a < q.b && q.a < r.b && r.c < q.d && q.c < r.d; });
      b.classList.toggle("mudo", no); if (!no) puestos.push(r);
    });
  }
  function hazlo(c) {
    if (LUCES[c.id]) { LUCES[c.id](c.id); return; }
    var hace = /^app/.test(c.id) ? function () { c.real.click(); return true; } : HACE[c.id], p = c.p; if (!hace) return;
    if (V.t - (p.dio || -1) > .34) { p.toca = V.quieto ? 0 : 1; p.dio = V.t; }   // nunca más de 3 destellos por segundo
    if (!V.dedo) { p.dedo = [c.x * p.k, -c.y * p.k]; p.hv += 9 * p.t[0]; } tiembla(p, 1); if (p.id === "menu") p.esta = p.cosas.indexOf(c); suena(p, 1, true); pide();
    if (QUEDA[c.id]) { hace(); return; }
    V.gracia = Date.now() + 1200; setTimeout(function () { aparta(); if (!hace()) { V.gracia = 0; vuelve(); } }, 140);
  }

  /* ——— Los dedos: un toque corto abre; apretar hunde; hacia afuera se estira y al soltar tiembla; a lo largo de una barra se desliza y
     se elige lo que quede bajo el dedo. Un estirón nunca abre. ——— */
  var TOQUE = 9, TOQUE_MS = 220, TOQUE_LARGO = 18;
  function tiembla(p, f) { if (V.quieto) return; p.onda[0] = Math.min(p.t[0] * .16, p.onda[0] + p.t[0] * .09 * f); p.sv += 2.6 * f; }
  function suena(p, f, sube) { if (V.son) V.son.gel(p.t[0], f, V.cv ? p.sx / V.cv.clientWidth * 1.6 - .8 : 0, sube); }
  function dedoEn(p, e) { var s = V.D.aPantalla(V.vista, p.p), r = p.t[0] * .5; p.dedo = [lim(-p.ex - r, p.ex + r, (e.clientX - s[0]) * p.k), lim(-p.ey - r, p.ey + r, -(e.clientY - s[1]) * p.k)]; }
  function cosaEn(p, e) { var s = V.D.aPantalla(V.vista, p.p), k = null, mi = 34; p.cosas.forEach(function (c) { var q = Math.hypot(Math.max(0, Math.abs(e.clientX - s[0] - c.x) - (c.m - 20)), Math.max(0, Math.abs(e.clientY - s[1] - c.y) - (c.al - 20))); if (q < mi && !c.fuera) { mi = q; k = c; } }); return k; }
  function dedos(t) {
    t.addEventListener("pointerdown", function (e) {
      if (V.dedo || e.button || V.aparte) return; var b = e.target.closest(".i3d-b,.i3d-g"); if (!b) return;
      var p = b._c ? b._c.p : V.P.find(function (z) { return z.id === b.getAttribute("data-gel"); }); if (!p || !p.p) return;
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
      if (p.id === "sol") { V.dedo = { id: e.pointerId, p: p, sol: true }; p.aprieta = 1; dedoEn(p, e); suena(p, .55, false); solToma(e); pide(); return; }
      V.dedo = { id: e.pointerId, p: p, x: e.clientX, y: e.clientY, t: e.timeStamp, c: b._c || cosaEn(p, e), lejos: 0 }; p.aprieta = 1; p.goma = [0, 0]; p.gv = [0, 0]; p.tira = [0, 0]; dedoEn(p, e); suena(p, .55, false); pide();
    });
    t.addEventListener("pointermove", function (e) {
      var g = V.dedo; if (!g || g.id !== e.pointerId) return; if (g.sol) { solMueve(e); return; } var p = g.p, dx = e.clientX - g.x, dy = e.clientY - g.y, col = p.pey > 1, la = col ? dy : dx, tr = col ? dx : dy; g.lejos = Math.max(g.lejos, Math.hypot(dx, dy));
      if (!p.sola && (g.desliza || (Math.abs(la) > 8 && Math.abs(la) > Math.abs(tr) * 1.3 && Math.abs(tr) < 30))) {
        g.desliza = true; dedoEn(p, e); var c = cosaEn(p, e); if (c !== g.c) { g.c = c; if (c) suena(p, .4, true); } if (col) dy = 0; else dx = 0;
      }
      var L = p.sola ? 84 : 58, m = Math.hypot(dx, dy) || 1, z = L * (1 - Math.exp(-m / L)) / m; p.tira = [dx * z, dy * z]; pide();
    });
    ["pointerup", "pointercancel"].forEach(function (n) { t.addEventListener(n, function (e) {
      var g = V.dedo; if (!g || g.id !== e.pointerId) return; if (g.sol) { V.dedo = null; V.ya = Date.now(); g.p.aprieta = 0; tiembla(g.p, .6); solDeja(); pide(); return; } var p = g.p, f = Math.hypot(p.tira[0], p.tira[1]) / 40; V.dedo = null; V.ya = Date.now(); p.tira = [0, 0]; p.aprieta = 0;
      var toque = g.lejos < TOQUE || (g.lejos < TOQUE_LARGO && e.timeStamp - g.t < TOQUE_MS);
      if (g.c && n === "pointerup" && (toque || (g.desliza && f < .6))) hazlo(g.c); else { tiembla(p, .5 + f); suena(p, .4 + f * .4, true); } pide();
    }); });
    /* el teclado y VoiceOver llegan como clic; el del dedo ya se atendió arriba */
    t.addEventListener("click", function (e) { var b = e.target.closest(".i3d-b"); if (b && b._c && !V.aparte && Date.now() - (V.ya || 0) > 350) hazlo(b._c); });
    t.addEventListener("keydown", function (e) {
      var b = e.target.closest(".i3d-b"), c = b && b._c, m; if (!c || V.aparte || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape" && Z.abre) { e.preventDefault(); pregunta(false, true); return; } if (c.id !== "sol") return;
      m = { ArrowUp: .1, ArrowRight: .1, ArrowDown: -.1, ArrowLeft: -.1, PageUp: .25, PageDown: -.25, Home: -2, End: 2 }[e.key]; if (!m) return;
      e.preventDefault(); var k = lim(0, 1, elSol() + m); eligeLuz(k, 1); pregunta(true); nombra(c);
    });
    t.addEventListener("focusin", function (e) { if (Z.abre && e.target._c && DICE[e.target._c.id]) espera(); });   // con el foco adentro, la pregunta espera otra vez
  }

  /* ——— El solecito ——— Apretarlo trae el astro de siempre al dedo (SANav.astro); abajo baja la luz, arriba la sube. La luz es UNA: la altura del sol
     de la Habitación (AlmaHabitacion.sol), que pone la hora que Alma pinta; la fase la sigue decidiendo solo faseDia(). Aquí vive nada más cuánto dura.
     Decisión 246 (docs/decisiones/246-solecito.md) */
  var HORA_MS = 36e5, ESPERA_MS = 8000, PREGUNTA = "¿Hasta cuándo la dejo así?", FASES = { noche: "Noche", anochecer: "Anochecer", atardecer: "Atardecer", amanecer: "Amanecer", dia: "Día" };
  var laLuz = function () { var F = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase() : {}; return FASES[F.fase] || "Día"; };
  var reloj = function (ms) { var f = new Date(ms), n = f.getHours(); return (n % 12 === 1 ? "la " : "las ") + (n % 12 || 12) + ":" + String(f.getMinutes()).padStart(2, "0") + (n < 12 ? " a. m." : " p. m."); };
  function luzLee() {
    try { var x = JSON.parse(w.localStorage.getItem(LUZ) || "null"), va = x ? x.hasta - Date.now() : 0; if (x && x.k >= 0 && x.k <= 1 && va > 0 && va <= 3 * HORA_MS) return { k: +x.k, hasta: +x.hasta, h: lim(1, 3, x.h | 0) }; if (x) w.localStorage.removeItem(LUZ); } catch (e) {} return null;
  }
  function luzGuarda() { try { if (Z.de) w.localStorage.setItem(LUZ, JSON.stringify(Z.de)); else w.localStorage.removeItem(LUZ); } catch (e) {} }
  function ponLuz(k) {   // null: la de la hora
    var A = w.AlmaHabitacion, S = SN().astro; if (!A || !A.sol) return false; A.sol(k); V.solVa = elSol(); if (S) S.luz(k == null ? null : A.horaDe(k)); return true;
  }
  function eligeLuz(k, h) { Z.de = { k: k, hasta: Date.now() + h * HORA_MS, h: h }; Z.puesta = ponLuz(k); luzGuarda(); }
  function luzAuto() { Z.de = null; Z.puesta = false; ponLuz(null); luzGuarda(); }
  /* Al abrir, cada 0,7 s y al volver a la pantalla: la pone si hace falta y, al vencer, vuelve sola a la automática. Si la persona mueve el sol en la
     Habitación (o toca «La hora real»), manda lo último que hizo. */
  function luzPaso() {
    if (!Z.de || Z.dedo) return; var A = w.AlmaHabitacion; if (!A || !A.sol) return;
    if (Date.now() >= Z.de.hasta) { luzAuto(); dice("La luz vuelve a ser automática", 3200); return; }
    if (!Z.puesta) Z.puesta = ponLuz(Z.de.k); else if (A.estado().elegido !== Z.de.k) { Z.de = null; Z.puesta = false; luzGuarda(); if (SN().astro) SN().astro.luz(null); } else if (SN().astro) SN().astro.luz(A.horaDe(Z.de.k));
  }
  /* Lo que se lee: el nombre de la luz junto al sol, la pregunta y hasta cuándo queda */
  /* Dónde cabe un letrero de medio ancho a: de estos lugares, el primero que no tapa ni a Alma en su casa ni un botón ni su nombre (si todos tapan algo, el que menos) */
  function sitio(a, S) {
    var W = V.cv.clientWidth, H = V.cv.clientHeight, casa = SN().casaRoca && SN().casaRoca(), mejor = null;
    S.forEach(function (q) {
      var x = lim(a + 8, W - a - 8, q[0]), y = lim(20, H - 16, q[1]), f = 0, pisa = function (X, Y, an, al) { f += Math.max(0, an + a + 4 - Math.abs(X - x)) * Math.max(0, al + 17 - Math.abs(Y - y)); };
      if (casa) f += 100 * Math.max(0, casa.s / 2 + 12 - Math.hypot(Math.max(0, Math.abs(casa.x - x) - a), Math.max(0, Math.abs(casa.y - y) - 14)));
      V.B.forEach(function (c) { if (c.fuera || (Z.abre ? c.p.ida : c.p.id === "tiempo")) return; var X = c.p.sx + c.x, Y = c.p.sy + c.y, b = V.bots[c.id]; pisa(X, Y, c.an, c.al); if (CON_NOMBRE[c.id] && b.firstChild) pisa(X, Y + c.al + 14, b.firstChild.offsetWidth / 2, 10); });
      if (!mejor || f < mejor[2] - .5) mejor = [x, y, f];
    });
    return mejor;
  }
  function dice(t, ms, x, y) {
    var e = V.di; if (!e || V.aparte) return; clearTimeout(Z.calla); if (!t) { e.classList.remove("va"); return; }
    if (e.textContent !== t) e.textContent = t; var p = V.P.find(function (z) { return z.id === (Z.abre ? "tiempo" : "sol"); }), W = V.cv.clientWidth, a = e.offsetWidth / 2 + 8; if (x == null) { var ar = p.sy - p.px - 20, ab = p.sy + p.px + 20, de = p.sx + p.pex + p.px + a, busca = (d.querySelector(".esc-busca") || 0).offsetHeight && W < V.cv.clientHeight, S = p.id === "sol" ? [[p.sx, ar], [p.sx + p.px + 10 + a, p.sy], [p.sx + p.px + 10 + a, ar], [p.sx, ab + 20]] : [[p.sx, ar], [p.sx, ab], [de, p.sy], [de, V.cv.clientHeight - 18], [de, ar]], q = sitio(a - 8, busca && S[2] ? [S[1], S[0]].concat(S.slice(2)) : S); x = q[0]; y = q[1]; }
    e.style.transform = "translate(" + lim(a, W - a, x).toFixed(1) + "px," + Math.max(20, y).toFixed(1) + "px) translate(-50%,-50%)"; e.classList.add("va"); if (ms) Z.calla = setTimeout(function () { e.classList.remove("va"); }, ms);
  }
  function solToma(e) {   // el nombre de la luz (di) va encima del riel: ni el dedo ni un botón lo tapan
    var H = V.cv.clientHeight, g = Math.min(280, H * .42), k = elSol(), a = lim(Math.min(70, H * .1), H - g - 24, e.clientY - (1 - k) * g); if (Z.abre) pregunta(false, true);
    Z.dedo = { x: e.clientX, y0: e.clientY, k0: k, k: k, a: a, g: g, dijo: "" }; Z.dedo.di = sitio(52, [[e.clientX, a - 24], [e.clientX + 64, a - 24], [e.clientX - 64, a - 24], [e.clientX + 72, a + g], [e.clientX - 72, a + g]]); V.via.style.height = g + "px"; V.via.classList.add("va"); if (w.navigator.vibrate) try { w.navigator.vibrate(6); } catch (x) {} solMueve(e);
  }
  function solMueve(e) {
    var o = Z.dedo; if (!o) return; var k = lim(0, 1, o.k0 - (e.clientY - o.y0) / o.g), x = e.clientX, y = o.a + (1 - k) * o.g;
    if (Math.abs(k - o.k) > 1e-4) { o.k = k; ponLuz(k); } V.via.style.transform = "translate(" + x + "px," + o.a + "px)"; if (SN().astro) SN().astro.mano({ x: x, y: y });
    var t = laLuz(); if (o.dijo && t !== o.dijo && w.navigator.vibrate) try { w.navigator.vibrate(5); } catch (z) {} o.dijo = t; dice(t, 0, o.di[0], o.di[1]); pide();
  }
  function solDeja(calla) {
    var o = Z.dedo; if (!o) return; Z.dedo = null; V.via.classList.remove("va"); if (SN().astro) SN().astro.mano(null);
    if (Math.abs(o.k - o.k0) > .02) eligeLuz(o.k, 1); else ponLuz(Z.de ? Z.de.k : null); if (!calla) pregunta(true);
  }
  function espera() { clearTimeout(Z.reloj); Z.reloj = setTimeout(function () { pregunta(false); }, ESPERA_MS); }
  /* «¿Hasta cuándo la dejo así?»: 1 h, 2 h, 3 h o Automático. Sin respuesta en 8 s queda 1 hora (o automática, si no se movió) */
  function pregunta(on, calla) {
    clearTimeout(Z.reloj); if (!on && !Z.abre) return; var foco = d.activeElement && d.activeElement._c && DICE[d.activeElement._c.id];
    Z.abre = on; Z.sale = true; acomoda(); if (on) { espera(); dice(PREGUNTA); return; }
    if (foco) V.bots.sol.focus({ preventScroll: true }); if (calla) dice(""); else dice(Z.de ? "Luz así hasta " + reloj(Z.de.hasta) : "Luz automática", 2600);
  }
  var LUCES = {
    sol: function () { if (Z.abre) pregunta(false); else pregunta(true); },
    auto: function () { luzAuto(); pregunta(false); }
  }; LUCES.h1 = LUCES.h2 = LUCES.h3 = function (id) { eligeLuz(Z.de ? Z.de.k : elSol(), +id.slice(1)); pregunta(false); };

  /* ——— Alma: se lee, nunca se mueve ——— */
  function laRoca(noche) {
    var x = SN().expandida, el = x && x.piedra && x.piedra(); if (!el || !V.D) return null; if (V.roca !== el) sigueA(el);
    var q = getComputedStyle(el), s = el.style, tam = parseFloat(s.width) || el.offsetWidth; if (!tam || q.visibility === "hidden" || q.transform === "none") return null;
    var t = new DOMMatrix(q.transform), z = q.scale && q.scale !== "none" ? parseFloat(q.scale) || 1 : 1, a = t.a * z, b = t.b * z, c = t.c * z, e = t.d * z, det = a * e - b * c; if (!(Math.abs(det) > 1e-4)) return null;
    var R = tam / 2, r = R * Math.sqrt(Math.abs(det)), W = V.cv.clientWidth, H = V.cv.clientHeight, D = V.D;
    /* qué tan cerca flota: al fondo del cuarto como en su casa, y más cerca si bajó tanto que ahí ya sería piso (o tan arriba que ya sería techo) */
    var v = 2 * t.f / H - 1, rr = 2 * r / H, l = Math.min(D.ZC, D.YC / .47 / Math.max(.05, v + rr), 1.83 / .47 / Math.max(.05, rr - v)), luz = x.brillo && x.brillo() || { fuerza: 0, color: [255, 255, 255] };
    var co = luz.color.map(function (n) { return Math.pow(n / 255, 2.2); }), mx = Math.max(co[0], co[1], co[2]) || 1;
    return { giro: Math.atan2(c - b, a + e), r2: r, tam: tam, x: t.e, y: t.f, D: tam * Math.max(1, Math.hypot(a, b), Math.hypot(c, e)), I: [e / det / R, b / det / R, c / det / R, a / det / R], p: D.enPantalla(V.vista, t.e, t.f, l), r: r * D.porPunto(l), luz: Math.min(.85, luz.fuerza * (.16 + .7 * noche) + .15 * noche), tinte: co.map(function (n) { return n / mx; }), alfa: +q.opacity, l: l };
  }
  /* Su cara, tallada: el mismo dibujo de siempre (.san-st-spark: el logo, las letras que caminan, los ojos, las expresiones, los accesorios),
     copiado trazo por trazo a un lienzo cada vez que cambia. Si algo no se sabe copiar, la cara de siempre se queda a la vista, encima. */
  var TALLA = 1024, TRAZOS = {}, lienzo = null;
  function copia(x, el, o) {
    if (el.nodeType !== 1) return true; var t = el.tagName.toLowerCase(), a = el.getAttribute("opacity"), v = a == null ? o : o * a; if (v < .004 || el.hasAttribute("hidden") || /^(style|title|defs)$/.test(t)) return true;
    x.save(); var m = el.transform && el.transform.baseVal && el.transform.baseVal.numberOfItems ? el.transform.baseVal.consolidate().matrix : null, bien = true, n = function (k) { return parseFloat(el.style.getPropertyValue(k) || el.getAttribute(k)) || 0; }; if (m) x.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    if (t === "svg") { x.beginPath(); x.rect(n("x"), n("y"), n("width"), n("height")); x.clip(); }
    if (t === "g" || t === "svg") for (var i = 0; i < el.childNodes.length; i++) bien = copia(x, el.childNodes[i], v) && bien;
    else if (t === "path") {
      var D = el.getAttribute("d"), p = TRAZOS[D] || new Path2D(D), s = el.getAttribute("stroke"), L, f; if (!/san-ojo/.test(el.getAttribute("class") || "")) TRAZOS[D] = p; x.globalAlpha = v; if (el.getAttribute("fill") !== "none") x.fill(p);
      if (s && s !== "none") {
        x.lineWidth = n("stroke-width") || 1; x.lineCap = el.getAttribute("stroke-linecap") || "butt"; x.lineJoin = el.getAttribute("stroke-linejoin") || "miter"; x.miterLimit = n("stroke-miterlimit") || 4;
        f = el.getAttribute("pathLength") ? n("stroke-dashoffset") : 0; if (f) { L = el.getTotalLength(); x.setLineDash([L, L]); x.lineDashOffset = f * L; } if (f < .998) x.stroke(p);
      }
    } else bien = false;
    x.restore(); return bien;
  }
  function laCara(el) {
    var s = el.querySelector(".san-st-spark"); if (!s) return; var svg = [].find.call(s.children, function (e) { return e.getClientRects().length; }), q = getComputedStyle(s), c = lienzo || (lienzo = Object.assign(d.createElement("canvas"), { width: TALLA, height: TALLA })), x = c.getContext("2d"), bien = true;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, TALLA, TALLA); x.fillStyle = x.strokeStyle = "#000";
    if (svg) {
      var b = svg.viewBox.baseVal, k = (parseFloat(getComputedStyle(svg).width) || 0) / b.width * (TALLA * 50 / 88) / ((parseFloat(el.style.width) || el.offsetWidth) / 2); x.setTransform(k, 0, 0, k, TALLA / 2 - (b.x + b.width / 2) * k, TALLA / 2 - (b.y + b.height / 2) * k);
      for (var i = 0; i < svg.childNodes.length; i++) bien = copia(x, svg.childNodes[i], +q.opacity) && bien;
    }
    V.D.cara(c); if (V.tallada !== bien) { V.tallada = bien; h.classList.toggle("i3d-cara", bien && h.classList.contains("i3d-alma")); }
  }
  /* Cada cuadro de la roca cambia su estilo: ahí mismo, antes de que se pinte, se dibuja el cuarto. Así su cara y su cuerpo van siempre juntos. */
  function sigueA(el) {
    if (V.oido) V.oido.disconnect(); V.roca = el; var antes = "";
    V.oido = new MutationObserver(function () { if (!V.vivo || V.aparte || d.hidden || el.style.cssText === antes) return; antes = el.style.cssText; V.oyo = w.performance.now(); cuadro(V.oyo); }); V.oido.observe(el, { attributes: true, attributeFilter: ["style", "class"] });
    if (V.ve) V.ve.disconnect(); V.sucia = true; var s = el.querySelector(".san-st-spark"); V.ve = new MutationObserver(function () { V.sucia = true; pide(); }); if (s) V.ve.observe(s, { attributes: true, childList: true, subtree: true });
  }
  /* Lo que la siesta tiene en las manos se ve como siempre, encima del cuarto; su gemelo de gel se guarda hasta que vuelve a su lugar. */
  function manos() {
    var en = h.hasAttribute("data-siesta"); if (!en && !V.sueltos.length) return; var A = w.AlmaFisica, L = en && SN().siesta ? SN().siesta().roca.ignora || [] : [], cambia = false;
    L.forEach(function (el) { if (V.sueltos.indexOf(el) < 0 && el.style.visibility !== "hidden") {   // lo que el inicio tiene guardado (silenciar el micrófono, fuera de una llamada) sigue guardado
      V.sueltos.push(el); el.classList.add("i3d-va"); cambia = true; } });
    V.sueltos = V.sueltos.filter(function (el) { if (L.indexOf(el) >= 0) return true; var q = A && A.donde ? A.donde(el) : null; if (q && (q.agarrado || q.lejos > 1.5)) return true; el.classList.remove("i3d-va"); cambia = true; return false; });
    if (cambia) { V.B.forEach(function (c) { c.fuera = V.sueltos.indexOf(c.real) >= 0; V.bots[c.id].style.visibility = c.fuera || c.p.ida ? "hidden" : ""; }); talla(); }
  }

  /* ——— La luz de la hora ——— */
  var elSol = function () { var A = w.AlmaHabitacion; return A && A.estado ? lim(0, 1, +A.estado().sol) : .78; };
  /* de qué lado de Alma va el astro (su ángulo, 0 arriba): de ahí llega la luz */
  var elLado = function () { var a = V.roca && V.roca.querySelector(".san-astro"), g = a ? parseFloat(a.style.getPropertyValue("--astro-a")) : NaN, l = isFinite(g) ? lim(-.85, .85, 1.1 * Math.sin(g * G)) : -.78, q = SN().astro && SN().astro.donde(), b = V.alma;
    if (q && q.k > 0 && b) { var x = q.x - b.x; l += (lim(-.85, .85, 1.1 * x / Math.max(b.D * .5, Math.hypot(x, q.y - b.y))) - l) * q.k; } return l; };   // en el dedo, la luz llega de donde está
  function luz() {
    var k = V.sol, L = [V.lado * 1.14, .36 + .40 * k, .62], l = Math.hypot(L[0], L[1], L[2]);
    return { cielo: V.cie, dia: .10 + .90 * suave(.10, .55, k), L: L.map(function (v) { return v / l; }), };
  }
  function cieloVa(f) {   // el cielo de la fase de Alma, con su paso de una a otra; devuelve cuánto le falta
    var F = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase() : {}, A = CIELO[F.de] || CIELO[F.fase] || CIELO.dia, B = CIELO[F.a] || A, k = F.k || 0, falta = 0; if (!V.cie) { V.cie = new Float32Array(15); f = 1; }
    for (var i = 0; i < 15; i++) { var x = A[i] + (B[i] - A[i]) * k - V.cie[i]; falta = Math.max(falta, Math.abs(x) * (1 - f)); V.cie[i] += x * f; } return falta;
  }

  /* Al paso de Alma (Decisión 132 (docs/decisiones/132-alma-y-su-entorno.md), ahora en el gel): lo que ella pisa se hunde justo ahí, más cuanto más encima, y
     la sigue; la orilla se dobla hacia afuera alrededor de ella y, al irse, tiembla y se levanta. Solo la mira: nunca la mueve. De 0 a 1. */
  function alPaso(p) {
    var a = V.alma; if (!a || !(a.alfa > .2)) return 0; var x = a.x - lim(p.sx - p.pex, p.sx + p.pex, a.x), y = a.y - lim(p.sy - p.pey, p.sy + p.pey, a.y), mete = a.D / 2 + p.px - Math.hypot(x, y); if (mete <= 0) return 0;
    var r = p.t[0] * .55; p.dedo = [lim(-p.ex - r, p.ex + r, (a.x - p.sx) * p.k), lim(-p.ey - r, p.ey + r, (p.sy - a.y) * p.k)]; var f = suave(0, p.px * 1.5, mete), n = Math.hypot(x, y), W = V.cv.clientWidth, H = V.cv.clientHeight, col = p.pey > 1, ux = -x / (n || 1), uy = -y / (n || 1), c = suave(p.px * .5, 0, n);
    if (c > 0) { if (col) ux += ((p.sx < W / 2 ? -1 : 1) - ux) * c; else uy += ((p.sy < H / 2 ? -1 : 1) - uy) * c; }   // si está justo encima, hacia la orilla de la pantalla
    p.cede = [ux * f * p.px * (p.sola ? .4 : .32), uy * f * p.px * (p.sola ? .4 : .32)]; p.ancho = Math.max(p.alcance0, a.D * .62 * p.k); return f;
  }
  /* El gel se mueve con resortes blandos: el centro sigue un poco al dedo, el resto se estira, y todo tiembla antes de quedarse. Con «reducir
     movimiento» obedece al dedo y no tiembla. Devuelve si algo se movió. */
  function gelatina(dt, noche) {
    var D = V.D, v = V.vista, c = D.camara(v.g, v.a), al = V.quieto ? 0 : 1, n = 4, q = dt / n, vivo = false, e = function (x) { return 1 - Math.exp(-dt * x); };
    V.P.forEach(function (p) {
      var barra = !p.sola, on = V.t * 1.5 + p.fase, sig = barra ? .22 : .62, R = p.t[0], i, des = D.enPantalla(v, p.sx + p.tira[0] * sig - v.g * 70, p.sy + p.tira[1] * sig + al * Math.sin(on) * (barra ? 1.4 : 2.6), p.l);
      if (!p.p) p.p = des.slice(); var hu = p.aprieta || p.ida ? 0 : alPaso(p), ce = hu > 0 ? p.cede : [0, 0], go = [(p.tira[0] * (1 - sig) + ce[0]) * p.k, -(p.tira[1] * (1 - sig) + ce[1]) * p.k], li = p.alcance * .62, lg = Math.hypot(go[0], go[1]); if (lg > li) { go[0] *= li / lg; go[1] *= li / lg; }
      var w0 = p.aprieta ? 30 : 15.5, z = p.aprieta ? .75 : V.quieto ? 1 : .15, ob = p.aprieta ? R * p.f * .62 : hu * R * p.f * .58, cosa = V.dedo && V.dedo.p === p && V.dedo.c || p.cosas[p.esta] || p.cosas[0], xp = (p.pey > 1 ? -cosa.y : cosa.x) * p.k;
      for (var j = 0; j < n; j++) {
        for (i = 0; i < 3; i++) { p.v[i] += ((des[i] - p.p[i]) * 200 - (V.quieto ? 28 : 14) * p.v[i]) * q; p.p[i] += p.v[i] * q; }
        for (i = 0; i < 2; i++) { p.gv[i] += ((go[i] - p.goma[i]) * w0 * w0 - 2 * z * w0 * p.gv[i]) * q; p.goma[i] += p.gv[i] * q; }
        p.hv += ((ob - p.hueco) * 420 - (p.aprieta ? 20 : V.quieto ? 41 : 7) * p.hv) * q; p.hueco += p.hv * q; p.sv += (((p.aprieta ? .055 : hu * .05) - p.s) * 360 - (V.quieto ? 38 : 6) * p.sv) * q; p.s += p.sv * q;
        if (p.pildora[2]) { p.pv += ((xp - p.pildora[0]) * 330 - (V.quieto ? 36 : 20) * p.pv) * q; p.pildora[0] += p.pv * q; }
      }
      p.alcance += (p.alcance0 + ((p.ancho || 0) - p.alcance0) * Math.min(1, hu * 2) - p.alcance) * e(p.aprieta ? 30 : 12); if (hu > 0 !== !!p.pasa) { if (p.pasa) tiembla(p, .45); p.pasa = hu > 0; }
      p.pildora[1] += ((cosa.pil || 0) * p.k - p.pildora[1]) * e(12); p.onda[0] *= Math.exp(-dt * 3.4); p.onda[1] += dt * 17;
      var a = lim(-.16, .16, p.s), b = al * .010 * Math.sin(on * 1.9), u = p.pex > 1 ? .35 : 1, o = p.pey > 1 ? .35 : 1; p.S = [1 + (a + b) * u, 1 + (a - b) * o, 1 / ((1 + a) * (1 + a))];
      p.incl[0] += (lim(-.4, .4, -p.v[1] * .5) - v.a - p.incl[0]) * e(10); p.incl[1] += (lim(-.4, .4, p.v[0] * .5) * (p.pex > 1 ? .2 : 1) + v.g - p.incl[1]) * e(10);
      p.nace -= V.real; var va = p.ida || p.sola && p.cosas[0].fuera ? 0 : 1; if (p.nace < 0 && p.crece !== va) { p.crece = V.quieto ? va : va ? Math.min(1, p.crece + V.real * 3.4) : Math.max(0, p.crece - V.real * 6); if (p.crece === 1) tiembla(p, .7); vivo = true; }
      p.toca = Math.max(0, p.toca - dt * 1.6); var L = noche * .34 + p.toca * .35 + (p.puesto ? .3 : 0) + p.aprieta * .12, falta = L - p.luz; p.luz += falta * e(9);
      if (Math.hypot(p.v[0], p.v[1], p.v[2]) + Math.abs(p.gv[0]) + Math.abs(p.gv[1]) + Math.abs(p.hv) + Math.abs(p.sv) + Math.abs(p.pv) + Math.abs(falta) > 4e-3 || p.aprieta) vivo = true;
      var s = D.aPantalla(v, p.p), gx = p.goma[0] / p.k * .8, gy = -p.goma[1] / p.k * .8, pone = function (b, x, y) { if (b) b.style.transform = "translate(" + (s[0] + gx + x).toFixed(1) + "px," + (s[1] + gy + y).toFixed(1) + "px) translate(-50%,-50%)"; };
      if (barra) pone(V.bots["g-" + p.id], 0, 0); p.cosas.forEach(function (c) { pone(V.bots[c.id], c.x, c.y); });
    });
    return vivo;
  }

  /* un paso del mundo; devuelve si todo está quieto */
  function paso(dt) {
    var f = V.quieto ? 1 : 1 - Math.exp(-dt * 9), falta = cieloVa(V.quieto ? 1 : 1 - Math.exp(-dt * 4)), la = elLado(); V.t += dt; manos();
    falta += Math.abs(V.solVa - V.sol) + Math.abs(V.dest.g - V.vista.g) + Math.abs(V.dest.a - V.vista.a) + Math.abs(la - V.lado); V.sol += (V.solVa - V.sol) * f; V.vista.g += (V.dest.g - V.vista.g) * f; V.vista.a += (V.dest.a - V.vista.a) * f; V.lado += (la - V.lado) * f;
    if (V.son) V.son.cuadro(); if (Z.sale && !Z.abre) { var tp = V.P.find(function (p) { return p.id === "tiempo"; }); if (!tp || tp.crece < .02) { Z.sale = false; acomoda(); } }
    return !gelatina(dt, noche()) && falta < 1e-3 && !V.dedo;
  }
  var noche = function () { return 1 - suave(.10, .42, V.sol); };
  /* Alma nunca queda tapada: si pasa por donde está un nombre o un número, se guardan mientras tanto */
  function despeja() { var a = V.alma; V.B.forEach(function (c) { var b = V.bots[c.id], x = c.p.sx + c.x, y = c.p.sy + c.y, no = c.p.crece < .7; if (!no && b.firstChild && a) { var m = CON_NOMBRE[c.id] ? b.firstChild.offsetWidth / 2 : c.an, z = CON_NOMBRE[c.id] ? y + c.al + 14 : y; no = Math.hypot(Math.max(0, Math.abs(a.x - x) - m), Math.max(0, Math.abs(a.y - z) - 12)) < a.D / 2 + 6; } if (c.tapa !== no) { c.tapa = no; b.classList.toggle("bajo", no); b.classList.toggle("nace", c.p.crece < .1); } }); }   // al nacer (girar el aparato), el letrero se guarda de una: sin quedarse un momento solo donde estaba
  function pinta() { V.alma = laRoca(noche()); despeja(); if (V.alma && (V.sucia || V.alma.tam !== V.tam)) { V.sucia = false; V.tam = V.alma.tam; laCara(V.roca); }
    if (V.alma && !V.aparte && w.performance.now() > V.entero) { V.entero = Infinity; h.classList.add("i3d-alma"); h.classList.toggle("i3d-cara", !!V.tallada); }   // el cuerpo plano se va cuando el cuarto ya se ve entero
    V.D.dibuja(Object.assign({ geles: V.P.filter(function (p) { return p.hoja && p.p; }), alma: V.alma }, V.vista, luz()), V.esc, imagen()); }
  /* LA CADENA DE IMAGEN del motor (js/alma-motor-cubo.js): cuánto cine lleva el inicio. 0 (como siempre): Juan miró el banco «Imagen de cine» y eligió «como hoy» (30-dic-2026);
     solo si él lo pide otra vez, se cambia IMAGEN aquí (AlmaMotorCubo.IMAGEN.suave o .intenso) y nada más. La plantilla de luz y las nubes salen de la fase de Alma (SAVidrio.fase) y las hojas se
     mecen con el tiempo de la página; quieto (ahorro o «reducir movimiento»), ni se mecen ni hay desenfoque ni estela. El nivel lo elige el motor (puntos).
     Decisión 252 (docs/decisiones/252-imagen-de-cine.md) */
  var IMAGEN = 0;
  function imagen() { var M = w.AlmaMotorCubo, k = V.imagen || IMAGEN; if (!k || !M.plantilla) return null; var q = V.quieto || ahorra(), F = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase() : null; if (ahorra()) V.nivel = "bajo"; return { imagen: k, nivel: V.nivel, calma: q, plantilla: M.plantilla(F, V.t, q), nubes: M.nubes(F, V.t, q) }; }
  /* NITIDEZ (Juan, 29-dic-2026: «está borroso»). Alma, sus letras y los íconos nunca bajan de 2 puntos por punto de pantalla (o los que tenga la pantalla, si
     tiene menos). Un aparato puede ir a 30 cuadros por decisión suya (bajo consumo, calor): ahí bajar puntos no ayuda y solo emborrona. Por eso se
     PRUEBA: baja al piso, mira si de verdad va más rápido y, si no, los devuelve y no vuelve a probar mientras no vaya todavía más lento. Si ya en el piso cada cuadro
     tarda más de V.rinde ms durante 4 segundos, el cuarto se quita solo y queda el inicio de siempre: nunca un cuarto borroso ni a tirones. */
  var media = function (L) { L = L.slice().sort(function (a, b) { return a - b; }); return L[L.length >> 1]; };
  function puntos(va, hms) {
    if (va > 400) { V.ritmo = []; V.lento = 0; return; }   // volvió de otra pantalla: eso no es lentitud
    V.ritmo.push(va); if (V.ritmo.length > 30) V.ritmo.shift(); if (V.ritmo.length < 30 || hms < V.mira) return; V.mira = hms + 250; V.ms = media(V.ritmo);
    /* con la cadena de imagen, primero baja ella (alto → medio → bajo) y solo después se prueban los puntos: lo último que se toca es la nitidez */
    if (V.imagen || IMAGEN) { var nv = w.AlmaMotorCubo.nivel(V.niv, V.ms, hms, ahorra()); if (nv !== V.nivel) { V.nivel = nv; V.ritmo = []; return; } if (nv !== "bajo" && V.ms > w.AlmaMotorCubo.RITMO.lento) return; }
    if (V.prueba) { if (V.ms > V.prueba.ms * .88) { V.esc = V.prueba.esc; V.probado = V.prueba.ms; V.probo = hms; } else V.tope = V.esc; V.prueba = null; V.ritmo = []; return; }
    if (V.ms > 21 && V.esc > V.piso && (!V.probado || V.ms > V.probado * 1.3 && hms - V.probo > 6e4)) { V.prueba = { ms: V.ms, esc: V.esc }; V.esc = V.piso; V.ritmo = []; return; }
    if (V.ms > V.rinde && V.esc <= Math.max(V.piso, V.tope)) { if (!V.lento) V.lento = hms; if (hms - V.lento > 4000) { V.rendido = true; w.setTimeout(apaga, 0); } } else V.lento = 0;
  }
  function cuadro(hms) {
    var va = hms - (V.an || hms - 16), dt = lim(.001, .05, va / 1000); if (V.an && va < 4) { pinta(); return; }   // el mismo cuadro, pero la roca volvió a moverse: su cuerpo va donde ella quedó
    if (V.an) puntos(va, hms);
    V.real = V.an ? lim(.001, .3, va / 1000) : dt; V.an = hms; V.duerme = paso(dt); pinta();
  }
  /* El único bucle. Mientras la roca se mueve, ella marca el cuadro (sigueA) y este solo espera; se duerme con la capa apartada, la pantalla
     oculta o (quieto) cuando todo llegó. */
  function ciclo(hms) {
    V.raf = 0; if (!V.vivo || V.aparte || d.hidden || !V.D) return;
    if (hms - V.oyo > 60) cuadro(hms); if (V.quieto && V.duerme && V.entero === Infinity) { V.an = 0; return; } V.raf = w.requestAnimationFrame(ciclo);
  }
  function pide() { if (!V.raf && V.vivo && !V.aparte && !d.hidden && V.D) { V.duerme = false; V.raf = w.requestAnimationFrame(ciclo); } }

  function pon(si) {
    V.aparte = !si; [V.capa, V.toque].forEach(function (x) { x.classList.toggle("fuera", !si); }); V.toque.inert = !si; if (si) V.toque.removeAttribute("aria-hidden"); else V.toque.setAttribute("aria-hidden", "true");
    h.classList.toggle("i3d-on", si); V.entero = si ? w.performance.now() + 320 : Infinity; if (!si) h.classList.remove("i3d-alma", "i3d-cara");
  }
  function aparta() { if (V.capa && !V.aparte) { if (V.dedo) V.dedo.p.aprieta = 0; V.dedo = null; solDeja(true); if (Z.abre) pregunta(false, true); dice(""); pon(false); } }
  function vuelve() { if (!V.capa || !V.vivo || !V.aparte) return; V.an = 0; revisa(); alinea(); pinta(); pon(true); pide(); }   // primero se dibuja y después se enseña: nunca un cuadro vacío
  /* lo que cambia solo: el sol, la hora, los números, qué apps salen en el menú, el lugar de la hora y dónde está la barra de arriba */
  function revisa() {
    if (!V.D) return; var s = elSol(), ini = $("ini-arriba"), casa = SN().casaRoca && SN().casaRoca(); if (Math.abs(s - V.solVa) > 1e-3) { V.solVa = s; pide(); }
    var x = [appsDelMenu().slice(0, APPS_MAX).map(function (b) { return b.getAttribute("aria-label"); }).join(), h.classList.contains("arriba-lugar"), centroDeLos4(), ini && ini.offsetTop, casa && casa.s | 0, casa && casa.y | 0, $("b-conf") && $("b-conf").hidden, (d.querySelector(".esc-busca") || 0).offsetHeight].join("|"); if (x !== V.huella) { V.huella = x; acomoda(); return; }
    if (laTarjeta().join("|") !== V.tarjeta) talla(); V.B.forEach(nombra); if (V.quieto) pide();
  }
  /* cada 0,7 s (y en cuanto cambia la página): si algo se abrió encima, la capa se aparta; si todo se cerró, vuelve */
  function vigila() { if (!V.vivo || Date.now() < (V.gracia || 0)) return; var r = reposo(); if (r && V.aparte) vuelve(); else if (!r && !V.aparte) aparta(); }

  var carga = function (src) { return new Promise(function (ok, mal) { var s = d.createElement("script"); s.src = src; s.onload = ok; s.onerror = mal; d.head.appendChild(s); }); };
  var raiz = function () { var s = d.querySelector('script[src*="alma-inicio3d.js"]'); return s ? s.src.replace(/js\/alma-inicio3d\.js.*$/, "") : "../"; };
  /* Lo que se baja del Motor propio, con su ?v= (si cambia uno, sube el suyo; lo revisa .github/inicio3d.js) */
  var MOTOR = [["AlmaMotorCubo", "js/alma-motor-cubo.js?v=2026-12-30-chispas"], ["AlmaMotorSonido", "js/alma-motor-sonido.js?v=2026-12-29-gel"]];

  async function arma() {
    var R = raiz(); await Promise.all(MOTOR.map(function (x) { return w[x[0]] ? 0 : carga(R + x[1]); }));
    estilo(); var c = d.createElement("div"), t = d.createElement("div"), cv = d.createElement("canvas"), D = null;
    c.className = "i3d fuera"; c.id = "i3d"; c.setAttribute("aria-hidden", "true"); t.className = "i3d-t fuera"; t.id = "i3d-t"; t.setAttribute("role", "group"); t.setAttribute("aria-label", "Tu inicio en 3D");
    [c, t].forEach(function (x) { x.setAttribute("data-sa-de-alma", ""); x.setAttribute("data-sa-luz", "no"); }); t.style.padding = "env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
    var via = d.createElement("div"), di = d.createElement("div"); via.className = "i3d-via"; via.setAttribute("aria-hidden", "true"); di.className = "i3d-di"; di.setAttribute("role", "status"); t.appendChild(via); t.appendChild(di);
    c.appendChild(cv); d.body.appendChild(c); d.body.appendChild(t);
    try { D = w.AlmaMotorCubo(cv); } catch (e) { console.error(e); } if (!D) { c.remove(); t.remove(); return null; }
    V.capa = c; V.toque = t; V.via = via; V.di = di; V.cv = cv; V.D = D; V.quieto = ahorra() || w.matchMedia("(prefers-reduced-motion:reduce)").matches; V.piso = Math.min(w.devicePixelRatio || 1, 2); V.esc = ahorra() ? V.piso : Math.min(w.devicePixelRatio || 1, 3); V.tope = V.esc; V.ritmo = []; V.prueba = null; V.lento = V.probado = V.probo = 0;
    V.sol = V.solVa = elSol(); V.cie = null; cieloVa(1); V.vista = { g: 0, a: 0 }; V.dest = { g: 0, a: 0 }; V.P = []; V.bots = {}; V.roca = null; V.son = w.AlmaMotorSonido ? w.AlmaMotorSonido() : null; if (V.son) V.son.prender(guardado(SON)); dedos(t);
    cv.addEventListener("webglcontextlost", function () { apaga(); c.remove(); t.remove(); V.D = V.capa = V.toque = V.cv = null; });   // sin lienzo: el inicio de siempre
    new ResizeObserver(function () { if (V.vivo && V.D === D) { acomoda(); if (!V.aparte && !d.hidden) pinta(); } }).observe(cv);   // y se dibuja ya, en el mismo cuadro en que cambió el tamaño
    new MutationObserver(function () { if (V.D === D) vigila(); }).observe(h, { attributes: true, attributeFilter: ["class", "data-apertura"] });
    if ($("hola")) new MutationObserver(function () { if (V.vivo && V.D === D) setTimeout(revisa, $("hola").classList.contains("on") ? 0 : 260); }).observe($("hola"), { attributes: true, attributeFilter: ["class"] });   // el saludo se va y entra la hora
    return D;
  }
  async function prende() {
    if (V.vivo) return true; if (apagable()) return false;
    V.vivo = true;
    try {
      if (!V.D) { if (!V.cargando) V.cargando = arma(); var D = await V.cargando; V.cargando = null; if (!D) { V.vivo = false; return false; } }
      if (!V.vivo) return false;
      clearInterval(V.reloj); luzPaso(); V.reloj = setInterval(function () { luzPaso(); vigila(); if (V.D && V.vivo && !V.aparte && !d.hidden) revisa(); }, 700);
      V.capa.hidden = V.toque.hidden = false; acomoda(); if (reposo()) vuelve(); return true;
    } catch (e) { console.error(e); V.vivo = false; V.cargando = null; apaga(); return false; }
  }
  function apaga() { V.vivo = false; clearInterval(V.reloj); V.reloj = 0; if (V.raf) w.cancelAnimationFrame(V.raf); V.raf = 0; if (V.capa) { aparta(); pon(false); V.capa.hidden = V.toque.hidden = true; } if (Z.puesta) { Z.puesta = false; ponLuz(null); } }   // apagado, la luz es la de la hora
  d.addEventListener("visibilitychange", function () { if (!d.hidden && V.vivo) luzPaso(); if (!d.hidden && V.vivo && !V.aparte) { V.an = 0; revisa(); pide(); } });
  w.addEventListener("deviceorientation", function (e) { if (!V.vivo || V.dedo || V.quieto || e.gamma == null) return; V.dest.g = lim(-.09, .09, -e.gamma / 260); });   // el cuarto se asoma; Alma queda en su lugar

  /* Ajustes › Tú › «Inicio en 3D» (#i-3d) y «Sonido del gel» (#i-3d-son) en alma/inicio.html */
  function engancha() {
    var i = $("i-3d"), s = $("i-3d-son"); if (!i) return; var fila = i.closest(".fila"), fs = s && s.closest(".fila");
    if (apagable() || !w.WebGL2RenderingContext) { if (fila) fila.hidden = true; if (fs) fs.hidden = true; return; }
    var ve = function () { if (fs) fs.hidden = !i.checked || enApp(); };   // en la app la puerta de los sonidos todavía no los deja: no se ofrece
    i.checked = guardado(); ve();
    i.onchange = function () { var on = i.checked; guarda(on); ve(); if (on) { prende().then(function (ok) { if (!ok) { i.checked = false; guarda(false); ve(); } }); } else { Z.de = null; luzGuarda(); apaga(); } };
    if (s) { s.checked = guardado(SON); s.onchange = function () { guarda(s.checked, SON); if (V.son) V.son.prender(s.checked); }; }
  }
  function arranca() { engancha(); if (guardado()) { if (!apagable()) { Z.de = luzLee(); luzPaso(); } prende(); } }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", arranca); else arranca();

  w.AlmaInicio3D = { prende: prende, apaga: apaga, activo: function () { return V.vivo; }, reposo: reposo, hace: HACE, _V: V, _Z: Z, puntos: puntos,
    /* para las pruebas (.github/inicio3d-navegador.js): la cara tallada, y pasar el tiempo sin esperar */
    copia: copia, cara: function () { if (V.roca) laCara(V.roca); return lienzo; },
    adelanta: function (s) { V.real = 1 / 60; for (var i = 0; i < s * 60; i++) paso(1 / 60); pinta(); } };
})(window, document);
