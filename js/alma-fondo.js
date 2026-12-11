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
   SAVidrio.fase (js/sa-nav.js, la única que la decide). Día = el fondo base de siempre; atardecer = las dos fotos de Juan;
   amanecer y noche = su cielo pintado (CIELO). En cada borde, el fundido de la fase (FASE.fundido_min): cada minuto la capa
   sigue su peso con un fundido de un minuto, así el paso es continuo. El sol es el del lugar: la zona del aparato (LUGARES).
   Decisión 035 (docs/decisiones/035-fase-del-dia.md) */
(function (w, d) {
  "use strict";
  /* El lugar del sol: la zona del aparato (la del administrador que lo usa); si no está aquí, Valencia (donde está Juan). */
  var LUGARES = { "Europe/Madrid": [39.47, -0.376], "America/Guatemala": [14.63, -90.51] };
  function lugar() { var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {} return LUGARES[z] || LUGARES["Europe/Madrid"]; }
  var LAT = lugar()[0], LON = lugar()[1];
  /* El cielo pintado del amanecer y de la noche (los del banco, de arriba abajo: 5 paradas y el resplandor del horizonte) */
  var CIELO = {
    amanecer: { paradas: ["#6F8ED6", "#9CABE2", "#C7B5DE", "#EEC2CB", "#F8D5C0"], brillo: "rgba(255,230,210,.55)" },
    noche: { paradas: ["#0E1430", "#111834", "#151D3B", "#1E2744", "#2F3550"], brillo: "rgba(166,124,90,.26)" }
  };
  var PCT = [0, 30, 56, 80, 100];                   // dónde va cada parada (de arriba abajo)
  var ORDEN = ["amanecer", "atardecer", "noche"];   // de abajo arriba: la de arriba se funde sobre la de abajo
  var PASO_MS = 60000;                              // cada minuto la capa sigue su peso, con un fundido de ese mismo minuto
  var MARGEN_MIN = 20;                    // minutos antes y después de la puesta: unos 40 en total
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
    var C = CIELO[k], n = C.paradas.length - 1;
    return "radial-gradient(ellipse 90% 55% at 55% 104%," + C.brillo + ",rgba(0,0,0,0) 70%),linear-gradient(180deg," +
      C.paradas.map(function (c, i) { return c + " " + (PCT[i] != null ? PCT[i] : Math.round(i / n * 100)) + "%"; }).join(",") + ")";
  }
  function capaDe(k) {
    if (capas[k] || !d.body) return capas[k];
    var c = capas[k] = d.createElement("div"); c.className = "alma-fondo alma-fondo-" + k; c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;inset:0;z-index:-1;pointer-events:none;background:#B9ABAE center / cover no-repeat;opacity:0";
    if (CIELO[k]) c.style.backgroundImage = pintado(k);
    var antes = null; for (var i = ORDEN.indexOf(k) + 1; i < ORDEN.length && !antes; i++) antes = capas[ORDEN[i]] || null;
    d.body.insertBefore(c, antes || d.body.firstChild);
    return c;
  }
  /* Los pesos de cada capa a la hora «t»: la fase (y, cerca de un borde, el paso de una a otra). Día = ninguna capa. */
  function pesos(t) {
    var V = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase(t) : null, P = { amanecer: 0, atardecer: 0, noche: 0 };
    if (!V) { var m = momento(t); if (m.clave !== "base") P.atardecer = 1; return P; }
    if (V.de === V.a || !V.k) { if (V.fase in P) P[V.fase] = 1; return P; }
    var de = V.de, a = V.a, k = V.k;
    if (de in P && a in P) { var arriba = ORDEN.indexOf(a) > ORDEN.indexOf(de); P[arriba ? de : a] = 1; P[arriba ? a : de] = arriba ? k : 1 - k; }
    else if (de in P) P[de] = 1 - k; else if (a in P) P[a] = k;
    return P;
  }
  /* Pone cada capa en su peso: la primera vez con el fundido lento de la apertura; después, con el de un minuto. */
  function poner(P, t) {
    var ms = primera ? FUNDIDO_MS : PASO_MS; primera = false;
    ORDEN.forEach(function (k) {
      if (!P[k] && !capas[k]) return;
      var c = capaDe(k); if (!c) return;
      if (k === "atardecer" && P[k] > 0 && !c._foto) { var m = momento(t), f = m.clave !== "base" ? m.foto : "atardecer-" + (Math.floor((t == null ? Date.now() : t) / 864e5) % 2 ? "b" : "a") + ".jpg"; c._foto = f; c.style.backgroundImage = 'url("' + RAIZ + f + '")'; }
      if (k === "atardecer" && !P[k]) c._foto = "";
      c.style.transition = "opacity " + ms + "ms " + (ms === PASO_MS ? "linear" : "ease");
      void c.offsetWidth; c.style.opacity = String(Math.round(P[k] * 1000) / 1000);
    });
    var V = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase(t) : null;
    actual = V ? V.fase : (P.atardecer ? "a" : "base");
  }
  function revisar() { var t = prueba == null ? null : prueba; poner(pesos(t), t); }

  function arrancar() { setTimeout(function () { revisar(); setInterval(revisar, 60000); }, ESPERA_MS); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", arrancar); else arrancar();

  /* probar(t): ver el fondo de la hora «t» (banco de prueba); probar(null) vuelve a la hora real. */
  w.AlmaFondo = { momento: momento, puesta: puesta, amanecer: amanecer, base: RAIZ + BASE, actual: function () { return actual; }, lugar: lugar, pesos: pesos,
    probar: function (t) { prueba = t == null ? null : +t; revisar(); } };
})(window, document);
