/* El fondo de Alma: un solo lugar (inicio, claudio y google lo cargan). Solo el fondo: el halo no lo sigue (Juan, 4-dic-2026:
   el fondo, el halo y el globo de la roca abren juntos como un paquete; luego el fondo va con la hora o el clima y el halo
   cambia solo con la conversación).
   Juan, 4-dic-2026: «la pantalla de Alma al inicio siempre debe ser el fondo y el halo que teníamos seleccionado, y poco a
   poco, mientras Alma esté abierta, hace la transición hacia el fondo que se adecúe al momento». Y sus dos fotos de atardecer
   son para el atardecer (unos 40 minutos), no para todo el día.
   · Al abrir: siempre el fondo base (atardecer-difuso.jpg) y el halo de siempre (ROCA.halo.estados.alma). Sin parpadeos.
   · Con la página abierta: a los pocos segundos pasa despacio (fundido) al fondo del momento, y vuelve igual cuando el
     momento termina. Se revisa cada minuto.
   · Momento de hoy: la puesta de sol en Valencia, de 20 minutos antes a 20 minutos después, con una de las dos fotos de
     Juan (una cada día).
   · El fondo por clima y por hora del día (registro pjmx7weiwh728, Juan elige A · B · C) entra aquí como otro momento.
   El cielo por fase (Juan, 11-dic-2026, banco «Menú único y cielo por hora»): el fondo sigue la fase del día de
   SAVidrio.fase (js/sa-nav.js, la única que la decide). Día = el fondo base de siempre; amanecer, atardecer, anochecer y noche = su
   cielo pintado (CIELO). El atardecer ya no es con las fotos (Juan, 11-dic-2026: «las fotos son demasiado intensas y
   oscuras… recrea un atardecer: abajo rosado-naranja, más arriba más rosado, arriba azul intenso», como el pintado del
   banco): su cielo lleva las nubes del banco (NUBES), pintadas en un lienzo chico que se estira (borroso a propósito). En cada borde, el fundido de la fase (FASE.fundido_min): cada minuto la capa
   sigue su peso con un fundido de un minuto, así el paso es continuo. El sol es el del lugar: la zona del aparato (LUGARES).
   Decisión 035 (docs/decisiones/035-fase-del-dia.md)
   El anochecer (Juan, 12-dic-2026, sus fotos del cielo a las 6 p.m., justo después de la puesta): una quinta fase con su cielo
   liso, sin nubes ni luna: el degradado de la foto (azul pizarra arriba, lavanda, rosa muy pálido y crema en el horizonte),
   con sus propias paradas (pct). Va sobre el atardecer y debajo de la noche. Decisión 041 (docs/decisiones/041-anochecer.md) */
(function (w, d) {
  "use strict";
  /* El lugar del sol: la zona del aparato (la del administrador que lo usa); si no está aquí, Valencia (donde está Juan). */
  var LUGARES = { "Europe/Madrid": [39.47, -0.376], "America/Guatemala": [14.63, -90.51] };
  function lugar() { var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {} return LUGARES[z] || LUGARES["Europe/Madrid"]; }
  var LAT = lugar()[0], LON = lugar()[1];
  /* El cielo pintado (los del banco, de arriba abajo: 5 paradas y el resplandor del horizonte). nubes: las vetas del banco
     (color de las de arriba, de las de abajo y su fuerza); con nubes el cielo se pinta en un lienzo de 1/NITIDO del tamaño.
     pct: dónde va cada parada si no son las 5 de siempre (PCT). El anochecer: los colores de la foto de Juan, muestreados de
     arriba abajo en la columna del centro (Decisión 041). */
  var CIELO = {
    amanecer: { paradas: ["#6F8ED6", "#9CABE2", "#C7B5DE", "#EEC2CB", "#F8D5C0"], brillo: "rgba(255,230,210,.55)" },
    atardecer: { paradas: ["#2C3D9E", "#5659B5", "#AE7EBD", "#EC9CB0", "#F8AD89"], brillo: "rgba(255,203,146,.55)", nubes: ["#EE9EC6", "#FFA487", .82] },
    anochecer: { paradas: ["#5C6A87", "#6B7794", "#828BA8", "#9CA0BC", "#AEAEC4", "#C0BCCB", "#D0C8D0", "#DED2CF", "#D9CAB1", "#E9DFB8"],
      pct: [0, 15, 30, 45, 55, 65, 72, 80, 90, 100], brillo: "rgba(240,228,190,.4)" },
    noche: { paradas: ["#0E1430", "#111834", "#151D3B", "#1E2744", "#2F3550"], brillo: "rgba(166,124,90,.26)" }
  };
  var PCT = [0, 30, 56, 80, 100];                   // dónde va cada parada (de arriba abajo)
  var NITIDO = 5;                                   // el lienzo de las nubes: 1/5 de la pantalla, estirado (borroso)
  /* Las vetas del banco «Menú único y cielo por hora»: las mismas (semilla fija), en fracciones de la pantalla */
  var NUBES = (function () {
    var s = 7, rnd = function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }, out = [], i;
    for (i = 0; i < 34; i++) { var y = .26 + Math.pow(rnd(), .8) * .64; out.push({ x: -.15 + rnd() * 1.3, y: y, len: .22 + rnd() * .5, gr: .02 + rnd() * .035, ang: -.28 - rnd() * .22, a: .35 + rnd() * .65 }); }
    for (i = 0; i < 7; i++) out.push({ x: rnd(), y: .35 + rnd() * .5, len: .5 + rnd() * .4, gr: .12 + rnd() * .1, ang: -.2 - rnd() * .15, a: .22 + rnd() * .2 });
    return out;
  })();
  var ORDEN = ["amanecer", "atardecer", "anochecer", "noche"];   // de abajo arriba: la de arriba se funde sobre la de abajo
  var PASO_MS = 60000;                              // cada minuto la capa sigue su peso, con un fundido de ese mismo minuto
  var MARGEN_MIN = 20;                    // minutos antes y después de la puesta (sin SAVidrio: el atardecer de antes)
  var ESPERA_MS = 4000, FUNDIDO_MS = 9000;
  var BASE = "atardecer-difuso.jpg";
  var src = (d.currentScript && d.currentScript.src) || "";
  var RAIZ = src ? src.replace(/js\/alma-fondo\.js.*$/, "assets/alma/") : "../assets/alma/";

  /* La hora de la puesta de sol (fórmula de la NOAA, con un minuto de error): Date del día de «f». sale = true: el
     amanecer (el estilo Automático del Tablero, js/alma-tablero.js: de la puesta al amanecer, vidrio oscuro). */
  function puesta(f) { return sol(f, false); }
  function amanecer(f) { return sol(f, true); }
  function sol(f, sale) {
    var y = f.getUTCFullYear(), m = f.getUTCMonth(), di = f.getUTCDate();
    var n = Math.round((Date.UTC(y, m, di) - Date.UTC(y, 0, 1)) / 864e5) + 1, r = Math.PI / 180;
    var g = 2 * Math.PI / 365 * (n - 1 + 0.5);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var de = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var c = Math.cos(90.833 * r) / (Math.cos(LAT * r) * Math.cos(de)) - Math.tan(LAT * r) * Math.tan(de);
    var ha = Math.acos(Math.max(-1, Math.min(1, c))) / r;
    return new Date(Date.UTC(y, m, di) + (720 - 4 * (LON + (sale ? ha : -ha)) - eq) * 6e4);
  }

  /* El fondo que toca a la hora «t» (ms; por defecto ahora): { clave: "base" | "a" | "b", foto }. */
  function momento(t) {
    var ahora = new Date(t == null ? Date.now() : t), p = puesta(ahora), min = (ahora - p) / 6e4;
    if (Math.abs(min) <= MARGEN_MIN) { var k = Math.floor(ahora / 864e5) % 2 ? "b" : "a"; return { clave: k, foto: "atardecer-" + k + ".jpg" }; }
    return { clave: "base", foto: BASE };
  }

  var actual = "base", capas = {}, prueba = null, primera = true;
  function pintado(k) {
    var C = CIELO[k], n = C.paradas.length - 1, Q = C.pct || PCT;
    return "radial-gradient(ellipse 90% 55% at 55% 104%," + C.brillo + ",rgba(0,0,0,0) 70%),linear-gradient(180deg," +
      C.paradas.map(function (c, i) { return c + " " + (Q[i] != null ? Q[i] : Math.round(i / n * 100)) + "%"; }).join(",") + ")";
  }
  /* El cielo con nubes, como el banco: degradado, resplandor y vetas en un lienzo chico; se usa estirado (una imagen). */
  function hexRgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (+a.toFixed(3)) + ")"; }
  function lienzo(k) {
    var C = CIELO[k], W = Math.max(8, Math.round((w.innerWidth || 390) / NITIDO)), H = Math.max(8, Math.round((w.innerHeight || 844) / NITIDO)), cv;
    try { cv = d.createElement("canvas"); cv.width = W; cv.height = H; var x = cv.getContext("2d"); if (!x) return ""; } catch (e) { return ""; }
    var gr = x.createLinearGradient(0, 0, 0, H), mn = Math.min(W, H), nA = hexRgb(C.nubes[0]), nB = hexRgb(C.nubes[1]);
    C.paradas.forEach(function (c, i) { gr.addColorStop((C.pct || PCT)[i] / 100, c); });
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    var gl = x.createRadialGradient(W * .55, H * 1.04, 0, W * .55, H * 1.04, Math.max(W, H) * .55);
    gl.addColorStop(0, C.brillo); gl.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gl; x.fillRect(0, 0, W, H);
    NUBES.forEach(function (n) {
      var t = Math.pow(Math.max(0, Math.min(1, n.y)), 1.3), c = nA.map(function (v, i) { return Math.round(v + (nB[i] - v) * t); }), al = C.nubes[2] * n.a;
      x.save(); x.translate(n.x * W, n.y * H); x.rotate(n.ang); x.scale(n.len * W, n.gr * mn * 2.2);
      var rg = x.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, rgba(c, al)); rg.addColorStop(.55, rgba(c, al * .45)); rg.addColorStop(1, rgba(c, 0));
      x.fillStyle = rg; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore();
    });
    try { return cv.toDataURL("image/png"); } catch (e) { return ""; }
  }
  function capaDe(k) {
    if (capas[k] || !d.body) return capas[k];
    var c = capas[k] = d.createElement("div"); c.className = "alma-fondo alma-fondo-" + k; c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;inset:0;z-index:-1;pointer-events:none;background:#B9ABAE center / cover no-repeat;opacity:0";
    if (CIELO[k]) { var img = CIELO[k].nubes ? lienzo(k) : ""; c.style.backgroundImage = img ? 'url("' + img + '")' : pintado(k); if (img) c.style.backgroundSize = "100% 100%"; }
    var antes = null; for (var i = ORDEN.indexOf(k) + 1; i < ORDEN.length && !antes; i++) antes = capas[ORDEN[i]] || null;
    d.body.insertBefore(c, antes || d.body.firstChild);
    return c;
  }
  /* Los pesos de cada capa a la hora «t»: la fase (y, cerca de un borde, el paso de una a otra). Día = ninguna capa. */
  function pesos(t) {
    var V = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase(t) : null, P = { amanecer: 0, atardecer: 0, anochecer: 0, noche: 0 };
    if (!V) { var m = momento(t); if (m.clave !== "base") P.atardecer = 1; return P; }
    if (V.de === V.a || !V.k) { if (V.fase in P) P[V.fase] = 1; return P; }
    var de = V.de, a = V.a, k = V.k;
    if (de in P && a in P) { var arriba = ORDEN.indexOf(a) > ORDEN.indexOf(de); P[arriba ? de : a] = 1; P[arriba ? a : de] = arriba ? k : 1 - k; }
    else if (de in P) P[de] = 1 - k; else if (a in P) P[a] = k;
    return P;
  }
  /* Pone cada capa en su peso: la primera vez con el fundido lento de la apertura; después, con el de un minuto. */
  function poner(P, t, ya) {
    var ms = ya ? 260 : primera ? FUNDIDO_MS : PASO_MS; primera = false;
    ORDEN.forEach(function (k) {
      if (!P[k] && !capas[k]) return;
      var c = capaDe(k); if (!c) return;
      c.style.transition = "opacity " + ms + "ms " + (ms === PASO_MS ? "linear" : "ease");
      void c.offsetWidth; c.style.opacity = String(Math.round(P[k] * 1000) / 1000);
    });
    var V = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase(t) : null;
    actual = V ? V.fase : (P.atardecer ? "a" : "base");
    puestos = P; cieloPon();
  }
  /* El color del cielo que se ve (Giro sin cortes, Juan 11-dic-2026: «hay un gran flash»): el de la capa de arriba que más pesa (su parada del medio) o el del fondo base.
     Es el fondo de la página detrás de las capas (lo que se ve si algo todavía no se pintó al girar: antes, el lila del fondo
     base también de noche) y el de la app (SAGiro.cielo: la vista web y su cubierta). No decide la fase: la lee de los pesos.
     Decisión 037 (docs/decisiones/037-giro-sin-cortes.md) */
  var puestos = null, BASE_COLOR = "#B9ABAE";
  function cielo() {
    var P = puestos; if (!P) return BASE_COLOR;
    for (var i = ORDEN.length - 1; i >= 0; i--) { var k = ORDEN[i]; if ((P[k] || 0) >= .5 && CIELO[k]) return CIELO[k].paradas[Math.floor(CIELO[k].paradas.length / 2)]; }
    return BASE_COLOR;
  }
  var cieloYa = "";
  function cieloPon() { var c = cielo(); if (d.body && cieloYa !== c) { cieloYa = c; d.body.style.backgroundColor = c; } if (w.SAGiro && w.SAGiro.cielo) w.SAGiro.cielo(c); }
  function revisar() { var t = prueba == null ? null : prueba; poner(pesos(t), t); }

  function arrancar() { setTimeout(function () { revisar(); setInterval(revisar, 60000); }, ESPERA_MS); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", arrancar); else arrancar();

  /* probar(t): ver el fondo de la hora «t» (banco de prueba); probar(null) vuelve a la hora real. */
  w.AlmaFondo = { cielo: cielo, momento: momento, puesta: puesta, amanecer: amanecer, base: RAIZ + BASE, actual: function () { return actual; }, lugar: lugar, pesos: pesos,
    /* La persona baja el sol (js/alma-habitacion.js): el cielo la sigue al momento. La hora la pone SAVidrio.hora. Decisión 238 (docs/decisiones/238-habitacion.md) */
    yaMismo: function () { poner(pesos(null), null, true); },
    probar: function (t) { prueba = t == null ? null : +t; revisar(); } };
})(window, document);
